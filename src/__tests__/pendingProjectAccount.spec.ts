import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ServerPendingProject } from "../types/auth.types";

const { clearServer, getProfile } = vi.hoisted(() => ({ clearServer: vi.fn(), getProfile: vi.fn() }));
vi.mock("../api/auth.service", () => ({ authService: { clearPendingProjectServer: clearServer, getProfile } }));
const URL_A = "https://www.behance.net/gallery/123456/My-Design-Case";
const URL_B = "https://www.behance.net/gallery/987654/Another-Project";
const now = Date.UTC(2026, 11, 12, 12);
const TTL = 86400000;
const draft = (id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", url = URL_A): ServerPendingProject => ({ url, draftId: id, expiresAt: new Date(now + TTL).toISOString() });
const service = () => import("../services/pendingProject");
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
function session(id = "account-a", token = "fixture-a") {
  localStorage.setItem("userId", id);
  localStorage.setItem("token", token);
}
beforeEach(() => {
  vi.resetModules(); vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear();
  vi.useFakeTimers(); vi.setSystemTime(now); clearServer.mockResolvedValue({ cleared: true });
  getProfile.mockResolvedValue({ id: "account-a", isEmailVerified: true, pendingProject: draft() });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Account-bound server drafts and independent compare generations", () => {
  it("recovers an owner draft in an empty document without anonymous browser persistence", async () => {
    const api = await service();
    api.observeAccountPendingProject("account-a", draft());
    expect(api.readPendingProject()).toBeNull();
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.length).toBe(0);
    expect(api.readAccountPendingProject("account-a")).toMatchObject({ url: URL_A, accountId: "account-a", serverDraftId: draft().draftId });
    expect(api.readAccountPendingProject("account-a")?.localDraftId).toBeUndefined();
    expect(api.readAccountPendingProject("account-b")).toBeNull();
    vi.resetModules();
    expect((await service()).readAccountPendingProject("account-a")).toBeNull();
  });

  it("accepts the server expiry when the client clock is behind its creation time", async () => {
    const api = await service();
    api.observeAccountPendingProject("account-a", { ...draft(), expiresAt: new Date(now + TTL + 30000).toISOString() });
    expect(api.readAccountPendingProject("account-a")?.expiresAt).toBe(now + TTL + 30000);
  });

  it("keeps explicit local priority and uses two independent CAS IDs even for the same URL", async () => {
    const api = await service(); session();
    api.savePendingProject(URL_A); api.bindPendingProject("account-a");
    const localId = api.readPendingProject()!.draftId;
    api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    expect(snapshot).toMatchObject({ url: URL_A, draftId: localId, localDraftId: localId, serverDraftId: draft().draftId });
    expect(snapshot.localDraftId).not.toBe(snapshot.serverDraftId);
    expect(await api.resolvePendingProject(snapshot, "account-a")).toEqual({ cleared: true });
    expect(clearServer).toHaveBeenCalledWith(draft().draftId);
    expect(api.readAccountPendingProject("account-a")).toBeNull();
    api.observeAccountPendingProject("account-a", draft());
    expect(api.readAccountPendingProject("account-a")).toBeNull();
  });

  it("resolves the observed server generation separately when explicit local URL differs", async () => {
    const api = await service(); session(); api.savePendingProject(URL_B); api.bindPendingProject("account-a");
    api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    expect(snapshot.url).toBe(URL_B);
    expect(await api.resolvePendingProject(snapshot, "account-a")).toEqual({ cleared: true });
    expect(clearServer).toHaveBeenCalledWith(draft().draftId);
    expect(api.readPendingProject()).toBeNull();
  });

  it.each([false, "network"] as const)("keeps local and observed draft after failed server clear: %s", async failure => {
    const api = await service(); session(); api.savePendingProject(URL_A); api.bindPendingProject("account-a"); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    if (failure === "network") clearServer.mockRejectedValue(new Error("Offline"));
    else clearServer.mockResolvedValue({ cleared: false });
    if (failure === "network") await expect(api.resolvePendingProject(snapshot, "account-a")).rejects.toThrow("Offline");
    else expect(await api.resolvePendingProject(snapshot, "account-a")).toEqual({ cleared: false });
    expect(api.readAccountPendingProject("account-a")).toEqual(snapshot);
  });

  it("refreshes a missing server generation after CAS failure so a subsequent clear can resolve the local draft", async () => {
    const api = await service(); session(); api.savePendingProject(URL_A); api.bindPendingProject("account-a"); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    clearServer.mockResolvedValue({ cleared: false }); getProfile.mockResolvedValue({ id: "account-a", isEmailVerified: true, pendingProject: null });
    expect(await api.resolvePendingProject(snapshot, "account-a")).toEqual({ cleared: false });
    const localOnly = api.readAccountPendingProject("account-a")!;
    expect(localOnly).toMatchObject({ url: URL_A, localDraftId: snapshot.localDraftId });
    expect(localOnly.serverDraftId).toBeUndefined();
    expect(await api.resolvePendingProject(localOnly, "account-a")).toEqual({ cleared: true });
    expect(api.readAccountPendingProject("account-a")).toBeNull();
    expect(clearServer).toHaveBeenCalledOnce();
  });

  it("refreshes a replacement server generation after CAS failure without replacing explicit local intent", async () => {
    const api = await service(); session(); api.savePendingProject(URL_A); api.bindPendingProject("account-a"); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    const replacement = draft("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", URL_B);
    clearServer.mockResolvedValue({ cleared: false }); getProfile.mockResolvedValue({ id: "account-a", isEmailVerified: true, pendingProject: replacement });
    expect(await api.resolvePendingProject(snapshot, "account-a")).toEqual({ cleared: false });
    expect(api.readAccountPendingProject("account-a")).toMatchObject({ url: URL_A, localDraftId: snapshot.localDraftId, serverDraftId: replacement.draftId });
  });

  it("does not apply an obsolete CAS refresh after a newer observed profile or account switch", async () => {
    const api = await service(); session(); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    const wait = deferred<{ id: string; isEmailVerified: boolean; pendingProject: ServerPendingProject }>();
    clearServer.mockResolvedValue({ cleared: false }); getProfile.mockReturnValue(wait.promise);
    const result = api.resolvePendingProject(snapshot, "account-a");
    await vi.waitFor(() => expect(getProfile).toHaveBeenCalledOnce());
    const replacement = draft("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", URL_B);
    api.observeAccountPendingProject("account-a", replacement);
    wait.resolve({ id: "account-a", isEmailVerified: true, pendingProject: draft() });
    expect(await result).toEqual({ cleared: false });
    expect(api.readAccountPendingProject("account-a")).toMatchObject({ serverDraftId: replacement.draftId, url: URL_B });
  });

  it("ignores a stale AuthContext profile observation after a newer CAS refresh", async () => {
    const api = await service(); session(); api.observeAccountPendingProject("account-a", draft());
    const oldRequest = api.beginPendingProjectObservation();
    const snapshot = api.readAccountPendingProject("account-a")!;
    clearServer.mockResolvedValue({ cleared: false }); getProfile.mockResolvedValue({ id: "account-a", isEmailVerified: true, pendingProject: null });
    await api.resolvePendingProject(snapshot, "account-a");
    api.observeAccountPendingProject("account-a", draft(), oldRequest);
    expect(api.readAccountPendingProject("account-a")).toBeNull();
  });

  it("cannot erase a newer same-URL local draft after a delayed server clear", async () => {
    const api = await service(); session(); api.savePendingProject(URL_A); api.bindPendingProject("account-a"); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    const wait = deferred<{ cleared: boolean }>(); clearServer.mockReturnValue(wait.promise);
    const result = api.resolvePendingProject(snapshot, "account-a");
    await vi.waitFor(() => expect(clearServer).toHaveBeenCalledOnce());
    api.savePendingProject(URL_A); api.bindPendingProject("account-a");
    const replacement = api.readPendingProject()!;
    wait.resolve({ cleared: true });
    expect(await result).toEqual({ cleared: false });
    expect(api.readPendingProject()).toEqual(replacement);
  });

  it("cannot erase a newer server generation after an older DELETE completes", async () => {
    const api = await service(); session(); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    const wait = deferred<{ cleared: boolean }>(); clearServer.mockReturnValue(wait.promise);
    const result = api.resolvePendingProject(snapshot, "account-a");
    await vi.waitFor(() => expect(clearServer).toHaveBeenCalledOnce());
    const replacement = draft("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", URL_B);
    api.observeAccountPendingProject("account-a", replacement);
    wait.resolve({ cleared: true }); await result;
    expect(api.readAccountPendingProject("account-a")).toMatchObject({ serverDraftId: replacement.draftId, url: URL_B });
  });

  it("does not clear local state or another owner after account/token changes during DELETE", async () => {
    const api = await service(); session(); api.savePendingProject(URL_A); api.bindPendingProject("account-a"); api.observeAccountPendingProject("account-a", draft());
    const snapshot = api.readAccountPendingProject("account-a")!;
    const wait = deferred<{ cleared: boolean }>(); clearServer.mockReturnValue(wait.promise);
    const result = api.resolvePendingProject(snapshot, "account-a");
    await vi.waitFor(() => expect(clearServer).toHaveBeenCalledOnce());
    session("account-b", "fixture-b"); api.clearPendingProjectOnAccountChange("account-b"); api.clearObservedPendingProjects();
    api.savePendingProject(URL_B); api.bindPendingProject("account-b"); api.observeAccountPendingProject("account-b", draft("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", URL_B));
    const replacement = api.readAccountPendingProject("account-b");
    wait.resolve({ cleared: true }); expect(await result).toEqual({ cleared: false });
    expect(api.readAccountPendingProject("account-b")).toEqual(replacement);
    expect(await api.resolvePendingProject(snapshot, "account-a")).toEqual({ cleared: false });
    expect(clearServer).toHaveBeenCalledOnce();
  });

  it("expires the recovered draft exactly at server expiry without extending it", async () => {
    const api = await service(); api.observeAccountPendingProject("account-a", draft());
    vi.setSystemTime(now + TTL - 1); expect(api.readAccountPendingProject("account-a")?.url).toBe(URL_A);
    vi.setSystemTime(now + TTL); expect(api.readAccountPendingProject("account-a")).toBeNull();
    api.observeAccountPendingProject("account-a", draft()); expect(api.readAccountPendingProject("account-a")).toBeNull();
  });

  it.each([
    { ...draft(), url: `${URL_A}?private=secret` },
    { ...draft(), draftId: "has space" },
    { ...draft(), expiresAt: "not a date" },
    { ...draft(), expiresAt: "2027" },
    { ...draft(), expiresAt: new Date(now).toISOString() },
    { ...draft(), email: "private@example.test" },
  ])("rejects malformed, noncanonical or expired server drafts", async invalid => {
    const api = await service(); api.observeAccountPendingProject("account-a", invalid);
    expect(api.readAccountPendingProject("account-a")).toBeNull();
  });
});
