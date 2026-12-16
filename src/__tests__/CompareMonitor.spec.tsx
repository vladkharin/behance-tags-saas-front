import { authService } from "../api/auth.service";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { CompareMonitor } from "../components/CompareMonitor";
import { AuthContext, type AuthContextType } from "../context/AuthContextInstance";
import {
  bindPendingProject, clearObservedPendingProjects, clearPendingProject, getPendingProjectForAccount,
  observeAccountPendingProject, readAccountPendingProject, readPendingProject, savePendingProject,
} from "../services/pendingProject";
import { compareSheet, type Sheet } from "../utils/competitorAnalysis";

vi.mock("../api/auth.service", () => ({ authService: { getProfile:vi.fn() } }));

const page = "/behance-competitor-analysis";
const owner = "designer-1", other = "designer-2";
const profile = { id: owner, email: "studio@example.test", isEmailVerified: true };
const own = "https://www.behance.net/gallery/111111/MyCase";
const reference = "https://www.behance.net/gallery/222222/Reference";
const transfer = "Перенести мою ссылку в кабинет";
const sheet: Sheet = {
  sample: false,
  own: { title: "My private title", field: "Packaging", url: own + "?source=private#tracking", tags: "coffee, branding", date: "2026-03-10" },
  others: [{ title: "Reference title", field: "Packaging", url: reference, tags: "tea, branding", date: "2026-03-11" }],
};
const mine = compareSheet(sheet, false).own;
const auth: AuthContextType = {
  isAuthenticated: true, isLoading: false, user: owner, profile, isAdmin: false,
  login: vi.fn(), logout: vi.fn(), register: vi.fn(), verifyCode: vi.fn(), resendCode: vi.fn(),
};

function Location() {
  const { pathname, search, hash, state } = useLocation();
  return <code data-testid="location">{JSON.stringify([pathname, search, hash, state])}</code>;
}
function view(session: Partial<AuthContextType> = {}, url = mine.url, en = false) {
  return <AuthContext.Provider value={{ ...auth, ...session }}>
    <MemoryRouter initialEntries={[page]}>
      <Routes>
        <Route path={page} element={<CompareMonitor url={url} title={mine.title} en={en}/>} />
        <Route path="/" element={<h2>Кабинет</h2>} />
      </Routes>
      <Location />
    </MemoryRouter>
  </AuthContext.Provider>;
}
const send = () => fireEvent.click(screen.getByRole("button", { name: transfer }));
const expectPath = (path: string) => expect(screen.getByTestId("location").textContent)
  .toBe(JSON.stringify([path, "", "", null]));
function serverDraft(url: string) {
  const draft = {url, draftId: "draft-1", expiresAt: new Date(Date.now() + 60_000).toISOString()};
  localStorage.setItem("userId", owner);
  localStorage.setItem("token", "local-test");
  observeAccountPendingProject(owner, draft);
  vi.mocked(authService.getProfile).mockResolvedValueOnce({ ...profile, pendingProject:draft });
}

beforeEach(() => {
  clearPendingProject();
  clearObservedPendingProjects();
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearPendingProject();
  clearObservedPendingProjects();
});

describe("CompareMonitor", () => {
  it("shows the recipient and only stages the owner's canonical URL after confirmation", () => {
    render(view());
    expect(screen.getByText(profile.email)).toBeVisible();
    expect(screen.getByText(/My private title/)).toBeVisible();
    expect(screen.getByRole("link", { name: own })).toHaveAttribute("href", own);
    expect(document.body).not.toHaveTextContent(reference);
    expect(document.body).not.toHaveTextContent(sheet.others[0].title);
    expect(readPendingProject()).toBeNull();
    expectPath(page);
    send();
    expectPath("/");
    expect(getPendingProjectForAccount(owner)).toBe(own);
    expect(getPendingProjectForAccount(other)).toBeNull();
    const stored = JSON.parse(sessionStorage.getItem("beranked:pending-project:v1")!);
    expect(stored).toEqual({
      version: 1, accountId: owner, url: own,
      createdAt: expect.any(Number), expiresAt: expect.any(Number), draftId: expect.any(String),
    });
    expect(JSON.stringify(sessionStorage)).not.toMatch(/private|tracking|Reference|branding|coffee|2026-03-|@/);
    expect(localStorage.length).toBe(0);
  });

  it.each([
    { isAuthenticated: false, user: null, profile: null },
    { isAuthenticated: false },
    { isLoading: true },
    { user: null },
    { profile: null },
    { profile: { ...profile, id: other } },
    { profile: { ...profile, email: "" } },
  ])("blocks transfer until auth, account and profile agree, %o", state => {
    render(view(state));
    expect(screen.queryByRole("button", { name: transfer })).toBeNull();
    expect(screen.queryByText(profile.email)).toBeNull();
    expect(screen.queryByRole("link", { name: own })).toBeNull();
    expect(screen.getByRole("link", { name: "Демо мониторинга" })).toHaveAttribute("href", "/demo");
    if (state.isAuthenticated === false)
      expect(screen.getByRole("link", { name: "Войти в BeRanked" })).toHaveAttribute("href", "/auth");
    expect(readPendingProject()).toBeNull();
    expectPath(page);
  });

  it("waits for the new account's profile and requires another explicit action after a session change", () => {
    const { rerender } = render(view());
    rerender(view({ user: other }));
    expect(screen.queryByRole("button", { name: transfer })).toBeNull();
    rerender(view({ user: other, profile: { ...profile, id: other, email: "other@example.test" } }));
    expect(screen.getByText("other@example.test")).toBeVisible();
    expect(screen.queryByText(profile.email)).toBeNull();
    expect(readPendingProject()).toBeNull();
    send();
    expectPath("/");
    expect(getPendingProjectForAccount(owner)).toBeNull();
    expect(getPendingProjectForAccount(other)).toBe(own);
  });

  it("strips tracking parameters before previewing and binding even a raw URL", () => {
    render(view({}, sheet.own.url));
    expect(screen.getByRole("link", { name: own })).toHaveAttribute("href", own);
    send();
    expectPath("/");
    expect(getPendingProjectForAccount(owner)).toBe(own);
    expect(JSON.stringify(sessionStorage)).not.toMatch(/tracking|private/);
  });

  it("refuses a lookalike domain even if passed directly", () => {
    render(view({}, "https://www.behance.net.example.org/gallery/111111/Case"));
    expect(screen.queryByRole("button", { name: transfer })).toBeNull();
    expect(readPendingProject()).toBeNull();
    expectPath(page);
  });

  it("does not substitute a reference URL for an unpublished project", () => {
    const draft = compareSheet({ ...sheet, own: { ...sheet.own, date: "", url: "" } }, true);
    render(view({}, draft.own.url, true));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(/Enter your published URL and observation date/)).toBeVisible();
    expect(document.body).not.toHaveTextContent(reference);
    expect(readPendingProject()).toBeNull();
  });

  it.each([
    { url: reference, account: null },
    { url: reference, account: owner },
    { url: reference, account: other },
    { url: own, account: other },
  ])("preserves a conflicting local draft, including a different owner of the same URL, %o", ({ url, account }) => {
    savePendingProject(url);
    if (account) bindPendingProject(account);
    const before = readPendingProject();
    render(view());
    send();
    expect(screen.getByRole("alert")).toHaveTextContent("Уже есть другой черновик");
    expect(screen.getByRole("link", { name: "В кабинет" })).toHaveAttribute("href", "/");
    expectPath(page);
    expect(readPendingProject()).toEqual(before);
  });

  it("rechecks the latest server draft at click time and refuses to replace it", async () => {
    render(view());
    serverDraft(reference);
    const before = readAccountPendingProject(owner);
    expect(before?.serverDraftId).toBe("draft-1");
    send();
    expect(await screen.findByRole("alert")).toBeVisible();
    expectPath(page);
    expect(readAccountPendingProject(owner)).toEqual(before);
    expect(readPendingProject()).toBeNull();
  });

  it("reuses the exact server draft without creating a competing local draft", async () => {
    serverDraft(own);
    const before = readAccountPendingProject(owner);
    render(view());
    send();
    await screen.findByText("Кабинет");
    expectPath("/");
    expect(readAccountPendingProject(owner)).toEqual(before);
    expect(readPendingProject()).toBeNull();
  });

  it.each([true, false])("preserves the generation and expiry of an identical local draft, bound=%s", bound => {
    savePendingProject(own);
    if (bound) bindPendingProject(owner);
    const before = readPendingProject();
    render(view());
    send();
    expectPath("/");
    expect(readPendingProject()).toEqual({ ...before, accountId: owner });
  });
});
