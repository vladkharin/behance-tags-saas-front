import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { entranceSource, retireLegacyKeys } from "../services/anonymousCounts";
const send = vi.fn();
async function engaged() {
  const {acceptInteraction} = await import("../services/interaction");
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  expect(acceptInteraction({type:"click",button:0,isTrusted:true} as MouseEvent)).toBe(true);
}
beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, "", "/help?private=secret");
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  vi.spyOn(navigator, "webdriver", "get").mockReturnValue(false);
  vi.stubGlobal("fetch", send.mockReset().mockResolvedValue({ status: 204 }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
  localStorage.clear();
  sessionStorage.clear();
});
it.each([
  ["https://www.google.com/search?q=secret", "google"],
  ["https://yandex.ru/search/?text=secret", "yandex"],
  ["https://m.vk.com/user", "vk"],
  ["https://private.example/user", "referral"],
  ["https://t.me/thread", "telegram"],
  ["", "direct"],
  [location.origin + "/abc", "internal"],
])("classifies %s without sending raw text", (from, expected) =>
  expect(entranceSource(new URL(location.href), from)).toBe(expected),
);
it.each(["no", null, "yes"])(
  "counts independently of GA choice %s",
  async (value) => {
    await engaged();
    if (value) localStorage.setItem("beranked:google-analytics:v1", value);
    localStorage.setItem("token", "secret");
    localStorage.setItem("beranked:acquisition:v2", "old");
    sessionStorage.setItem("beranked:entry:v1", "old");
    retireLegacyKeys();
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
    expect(sessionStorage.length).toBe(0);
    const { recordVisit } = await import("../services/acquisition");
    await recordVisit("/help");
    await recordVisit("/help");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      "/api/events/count",
      expect.objectContaining({
        mode: "same-origin",
        credentials: "omit",
        referrerPolicy: "origin",
        headers: { "Content-Type": "application/json", "X-BeRanked-Interaction": "1" },
      }),
    );
    expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
      path: "/help",
      source: "direct",
      metric: "entry",
    });
    expect(localStorage.getItem("token")).toBe("secret");
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
  },
);
it("counts views once, restores, filters nonpublic routes and separates example copies", async () => {
  const { observe, restoredPage } = await import("../services/anonymousCounts");
  const { recordTagGeneratorAction } = await import("../services/acquisition");
  await engaged();
  await observe("/admin", false);
  await observe("/guides/private", false);
  await observe("/help", true);
  const page = "/behance-tag-generator";
  await observe(page, false);
  await recordTagGeneratorAction(page, "copy", "example");
  await recordTagGeneratorAction(page, "copy", "example");
  await observe("/help", false);
  await observe(page, false);
  restoredPage();
  await observe(page, false);
  expect(send).toHaveBeenCalledTimes(4);
  await engaged();
  await observe(page, false);
  expect(send.mock.calls.map((c) => JSON.parse(c[1].body).metric)).toEqual([
    "navigate",
    "tag-generator/copy/example",
    "navigate",
    "navigate",
    "navigate",
  ]);
});
it("defers hidden tabs and distinguishes reloads", async () => {
  const { observe } = await import("../services/anonymousCounts");
  await engaged();
  vi.spyOn(document, "visibilityState", "get").mockReturnValueOnce("hidden");
  vi.stubGlobal("performance", {
    getEntriesByType: () => [{ type: "reload" }],
  });
  await observe("/help", false);
  expect(send).not.toHaveBeenCalled();
  await observe("/help", false);
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    path: "/help",
    source: "-",
    metric: "reload",
  });
});
it("ignores QA, admins and automated browsers", async () => {
  const { recordVisit } = await import("../services/acquisition");
  await engaged();
  vi.spyOn(navigator, "webdriver", "get").mockReturnValueOnce(true);
  await recordVisit("/help");
  localStorage.setItem("isAdmin", "true");
  await recordVisit("/help");
  localStorage.clear();
  history.replaceState(null, "", "/help?beranked_qa=1");
  await recordVisit("/help");
  expect(send).not.toHaveBeenCalled();
});
it("does not preserve arbitrary tags or retry failed requests", async () => {
  const { observe } = await import("../services/anonymousCounts");
  history.replaceState(null, "", "/help?utm_source=personal-name");
  await engaged();
  send.mockRejectedValue(new Error("offline"));
  await observe("/help", false);
  await observe("/help", false);
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    path: "/help",
    source: "campaign",
    metric: "entry",
  });
});

// jsdom dispatchEvent always produces untrusted events. Drive the actual capture
// listeners with the minimal event shape observed in Safari, including detail 0.
async function hiddenPage() {
  const { listenForPageUse } = await import("../services/anonymousCounts");
  const { recordVisit } = await import("../services/acquisition");
  const visible = vi
    .spyOn(document, "visibilityState", "get")
    .mockReturnValue("hidden");
  const focus = vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const added = vi.spyOn(window, "addEventListener");
  const stop = listenForPageUse(recordVisit);
  function input(
    type: string,
    fields: Partial<MouseEvent & KeyboardEvent> & {touches?:unknown[];deltaY?:number} = {},
  ) {
    const handler = added.mock.calls.find(([key]) => key === type)?.[1];
    if (typeof handler !== "function")
      throw new Error("Missing capture listener");
    handler.call(window, {
      type,
      isTrusted: true,
      target: document.body,
      button: 0,
      detail: 0,
      ...fields,
    } as Event);
  }
  function link(href = "/guides", target = "") {
    const a = document.createElement("a");
    a.href = href;
    a.target = target;
    const child = a.appendChild(document.createElement("span"));
    input("click", { target: child });
  }
  async function visit(path: string) {
    history.replaceState(null, "", path);
    await recordVisit(location.pathname);
  }
  await recordVisit(location.pathname);
  return { stop, input, visible, focus, link, visit };
}
const payloads = () => send.mock.calls.map((c) => JSON.parse(c[1].body));

it("counts Safari's focused hidden view only on real input, once even after becoming visible", async () => {
  const p = await hiddenPage();
  try {
    expect(send).not.toHaveBeenCalled();
    document.body.click();
    p.input("click", { isTrusted: false });
    p.input("keydown", { key: "Meta", metaKey: true });
    p.focus.mockReturnValue(false);
    p.input("click");
    expect(send).not.toHaveBeenCalled();
    p.focus.mockReturnValue(true);
    p.input("pointerdown");
    p.input("click");
    window.dispatchEvent(new Event("br-consent"));
    p.visible.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    await p.visit("/help");
    expect(payloads()).toEqual([
      { path: "/help", source: "direct", metric: "entry" },
    ]);
  } finally {
    p.stop();
  }
});
it("counts a direct accessibility click and a delayed committed SPA link once each", async () => {
  const p = await hiddenPage();
  try {
    p.link();
    expect(send).toHaveBeenCalledTimes(1);
    vi.spyOn(performance, "now").mockReturnValue(performance.now() + 60000);
    await p.visit("/guides");
    p.input("click");
    p.visible.mockReturnValue("visible");
    await p.visit("/guides#example");
    expect(payloads()).toEqual([
      { path: "/help", source: "direct", metric: "entry" },
      { path: "/guides", source: "-", metric: "navigate" },
    ]);
  } finally {
    p.stop();
  }
});
it.each([
  "blur",
  "pagehide",
  "visibilitychange",
  "different-route",
  "external",
  "new-tab",
  "cleanup",
])("does not grant a hidden view after %s", async (reason) => {
  const p = await hiddenPage();
  try {
    p.link(
      reason === "external" ? "https://example.org/guides" : "/guides",
      reason === "new-tab" ? "_blank" : "",
    );
    if (reason === "different-route") await p.visit("/plans");
    if (reason === "cleanup") p.stop();
    if (reason === "visibilitychange")
      document.dispatchEvent(new Event(reason));
    if (reason === "blur" || reason === "pagehide")
      window.dispatchEvent(new Event(reason));
    await p.visit("/guides");
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    p.stop();
  }
});
it("permits keyboard use without sending a key or an interaction event", async () => {
  const p = await hiddenPage();
  try {
    p.input("keydown", { key: "Tab" });
    p.input("keydown", { key: "Enter" });
    expect(payloads()).toEqual([
      { path: "/help", source: "direct", metric: "entry" },
    ]);
  } finally {
    p.stop();
  }
});
it.each(["qa", "admin", "internal", "automation", "private"])(
  "still excludes %s during confirmed input",
  async (reason) => {
    const p = await hiddenPage();
    try {
      if (reason === "admin") localStorage.setItem("isAdmin", "true");
      if (reason === "internal")
        localStorage.setItem("beranked:analytics-excluded", "1");
      if (reason === "automation")
        vi.spyOn(navigator, "webdriver", "get").mockReturnValue(true);
      if (reason === "qa") await p.visit("/help?beranked_qa=1");
      if (reason === "private") await p.visit("/admin");
      p.link();
      await p.visit("/guides");
      expect(send).not.toHaveBeenCalled();
    } finally {
      p.stop();
    }
  },
);

it("deduplicates anonymous picker steps by mode with no private fields", async () => {
  await engaged();
  const {recordPickerStep, pickerLabel} = await import("../services/pickerSteps");
  const path = "/behance-tag-generator";
  history.replaceState(null, "", path+"?utm_term=secret");
  for (const step of ["submit","unmatched","submit","result"] as const) recordPickerStep(step,"description");
  recordPickerStep("result","example");
  recordPickerStep("private" as never,"manual");
  recordPickerStep("submit","private" as never);
  expect(payloads()).toEqual(["submit/description","unmatched/description","result/description","result/example"]
    .map(step=>({path, source:"-", metric:"tag-generator/"+step})));
  expect(pickerLabel("tag-generator/result/description",false)).toBe("Получены теги · свой проект");
  expect(pickerLabel("tag-generator/unmatched/description",true)).toBe("No matches · own project");
  history.replaceState(null, "", path+"?beranked_qa=1");
  recordPickerStep("copy_request","manual");
  expect(send).toHaveBeenCalledTimes(4);
});

it("keeps focused Safari picker actions after trusted input, never after blur",async()=>{
  const p=await hiddenPage();
  const {recordPickerStep} = await import("../services/pickerSteps");
  try {
    await p.visit("/behance-tag-generator");
    recordPickerStep("submit","description");
    expect(send).not.toHaveBeenCalled();
    p.input("click");
    recordPickerStep("submit","description");
    recordPickerStep("result","description");
    window.dispatchEvent(new Event("blur"));
    recordPickerStep("copy_request","description");
    expect(payloads().map(v=>v.metric)).toEqual(["navigate","tag-generator/submit/description","tag-generator/result/description"]);
  } finally {p.stop()}
});

it("keeps a tagged entry through correction, sample and retry, then drops it on navigation", async () => {
  await engaged();
  const {observe} = await import("../services/anonymousCounts");
  const path = "/behance-tag-generator";
  const source = "video/substack/bakery26-en";
  history.replaceState(null,"",path+"?utm_source=substack&utm_medium=social&utm_campaign=br-bakery-202612&utm_content=en&extra=secret");
  await observe(path,false);
  await observe(path,false);
  const steps=["submit/description","unmatched/description","result/example","result/description","copy_request/description","copy_failed/description","copy/description"];
  for (const step of [...steps,"copy/description","result/description"]) await observe(path,false,"tag-generator/"+step);
  expect(payloads()).toEqual(["entry",...steps.map(s=>"tag-generator/"+s)].map(metric=>({path,source,metric})));
  expect(JSON.stringify(send.mock.calls)).not.toMatch(/secret|utm_|visitorId/);
  history.replaceState(null,"","/help");
  await observe("/help",false);
  history.replaceState(null,"",path);
  await observe(path,false);
  await observe(path,false,"tag-generator/copy/description");
  expect(payloads().slice(-3).map(v=>v.source)).toEqual(["-","-","-"]);
});
it("never labels a reload as a new video visit", async()=>{
  await engaged();
  const {observe} = await import("../services/anonymousCounts");
  const path = "/behance-tag-generator";
  history.replaceState(null,"",path+"?utm_source=x&utm_medium=social&utm_campaign=br-bakery-202612&utm_content=ru");
  vi.stubGlobal("performance",{ getEntriesByType:()=>[{type:"reload"}] });
  await observe(path,false);
  await observe(path,false,"tag-generator/result/description");
  expect(payloads().map(v=>[v.metric,v.source])).toEqual([["reload","-"],["tag-generator/result/description","-"]]);
});

it("does not count passive YouTube previews, untrusted clicks or automatic scroll", async()=>{
  history.replaceState(null,"","/behance-tag-generator?utm_source=youtube&utm_medium=social&utm_campaign=br-bakery-202612&utm_content=ru");
  const p=await hiddenPage();
  try {
    p.visible.mockReturnValue("visible");
    const {recordVisit}=await import("../services/acquisition");
    const {recordPickerStep}=await import("../services/pickerSteps");
    await recordVisit(location.pathname);
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("focus"));
    document.body.click();
    p.input("click",{isTrusted:false});
    p.input("wheel",{deltaY:0});
    p.input("keydown",{key:"Shift"});
    recordPickerStep("result","description");
    expect(send).not.toHaveBeenCalled();
    p.input("touchstart",{touches:[{}]});
    p.input("pointerdown");
    p.input("click");
    recordPickerStep("result","description");
    expect(payloads().map(r=>[r.metric,r.source])).toEqual([["entry","video/youtube/bakery26-ru"],["tag-generator/result/description","video/youtube/bakery26-ru"]]);
  } finally {p.stop()}
});
it.each(["wheel","keydown","pointerdown","click","touchstart"])("requires active focus and confirms %s once",async type=>{
  const p=await hiddenPage();
  try{
    p.visible.mockReturnValue("visible");
    const fields = type==="keydown"?{key:"Tab"}:type==="wheel"?{deltaY:1}:type==="touchstart"?{touches:[{}]}:{};
    p.focus.mockReturnValue(false);
    p.input(type,fields);
    expect(send).not.toHaveBeenCalled();
    p.focus.mockReturnValue(true);
    p.input(type,fields);p.input(type,fields);
    expect(payloads()).toEqual([{path:"/help",source:"direct",metric:"entry"}]);
  }finally{p.stop()}
});
it("blocks prerender even if focus is reported",async()=>{
 const p=await hiddenPage();
 try{
   Object.defineProperty(document,"prerendering",{value:true,configurable:true});
   p.input("click");
   expect(send).not.toHaveBeenCalled();
 }finally{Reflect.deleteProperty(document,"prerendering");p.stop()}
});
