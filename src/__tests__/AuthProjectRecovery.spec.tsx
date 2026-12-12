import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { AuthProvider } from "../context/AuthContext";
import type { AuthContextType } from "../context/AuthContextInstance";
import type { ServerPendingProject, UserProfile } from "../types/auth.types";
import { useAuth } from "../hooks/useAuth";
import api from "../api/axios";
import { bindPendingProject, clearObservedPendingProjects, clearPendingProject, observeAccountPendingProject, readAccountPendingProject, savePendingProject } from "../services/pendingProject";

const accountA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const accountB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const URL_A = "https://www.behance.net/gallery/123456/Recovery-Case";
const URL_B = "https://www.behance.net/gallery/987654/Replacement-Case";
const authResponse = { user: accountA, access_token: "fixture-a" };
const credentials = { email: "fixture@example.test", password: "Fixture password 123" };
const originalAdapter = api.defaults.adapter;
let auth: AuthContextType;
let adapter: ReturnType<typeof vi.fn<AxiosAdapter>>;
let serverDraft: ServerPendingProject | null;
let profileOverride: ((config: InternalAxiosRequestConfig) => Promise<UserProfile>) | undefined;
let loginReply: Promise<typeof authResponse> | undefined;
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
function reply(config: InternalAxiosRequestConfig, data: unknown, status = 200) {
  return { config, data, status, statusText: status === 200 ? "OK" : "Error", headers: {} };
}
function profile(id = accountA): UserProfile {
  return { id, email: "fixture@example.test", isEmailVerified: true, pendingProject: id === accountA ? serverDraft : null };
}
function Probe() {
  const value = useAuth();
  useEffect(() => { auth = value; }, [value]);
  const pending = readAccountPendingProject(value.user);
  return <><output aria-label="Current owner">{value.user || "guest"}</output><output aria-label="Carried URL">{pending?.url || "none"}</output></>;
}
function mount() { return render(<AuthProvider><Probe /></AuthProvider>); }
function seed(id = accountA) {
  localStorage.setItem("userId", id);
  localStorage.setItem("token", id === accountA ? "fixture-a" : "fixture-b");
}
async function switchAccount(id: string) {
  await act(async () => { seed(id); window.dispatchEvent(new StorageEvent("storage", { key: "token" })); });
  await waitFor(() => expect(auth.user).toBe(id));
}
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); clearPendingProject(); clearObservedPendingProjects();
  serverDraft = null; profileOverride = undefined; loginReply = undefined;
  adapter = vi.fn<AxiosAdapter>(async config => {
    const data = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    if (config.url === "/auth/register") {
      if (data.pendingProject) serverDraft = { url: data.pendingProject.url, draftId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", expiresAt: new Date(Date.now() + 86400000).toISOString() };
      return reply(config, { requiresVerification: true, email: credentials.email });
    }
    if (config.url === "/auth/login" || config.url === "/auth/verify-code") return reply(config, loginReply ? await loginReply : authResponse);
    if (config.url === "/auth/me") return reply(config, profileOverride ? await profileOverride(config) : profile(config.headers.Authorization === "Bearer fixture-b" ? accountB : accountA));
    throw new Error(`Unexpected mocked route: ${config.url}`);
  });
  api.defaults.adapter = adapter;
});
afterEach(() => { cleanup(); api.defaults.adapter = originalAdapter; clearPendingProject(); clearObservedPendingProjects(); vi.restoreAllMocks(); });

describe("Credentialed registration and owner-only document recovery", () => {
  it.each(["new independent tab", "closed source tab", "another device"])("recovers the registered URL after OTP in a %s", async () => {
    savePendingProject(`${URL_A}?private=not-sent#secret`);
    const first = mount();
    await act(async () => { await auth.register(credentials); });
    const registerData = JSON.parse(adapter.mock.calls.find(([config]) => config.url === "/auth/register")![0].data);
    expect(registerData.pendingProject).toEqual({ url: URL_A });
    expect(registerData.pendingProject).not.toHaveProperty("draftId");
    expect(localStorage.getItem("token")).toBeNull();
    first.unmount();
    // A distinct document has no anonymous draft storage or provider state.
    sessionStorage.clear(); clearPendingProject(); clearObservedPendingProjects(); localStorage.clear();
    mount();
    expect(screen.getByLabelText("Carried URL")).toHaveTextContent("none");
    await act(async () => { await auth.verifyCode({ email: credentials.email, code: "123456" }); });
    await waitFor(() => expect(screen.getByLabelText("Carried URL")).toHaveTextContent(URL_A));
    expect(readAccountPendingProject(accountA)).toMatchObject({ url: URL_A, serverDraftId: serverDraft!.draftId });
    expect(sessionStorage.getItem("beranked:pending-project:v1")).toBeNull();
    const verify = adapter.mock.calls.filter(([config]) => config.url === "/auth/verify-code");
    expect(JSON.parse(verify[0][0].data)).toEqual({ email: credentials.email, code: "123456" });
    expect(adapter.mock.calls.some(([config]) => config.url?.startsWith("/scraper/"))).toBe(false);
    expect(JSON.stringify(adapter.mock.calls)).not.toContain("not-sent");
  });

  it.each(["bound", "expired"])("does not attach a %s local draft to registration", async kind => {
    savePendingProject(URL_A);
    if (kind === "bound") bindPendingProject(accountB);
    else vi.spyOn(Date, "now").mockReturnValue(Date.now() + 86400000);
    mount(); await act(async () => { await auth.register(credentials); });
    const request = adapter.mock.calls.find(([config]) => config.url === "/auth/register")![0];
    expect(JSON.parse(request.data)).not.toHaveProperty("pendingProject");
  });

  it("ignores a caller-supplied draft without a valid local anonymous intent", async () => {
    mount();
    await act(async () => { await auth.register({ ...credentials, pendingProject: { url: URL_A } } as typeof credentials); });
    const request = adapter.mock.calls.find(([config]) => config.url === "/auth/register")![0];
    expect(JSON.parse(request.data)).not.toHaveProperty("pendingProject");
  });

  it("keeps explicit local intent ahead of a different observed server URL", async () => {
    serverDraft = { url: URL_B, draftId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", expiresAt: new Date(Date.now() + 86400000).toISOString() };
    savePendingProject(URL_A); mount();
    await act(async () => { await auth.login(credentials); });
    expect(screen.getByLabelText("Carried URL")).toHaveTextContent(URL_A);
    expect(readAccountPendingProject(accountA)).toMatchObject({ url: URL_A, localDraftId: expect.any(String), serverDraftId: serverDraft.draftId });
  });

  it("does not expose server draft on an unverified profile", async () => {
    serverDraft = { url: URL_A, draftId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", expiresAt: new Date(Date.now() + 86400000).toISOString() };
    profileOverride = async () => ({ ...profile(), isEmailVerified: false });
    seed(); mount(); await waitFor(() => expect(auth.profile).not.toBeNull());
    expect(screen.getByLabelText("Carried URL")).toHaveTextContent("none");
  });

  it("clears local observed state on logout and recovers only that account after a fresh login", async () => {
    serverDraft = { url: URL_A, draftId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", expiresAt: new Date(Date.now() + 86400000).toISOString() };
    seed(); mount(); await waitFor(() => expect(screen.getByLabelText("Carried URL")).toHaveTextContent(URL_A));
    await act(async () => { auth.logout(); });
    expect(readAccountPendingProject(accountA)).toBeNull();
    expect(serverDraft?.url).toBe(URL_A);
    await act(async () => { await auth.login(credentials); });
    expect(screen.getByLabelText("Carried URL")).toHaveTextContent(URL_A);
  });

  it("ignores a late profile draft from a previous account and an unmounted provider", async () => {
    const old = deferred<UserProfile>(); profileOverride = config => config.headers.Authorization === "Bearer fixture-a" ? old.promise : Promise.resolve(profile(accountB));
    seed(); const first = mount();
    await waitFor(() => expect(adapter.mock.calls.some(([config]) => config.url === "/auth/me")).toBe(true));
    await switchAccount(accountB);
    const bDraft = { url: URL_B, draftId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", expiresAt: new Date(Date.now() + 86400000).toISOString() };
    observeAccountPendingProject(accountB, bDraft);
    first.unmount(); mount();
    await act(async () => { old.resolve({ ...profile(accountA), pendingProject: { url: URL_A, draftId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", expiresAt: new Date(Date.now() + 86400000).toISOString() } }); });
    expect(readAccountPendingProject(accountA)).toBeNull();
    expect(auth.user).toBe(accountB);
    expect(localStorage.getItem("token")).toBe("fixture-b");
  });

  it("does not resurrect a server draft when an old profile returns after logout", async () => {
    const old = deferred<UserProfile>(); profileOverride = () => old.promise;
    seed(); mount(); await waitFor(() => expect(adapter.mock.calls).toHaveLength(1));
    await act(async () => { auth.logout(); });
    await act(async () => { old.resolve({ ...profile(), pendingProject: { url: URL_A, draftId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", expiresAt: new Date(Date.now() + 86400000).toISOString() } }); });
    expect(readAccountPendingProject(accountA)).toBeNull();
    expect(auth.isAuthenticated).toBe(false);
  });

  it("keeps a new owner's server draft after an old guest login returns 401", async () => {
    const old = deferred<typeof authResponse>(); loginReply = old.promise;
    mount(); let result!: Promise<unknown>;
    act(() => { result = auth.login(credentials).catch(error => error); });
    await waitFor(() => expect(adapter.mock.calls.some(([config]) => config.url === "/auth/login")).toBe(true));
    const oldConfig = adapter.mock.calls.find(([config]) => config.url === "/auth/login")![0];
    await switchAccount(accountB);
    const bDraft = { url: URL_B, draftId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", expiresAt: new Date(Date.now() + 86400000).toISOString() };
    observeAccountPendingProject(accountB, bDraft);
    await act(async () => { old.reject(new AxiosError("Old login failed", "ERR_BAD_REQUEST", oldConfig, undefined, reply(oldConfig, { message: "Denied" }, 401))); await result; });
    expect(readAccountPendingProject(accountB)?.url).toBe(URL_B);
    expect(localStorage.getItem("token")).toBe("fixture-b");
  });
});
