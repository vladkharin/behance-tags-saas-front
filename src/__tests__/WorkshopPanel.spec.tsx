import { analyticsService } from "../services/analyticsService";
import { recordCtaClick } from "../services/acquisition";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { downloadDescription } from "../utils/descriptionSession";
import { Workshop } from "../components/Workshop";
import WorkshopPanel from "../components/WorkshopPanel";
import { AuthContext, type AuthContextType } from "../context/AuthContextInstance";
import { CaseOwner } from "../context/caseOwner";
import { copyText } from "../utils/clipboard";
import type { Version, WorkshopData } from "../api/workshop";

vi.mock("../services/analyticsService", () => ({analyticsService:{getBillingAvailability:vi.fn()}}));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(), recordCtaClick:vi.fn(),
}));
vi.mock("../utils/descriptionSession", () => ({downloadDescription:vi.fn()}));
vi.mock("../api/axios", () => ({ default: { defaults: { baseURL: "https://api.example.test" } } }));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn().mockResolvedValue(true) }));

const owner = { id: "alice", email: "alice@example.test" };
const active = "2099-12-01T10:00:00Z";
const first: Version = {
  caseName: "Orbis", tool: "title", content: "Orbis <b>One</b>", createdAt: "2026-12-01T10:00:00Z", id: "v1",
};
const next = { ...first, caseName: "Plum", id: "v2" };
const api = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status});
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const plain = "Project text\n  with spacing";
function load(data: WorkshopData = {activeUntil: active, versions: []}) {
  api.mockResolvedValueOnce(reply(owner)).mockResolvedValueOnce(reply(data));
}
async function preview() {
  click("Review & save");
  const input = await screen.findByLabelText("Case name");
  fireEvent.change(input, { target: { value: "  Orbis " } });
  click("Preview version");
}
beforeEach(() => {
  localStorage.setItem("userId", owner.id);
  localStorage.setItem("token", "session-a");
  vi.stubGlobal("fetch", api);
});
afterEach(() => {
  cleanup(); localStorage.clear(); vi.unstubAllGlobals(); api.mockReset(); vi.clearAllMocks();
});

describe("Workshop versions", () => {
  it.each(["title","description","cover","audit","competitor"] as const)("sends the reviewed text on explicit confirmation only (%s)", async tool => {
    load();
    render(<WorkshopPanel owner={owner} tool={tool} content={plain} en/>);
    expect(api).not.toHaveBeenCalled();
    await preview();
    expect(api).toHaveBeenCalledTimes(2);
    expect(api.mock.calls.every(([, init]) => init.method === "GET" && !init.body)).toBe(true);
    expect(screen.getAllByText(owner.email).length).toBeGreaterThan(0);
    expect(document.querySelector("pre")?.textContent).toBe(plain);
    api.mockResolvedValueOnce(reply({ ...first, tool, content: plain }, 201));
    click("Confirm and save to server");
    await screen.findByText(/Version saved/);
    const [url, config] = api.mock.calls[2];
    expect(url).toBe("https://api.example.test/workshop/versions");
    expect(config.method).toBe("POST");
    expect(config.headers).toMatchObject({Authorization:"Bearer session-a"});
    expect(JSON.parse(String(config.body))).toEqual({
      caseName:"Orbis", content:plain, tool, requestId:expect.stringMatching(/^[\da-f-]{36}$/i),
    });
    expect(screen.getByText("Saved versions · 1/100")).toBeInTheDocument();
  });

  it("uses the same idempotency key after a timeout and blocks changed content", async () => {
    load();
    const props = { owner, en:true, tool:"description" as const, content:plain };
    const view = render(<WorkshopPanel {...props}/>);
    await preview();
    view.rerender(<WorkshopPanel {...props} content="new"/>);
    expect(screen.getByRole("button",{name:"Confirm and save to server"})).toBeDisabled();
    view.rerender(<WorkshopPanel {...props}/>);
    api.mockRejectedValueOnce(new Error("network"));
    click("Confirm and save to server");
    await screen.findByRole("alert");
    api.mockResolvedValueOnce(reply({ ...first, tool:"description", content:plain }, 201));
    click("Confirm and save to server");
    await screen.findByText(/Version saved/);
    expect(api.mock.calls[2][1].body).toBe(api.mock.calls[3][1].body);
  });

  it("refuses a mismatched verified account before loading private versions", async () => {
    api.mockResolvedValueOnce(reply({ ...owner, id:"bob" }));
    render(<WorkshopPanel owner={owner} tool="audit" content={plain} en/>);
    click("Review & save");
    expect(await screen.findByRole("alert")).toHaveTextContent("Check your account");
    expect(api).toHaveBeenCalledTimes(1);
  });

  it("never sends Alicе's preview with a replaced session, even before a storage event", async () => {
    load();
    render(<WorkshopPanel owner={owner} tool="title" content={plain} en/>);
    await preview();
    localStorage.setItem("token","session-b");
    click("Confirm and save to server");
    expect(await screen.findByRole("alert")).toHaveTextContent("Check your account");
    expect(document.querySelector("pre")).toBeNull();
    expect(api).toHaveBeenCalledTimes(2);
  });

  it("keeps copy and confirmed deletion across cases after expiry, with safe text rendering", async () => {
    load({activeUntil:"2020-12-01T10:00:00Z",versions:[first,next]});
    render(<WorkshopPanel owner={owner} tool="cover" content={plain} en={false}/>);
    click("Проверить и сохранить");
    await screen.findByText("Orbis");
    expect(screen.getByText("Plum")).toBeInTheDocument();
    expect(screen.queryByLabelText("Название кейса")).not.toBeInTheDocument();
    expect(document.querySelector("pre b")).toBeNull();
    fireEvent.click(document.querySelector("summary")!);
    fireEvent.click(screen.getAllByRole("button",{name:"Скопировать версию"})[0]);
    expect(copyText).toHaveBeenCalledWith(first.content);
    await screen.findByText("Текст скопирован.");
    fireEvent.click(screen.getAllByRole("button",{name:"Удалить версию"})[0]);
    expect(api).toHaveBeenCalledTimes(2);
    api.mockResolvedValueOnce(reply({success:true}));
    click("Подтвердить удаление");
    await screen.findByText("Версия удалена.");
    expect(api.mock.calls[2][0]).toBe("https://api.example.test/workshop/versions/v1");
    expect(api.mock.calls[2][1].method).toBe("DELETE");
    expect(screen.queryByText("Orbis")).not.toBeInTheDocument();
    expect(screen.getByText("Plum")).toBeInTheDocument();
  });

  it("opens only verified accounts and makes no automatic requests", async () => {
    const auth = { isAuthenticated:true, user:owner.id, profile:owner } as AuthContextType;
    const tree = (id: string) => <AuthContext.Provider value={auth}>
      <CaseOwner.Provider value={{owner:`account:${id}`, epoch:0, suspended:false}}>
        <Workshop en tool="title" content={plain}/>
      </CaseOwner.Provider>
    </AuthContext.Provider>;
    const panel = render(tree(owner.id));
    await waitFor(() => expect(screen.getByText("Workshop")).toBeInTheDocument());
    expect(screen.getByRole("button", {name: "Review & save"})).toBeEnabled();
    panel.rerender(tree("bob"));
    expect(screen.queryByRole("button", {name: "Review & save"})).toBeNull();
    expect(screen.getByRole("link", {name: /Workshop pricing/})).toHaveAttribute("href", "/plans#workshop");
    expect(api).not.toHaveBeenCalled();
  });

  it("edits and compares two Worn versions without automatically exporting the result", async () => {
    load();
    render(<WorkshopPanel owner={owner} tool="title" content="Worn" en/>);
    click("Review & save");
    fireEvent.change(await screen.findByLabelText("Case name"), { target: { value: "Worn" } });
    for (const [i, text] of ["Worn clothing identity", "Worn fashion identity"].entries()) {
      fireEvent.change(screen.getByLabelText("Version text"), { target: { value: text } });
      click("Preview version");
      expect(api).toHaveBeenCalledTimes(2 + i);
      api.mockResolvedValueOnce(reply({ ...first, caseName:"Worn", content:text, id:"w" + i }, 201));
      click("Confirm and save to server");
      await screen.findByText("Saved versions · " + (i + 1) + "/100");
    }
    fireEvent.click(screen.getByText("Compare versions"));
    const diff = document.querySelectorAll(".ws-pair mark");
    expect([...diff].map(mark => mark.textContent)).toEqual(["clothing", "fashion"]);
    expect(api).toHaveBeenCalledTimes(4);
    expect(JSON.stringify([localStorage, sessionStorage])).not.toContain("Worn");
    expect(copyText).not.toHaveBeenCalled();
  });

  it("reads history with no new result and excludes other cases from comparison", async () => {
    load({ activeUntil:null, versions:[first, { ...first, id:"v3", content:"Updated" }, next] });
    render(<WorkshopPanel owner={owner} tool="audit" content="" en/>);
    click("My versions");
    fireEvent.click(await screen.findByText("Compare versions"));
    expect(document.querySelectorAll(".ws-pair option")).toHaveLength(4);
    expect(screen.queryByLabelText("Version text")).toBeNull();
    expect(api).toHaveBeenCalledTimes(2);
  });

  it("respects the account-wide limit even when starting a new case", async () => {
    load({ activeUntil:active, versions:Array.from({ length:100 }, (_,i) => ({...first,id:"v"+i})) });
    render(<WorkshopPanel owner={owner} tool="title" content="Worn" en/>);
    click("Review & save");
    await screen.findByText(/100 versions saved/);
    expect(screen.queryByLabelText("Case name")).toBeNull();
    expect(api).toHaveBeenCalledTimes(2);
  });

  it.each([["empty", ""], ["oversize", "a".repeat(12001)]])("does not offer server writes for %s results", async (_, content) => {
    load();
    render(<WorkshopPanel owner={owner} tool="competitor" content={content} en/>);
    click(content ? "Review & save" : "My versions");
    await screen.findByText("No saved versions yet.");
    expect(screen.queryByLabelText("Case name")).toBeNull();
  });
});

describe("publication copy", () => {
  const title = { ...first, content:"Linea — coffee packaging" };
  const draft: Version = { ...title, tool:"description", id:"draft", content:"I redesigned a mobile banking app." };
  const final = { ...draft, id:"final", content:"I designed three coffee bags for Linea." };
  const notes: Version = { ...title, id:"audit", tool:"audit", content:"Private audit notes" };

  async function assemble() {
    load({activeUntil:null,versions:[title,draft,final,next,notes]});
    render(<WorkshopPanel owner={owner} tool="audit" content="" en/>);
    click("My versions");
    fireEvent.click(await screen.findByText("Assemble your Behance copy"));
    const titles = await screen.findByLabelText("Saved title");
    expect(titles.querySelectorAll("option")).toHaveLength(2);
    fireEvent.change(titles, {target:{value:title.id}});
    expect(screen.queryByText("Copy both parts")).toBeNull();
    fireEvent.change(screen.getByLabelText("Saved description"), {target:{value:draft.id}});
  }
  it("checks the selected pair, switches versions and only copies the reviewed text after expiry",async () => {
    await assemble();
    expect(screen.getByText("Review or choose another version")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Saved description"), {target:{value:final.id}});
    expect(screen.queryByText("Review or choose another version")).toBeNull();
    click("Download text · TXT");
    expect(downloadDescription).toHaveBeenCalledWith(title.content + "\n\n" + final.content, "behance-publication.txt");
    click("Copy both parts");
    await screen.findByText("Text copied.");
    expect(copyText).toHaveBeenCalledWith(title.content + "\n\n" + final.content);
    expect(api).toHaveBeenCalledTimes(2);
    load({activeUntil:null,versions:[title,draft]});
    click("Refresh");
    await waitFor(()=>expect(screen.queryByText("Copy both parts")).toBeNull());
    expect(screen.getByLabelText("Saved description")).toHaveValue("");
  });
  it("closes private results on session change instead of exporting", async () => {
    await assemble();
    localStorage.setItem("token","other");
    click("Copy both parts");
    expect(copyText).not.toHaveBeenCalled();
    expect(screen.queryByText("Copy both parts")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("Check your account");
  });
  it("offers a manual fallback and clears it on a new selection", async () => {
    await assemble();
    vi.mocked(copyText).mockResolvedValueOnce(false);
    click("Copy both parts");
    expect(await screen.findByLabelText("Publication text")).toHaveValue(title.content+"\n\n"+draft.content);
    fireEvent.change(screen.getByLabelText("Saved description"), {target:{value:final.id}});
    expect(screen.queryByLabelText("Publication text")).toBeNull();
  });
  it.each([true,false])("shows a real warning on the sample and allows a correction in either language %s", en => {
    render(<Workshop en={en} tool="title" content=""/>);
    const note = () => document.querySelector(".publication-note")?.textContent;
    expect(note()?.length).toBeGreaterThan(40);
    expect(note()).not.toContain(en ? "now explains" : "Теперь понятно");
    click(en ? "Revision 2" : "Версия 2");
    expect(note()).toContain(en ? "now explains" : "Теперь понятно");
    expect(screen.queryByText(/Скачать копию бесплатно|Download a free copy/)).toBeNull();
  });
});

it.each(["title","description","cover","audit","competitor"] as const)("offers a free private backup for %s and no unrelated example",tool => {
  render(<Workshop en tool={tool} content={plain}/>);
  expect(screen.queryByText("Revision 1")).toBeNull();
  click("Download a free copy · TXT");
  expect(downloadDescription).toHaveBeenCalledWith(plain,"beranked-"+tool+".txt");
  expect(screen.queryByText(plain)).toBeNull();
  expect(api).not.toHaveBeenCalled();
});
it("offers manual recovery for blocked downloads and clears it on a different result", () => {
  vi.mocked(downloadDescription).mockImplementationOnce(()=>{throw Error("unavailable");});
  const view=render(<Workshop en tool="description" content={plain}/>);
  click("Download a free copy · TXT");
  expect(screen.getByLabelText("Text backup")).toHaveValue(plain);
  view.rerender(<Workshop en tool="description" content="changed"/>);
  expect(screen.queryByLabelText("Text backup")).toBeNull();
});

describe("guest Workshop prices", () => {
  const availability = vi.mocked(analyticsService.getBillingAvailability);
  it.each(["title","description","cover","audit","competitor"] as const)("keeps the %s result here without creating an order", async tool => {
    availability.mockResolvedValueOnce({usdFuel:[],workshop:{days:30,rub:249,usd:5}});
    render(<Workshop en tool={tool} content={plain}/>);
    expect(availability).not.toHaveBeenCalled();
    expect(document.querySelector('a[href="/plans#workshop"]')).toBeNull();
    click("Workshop pricing");
    expect(await screen.findByText("249 ₽ · Robokassa or $5 · Lava.top")).toBeInTheDocument();
    expect(availability.mock.calls).toEqual([[]]);
    expect(recordCtaClick).toHaveBeenCalledWith(window.location.pathname,"workshop_pricing");
    expect(api).not.toHaveBeenCalled();
    click("Download a free copy · TXT");
    expect(downloadDescription).toHaveBeenCalledWith(plain,"beranked-"+tool+".txt");
  });
  it("distinguishes failure from no offer and removes stale amounts when refreshing", async () => {
    availability.mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce({usdFuel:[]})
      .mockResolvedValueOnce({usdFuel:[],workshop:{rub:249,usd:null,days:30}})
      .mockResolvedValueOnce({usdFuel:[],workshop:{rub:null,usd:5,days:30}});
    render(<Workshop en={false} tool="cover" content={plain}/>);
    click("Стоимость Мастерской");
    expect(await screen.findByText(/Не удалось загрузить цены/)).toBeInTheDocument();
    click("Скачать копию бесплатно · TXT");
    expect(downloadDescription).toHaveBeenCalledWith(plain,"beranked-cover.txt");
    click("Проверить цены ещё раз");
    expect(await screen.findByText(/Покупка пока недоступна/)).toBeInTheDocument();
    click("Проверить цены ещё раз");
    await screen.findByText("249 ₽ · Robokassa");
    click("Проверить цены ещё раз");
    expect(screen.queryByText(/249 ₽/)).toBeNull();
    expect(await screen.findByText("$5 · Lava.top")).toBeInTheDocument();
    expect(recordCtaClick).toHaveBeenCalledTimes(1);
    expect(api).not.toHaveBeenCalled();
  });
});
