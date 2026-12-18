import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WorkshopAccess } from "../components/WorkshopAccess";
import { CaseOwner } from "../context/caseOwner";

vi.mock("../api/axios", () => ({ default: { defaults: { baseURL: "https://api.example.test" } } }));
const owner = { id: "alice", email: "alice@example.test" };
const until = "2099-12-01T10:00:00Z";
const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const reply = (data: unknown, status = 200) => request.mockResolvedValueOnce(Response.json(data, { status }));
const check = () => fireEvent.click(screen.getByRole("button"));
function panel(en = false, suspended = false) {
  return <MemoryRouter initialEntries={["/plans?InvId=23&OutSum=249&status=success"]}>
    <CaseOwner.Provider value={{ owner: "account:alice", epoch: 1, suspended }}>
      <WorkshopAccess en={en} owner={owner} />
    </CaseOwner.Provider>
  </MemoryRouter>;
}
beforeEach(() => {
  localStorage.setItem("token", "session-a");
  localStorage.setItem("userId", owner.id);
  vi.stubGlobal("fetch", request);
});
afterEach(() => {
  cleanup(); localStorage.clear(); vi.unstubAllGlobals(); request.mockReset();
});

describe("Workshop access on the checkout return page", () => {
  it("ignores return parameters, checks once on request and does not render private content", async () => {
    const draft = { id:"v1", createdAt:until, caseName:"Worn", tool:"title", content:"private draft" };
    reply(owner); reply({ activeUntil: until, versions: Array(100).fill(draft) });
    const view = render(panel());
    expect(request).not.toHaveBeenCalled();
    expect(screen.queryByRole("time")).toBeNull();
    check();
    expect(screen.getByRole("button")).toBeDisabled();
    expect(await screen.findByText(/Мастерская активна до/)).toBeInTheDocument();
    expect(screen.getByText(/Продление не увеличит лимит/)).toBeInTheDocument();
    expect(screen.queryByText(/private draft|Worn|alice|успешная оплата/i)).toBeNull();
    expect(screen.getAllByRole("link").map(a => a.getAttribute("href"))).toEqual(
      ["title-generator","description-generator","cover-checker","project-audit","competitor-analysis"]
        .map(slug => "/behance-" + slug + "#workshop"));
    expect(request.mock.calls.map(([url, opts]) => [new URL(url).pathname, opts.method, opts.cache]))
      .toEqual([["/auth/me","GET","no-store"],["/workshop","GET","no-store"]]);
    view.rerender(panel(false, true));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/2099/)).toBeNull();
  });
  it("offers a safe retry for a network failure and separates missing access from a sale", async () => {
    request.mockRejectedValueOnce(new Error("network"));
    reply(owner); reply({activeUntil:null, versions:[]});
    reply(owner); reply({activeUntil:until, versions:[]});
    render(panel(true)); check();
    await screen.findByText(/Could not check/);
    check(); await screen.findByText(/Saving is not active/);
    check(); await screen.findByText(/Workshop access until/);
    expect(screen.getByText(/does not confirm a specific payment/)).toBeInTheDocument();
    expect(request.mock.calls.every(([, options]) => options.method === "GET")).toBe(true);
  });
  it("blocks another profile before fetching versions", async () => {
    reply({ ...owner, id: "bob" });
    render(panel()); check();
    await screen.findByText(/Сессия изменилась/);
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("discards a late reply on account change", async () => {
    let resolve!: (value: Response) => void;
    request.mockReturnValueOnce(new Promise<Response>(done => { resolve = done; }));
    render(panel()); check();
    localStorage.setItem("token","other");
    fireEvent(window, new StorageEvent("storage", { key: "token" }));
    resolve(Response.json(owner));
    await screen.findByText("Проверить доступ к Мастерской");
    expect(request).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/2099/)).toBeNull();
  });
});
