import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { entranceSource, retireLegacyKeys } from "../services/anonymousCounts";
const send = vi.fn();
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
        headers: { "Content-Type": "application/json" },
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
