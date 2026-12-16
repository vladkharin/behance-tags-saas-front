import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { authService } from "../api/auth.service";
import { CompareMonitor } from "../components/CompareMonitor";
import { AuthContext, type AuthContextType } from "../context/AuthContextInstance";
import {
  bindPendingProject, clearObservedPendingProjects, clearPendingProject, observeAccountPendingProject,
  readAccountPendingProject, readPendingProject, savePendingProject,
} from "../services/pendingProject";
import type { UserProfile } from "../types/auth.types";

vi.mock("../api/auth.service", () => ({
  authService: { getProfile: vi.fn(), clearPendingProjectServer: vi.fn() },
}));

const current = "https://www.behance.net/gallery/111111/Current";
const previous = "https://www.behance.net/gallery/222222/Previous";
const replacement = "https://www.behance.net/gallery/333333/NewChoice";
const page = "/behance-competitor-analysis";
const owner = "designer-1";
const other = "designer-2";
const profile = { id: owner, email: "studio@example.test", isEmailVerified: true, pendingProject: null };
const account: AuthContextType = {
  user: owner, profile, isAuthenticated: true, isAdmin: false, isLoading: false,
  login: vi.fn(), logout: vi.fn(), register: vi.fn(), verifyCode: vi.fn(), resendCode: vi.fn(),
};
const refresh = vi.mocked(authService.getProfile);
const server = (url: string, draftId = "server-y") => ({
  url, draftId, expiresAt: new Date(Date.now() + 3600000).toISOString(),
});
const send = () => screen.getByRole("button", { name: "Перенести мою ссылку в кабинет" });
const expectPath = (path: string) => expect(screen.getByTestId("route").textContent)
  .toBe(JSON.stringify([path, "", "", null]));

function Location() {
  const { pathname, search, hash, state } = useLocation();
  return <code data-testid="route">{JSON.stringify([pathname, search, hash, state])}</code>;
}
function view(url = current, session = account) {
  return <AuthContext.Provider value={session}>
    <MemoryRouter initialEntries={[page]}>
      <Routes>
        <Route path={page} element={<CompareMonitor url={url} title="My private project" en={false} />} />
        <Route path="/" element={<h2>Кабинет</h2>} />
      </Routes>
      <Location />
    </MemoryRouter>
  </AuthContext.Provider>;
}
async function transfer() {
  await act(async () => { fireEvent.click(send()); });
}
async function pendingTransfer() {
  let resolve!: (value: UserProfile) => void;
  refresh.mockReturnValueOnce(new Promise<UserProfile>(done => { resolve = done; }));
  await transfer();
  expect(refresh).toHaveBeenCalledTimes(1);
  expectPath(page);
  expect(readPendingProject()).toBeNull();
  return (value: UserProfile = profile) => act(async () => { resolve(value); });
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  clearPendingProject();
  clearObservedPendingProjects();
  localStorage.setItem("userId", owner);
  localStorage.setItem("token", "session-a");
  observeAccountPendingProject(owner, server(previous));
  refresh.mockResolvedValue(profile);
});
afterEach(() => {
  cleanup();
  clearPendingProject();
  clearObservedPendingProjects();
  localStorage.clear();
  sessionStorage.clear();
  expect(authService.clearPendingProjectServer).not.toHaveBeenCalled();
});

describe("Refreshing the monitoring draft from comparison", () => {
  it("does not fetch a profile for a clean comparison with no observed server draft", async () => {
    observeAccountPendingProject(owner, null);
    render(view());
    await transfer();
    expect(refresh).not.toHaveBeenCalled();
    expectPath("/");
    expect(readPendingProject()).toMatchObject({ accountId: owner, url: current });
  });

  it("releases a stale conflict only on explicit transfer when another tab has removed the draft", async () => {
    render(view(current + "?source=private#tracking"));
    expect(refresh).not.toHaveBeenCalled();
    await transfer();
    expect(refresh).toHaveBeenCalledTimes(1);
    expectPath("/");
    expect(readPendingProject()).toMatchObject({ accountId: owner, url: current });
    expect(readAccountPendingProject(owner)?.serverDraftId).toBeUndefined();
    expect(JSON.stringify(sessionStorage)).not.toMatch(/Previous|private|tracking/);
  });

  it("keeps a confirmed server draft and offers to review it in the dashboard", async () => {
    refresh.mockResolvedValueOnce({ ...profile, pendingProject: server(previous) });
    render(view());
    await transfer();
    expect(refresh).toHaveBeenCalledTimes(1);
    expectPath(page);
    expect(screen.getByRole("alert")).toHaveTextContent("Уже есть другой черновик");
    expect(screen.getByRole("link", { name: "В кабинет" })).toHaveAttribute("href", "/");
    expect(readAccountPendingProject(owner)).toMatchObject({ serverDraftId: "server-y", url: previous });
    expect(readPendingProject()).toBeNull();
  });

  it("reuses a newly confirmed matching server draft without creating a local copy", async () => {
    refresh.mockResolvedValueOnce({ ...profile, pendingProject: server(current, "server-x") });
    render(view());
    await transfer();
    expectPath("/");
    expect(readPendingProject()).toBeNull();
    expect(readAccountPendingProject(owner)).toMatchObject({ serverDraftId: "server-x", url: current });
  });

  it("rejects an old match if the server draft was replaced in another tab", async () => {
    observeAccountPendingProject(owner, server(current, "old-match"));
    refresh.mockResolvedValueOnce({ ...profile, pendingProject: server(replacement, "server-z") });
    render(view());
    await transfer();
    expectPath(page);
    expect(readPendingProject()).toBeNull();
    expect(readAccountPendingProject(owner)).toMatchObject({ serverDraftId: "server-z", url: replacement });
    expect(screen.getByRole("alert")).toHaveTextContent("Уже есть другой черновик");
  });

  it("keeps the previous draft on network failure and retries only after another click", async () => {
    refresh.mockRejectedValueOnce(new Error("Timed out"));
    render(view());
    await transfer();
    expectPath(page);
    expect(screen.getByRole("alert")).toHaveTextContent("Не удалось проверить сохранённую ссылку");
    expect(readPendingProject()).toBeNull();
    expect(readAccountPendingProject(owner)?.serverDraftId).toBe("server-y");
    expect(send()).toBeEnabled();
    await transfer();
    expect(refresh).toHaveBeenCalledTimes(2);
    expectPath("/");
    expect(readPendingProject()).toMatchObject({ accountId: owner, url: current });
  });

  it("allows only one explicit transfer at a time", async () => {
    render(view());
    const finish = await pendingTransfer();
    expect(send()).toBeDisabled();
    expect(send()).toHaveAttribute("aria-busy", "true");
    await transfer();
    expect(refresh).toHaveBeenCalledTimes(1);
    await finish();
    expectPath("/");
    expect(readPendingProject()).toMatchObject({ accountId: owner, url: current });
  });

  it.each([
    { pendingProject: undefined },
    { pendingProject: { url: current, draftId: "invalid", expiresAt: "not-a-date" } },
  ])("does not mistake missing or malformed draft data for an explicit deletion (%o)", async response => {
    refresh.mockResolvedValueOnce({ ...profile, ...response });
    render(view());
    await transfer();
    expectPath(page);
    expect(screen.getByRole("alert")).toHaveTextContent("Не удалось проверить сохранённую ссылку");
    expect(readPendingProject()).toBeNull();
    expect(readAccountPendingProject(owner)?.serverDraftId).toBe("server-y");
  });

  it.each([{ ...profile, id: other }, { ...profile, isEmailVerified: false }])(
    "does not trust an unverified or unrelated profile (%o)", async response => {
      refresh.mockResolvedValueOnce(response);
      render(view());
      await transfer();
      expect(refresh).toHaveBeenCalledTimes(1);
      expectPath(page);
      expect(readPendingProject()).toBeNull();
      expect(readAccountPendingProject(owner)?.serverDraftId).toBe("server-y");
    },
  );

  it.each(["token", "account", "URL", "unmount"])("ignores a late response after the context changes (%s)", async change => {
    const { rerender, unmount } = render(view());
    const finish = await pendingTransfer();
    if (change === "token") localStorage.setItem("token", "session-b");
    if (change === "account") {
      localStorage.setItem("userId", other);
      localStorage.setItem("token", "other-session");
      clearObservedPendingProjects();
      observeAccountPendingProject(other, server(replacement, "other-draft"));
      rerender(view(current, { ...account, user: other, profile: { ...profile, id: other, email: "other@example.test" } }));
    }
    if (change === "URL") rerender(view(replacement));
    if (change === "unmount") unmount();
    await finish();
    if (change !== "unmount") expectPath(page);
    expect(readPendingProject()).toBeNull();
    if (change === "account") expect(readAccountPendingProject(other)?.url).toBe(replacement);
  });

  it("preserves a newer explicit local choice made while the server read was in flight", async () => {
    render(view());
    const finish = await pendingTransfer();
    savePendingProject(replacement);
    bindPendingProject(owner);
    const local = readPendingProject();
    expect(local?.url).toBe(replacement);
    await finish();
    expectPath(page);
    expect(readPendingProject()).toEqual(local);
  });

  it("does not erase a newer server observation with an older empty response", async () => {
    render(view());
    const finish = await pendingTransfer();
    observeAccountPendingProject(owner, server(replacement, "server-z"));
    await finish();
    expectPath(page);
    expect(readPendingProject()).toBeNull();
    expect(readAccountPendingProject(owner)).toMatchObject({ serverDraftId: "server-z", url: replacement });
  });
});
