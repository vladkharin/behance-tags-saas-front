import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { Fragment, StrictMode, useEffect } from "react";
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { MainApp } from "../App";
import api from "../api/axios";
import { AuthProvider } from "../context/AuthContext";
import type { AuthContextType } from "../context/AuthContextInstance";
import type { UserProfile } from "../types/auth.types";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider } from "../context/ToastContext";
import { useAuth } from "../hooks/useAuth";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { ToastContainer } from "../components/ui/ToastContainer";
import { AddProjectView } from "../components/dashboard/AddProjectView";
import { EmptyProjectsView } from "../components/dashboard/EmptyProjectsView";
import { bindPendingProject, clearPendingProject, readPendingProject, savePendingProject } from "../services/pendingProject";
import type { BehanceProject } from "../types/analytics.types";
import { i18n } from "../test/setup";

vi.mock("../utils/confetti", () => ({ fireConfetti: vi.fn() }));

const accountA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const accountB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const projectUrl = "https://www.behance.net/gallery/123456789/Handoff-Case";
const otherUrl = "https://www.behance.net/gallery/987654321/Other-Case";
const authResponse = { user: accountA, access_token: "fixture-session-a", isAdmin: false };
const originalAdapter = api.defaults.adapter;
let auth: AuthContextType;
let projects: BehanceProject[];
let plan: string;
let failImport: boolean;
let failLogin: boolean;
let pendingAuth: Promise<typeof authResponse> | null;
let pendingImport: Promise<BehanceProject> | null;
let pendingProfile: Promise<UserProfile> | null;
let adapter: ReturnType<typeof vi.fn<AxiosAdapter>>;

function makeProject(url = projectUrl): BehanceProject {
  return {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    behanceId: "123456789",
    userId: accountA,
    title: "Fixture project",
    url,
    views: 0,
    appreciations: 0,
    comments: 0,
    analysisStatus: "IDLE",
    isScheduled: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastAnalyzedAt: new Date().toISOString(),
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
function response(config: InternalAxiosRequestConfig, data: unknown, status = 200) {
  return { config, data, status, statusText: status === 200 ? "OK" : "Error", headers: {} };
}
function rejectHttp(config: InternalAxiosRequestConfig, status: number, message: string): never {
  throw new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, response(config, { message }, status));
}
function callsTo(path: string) {
  return adapter.mock.calls.filter(([config]) => config.url === path);
}
function SessionProbe() {
  const value = useAuth();
  useEffect(() => { auth = value; }, [value]);
  return <output aria-label="Current account">{value.user || "guest"}</output>;
}
function view(path = "/", strict = false) {
  const Mode = strict ? StrictMode : Fragment;
  return render(
    <Mode>
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider><AuthProvider><ToastProvider>
        <MainApp /><ConfirmModal /><ToastContainer /><SessionProbe />
      </ToastProvider></AuthProvider></ThemeProvider>
    </MemoryRouter>
    </Mode>,
  );
}
function enterCredentials() {
  fireEvent.change(screen.getByPlaceholderText("example@domain.com"), { target: { value: "fixture@example.test" } });
  fireEvent.change(screen.getByPlaceholderText("••••••••"), { target: { value: "Fixture password 123" } });
}
function seedAccount(id = accountA) {
  localStorage.setItem("token", id === accountA ? "fixture-session-a" : "fixture-session-b");
  localStorage.setItem("userId", id);
}
async function switchAccount(id: string) {
  await act(async () => {
    seedAccount(id);
    window.dispatchEvent(new StorageEvent("storage", { key: "token" }));
  });
  await waitFor(() => expect(screen.getByLabelText("Current account")).toHaveTextContent(id));
}

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  clearPendingProject();
  localStorage.setItem("onboarding_complete", "true");
  projects = [];
  plan = "FREE";
  failImport = false;
  failLogin = false;
  pendingAuth = null;
  pendingImport = null;
  pendingProfile = null;
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  await i18n.changeLanguage("ru");
  adapter = vi.fn<AxiosAdapter>(async (config) => {
    const data = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    if (config.url?.startsWith("/events/")) return response(config, { success: true });
    if (config.url === "/auth/register") return response(config, { requiresVerification: true, email: "fixture@example.test" });
    if (config.url === "/auth/login") {
      if (failLogin) return rejectHttp(config, 401, "Неверный email или пароль");
      return response(config, pendingAuth ? await pendingAuth : authResponse);
    }
    if (config.url === "/auth/verify-code") {
      if (data.code === "000000") return rejectHttp(config, 400, "Неверный код подтверждения");
      return response(config, pendingAuth ? await pendingAuth : authResponse);
    }
    if (config.url === "/auth/me") {
      const id = config.headers.Authorization === "Bearer fixture-session-b" ? accountB : accountA;
      return response(config, pendingProfile ? await pendingProfile : { id, email: "fixture@example.test", plan, isAdmin: false, isEmailVerified: true, tagBalance: 90 });
    }
    if (config.url === "/scraper/projects") return response(config, projects);
    if (config.url === "/scraper/import-case") {
      if (failImport) return rejectHttp(config, 500, "Не удалось добавить проект. Повторите попытку.");
      const project = pendingImport ? await pendingImport : makeProject(data.url);
      return response(config, project);
    }
    if (config.url?.startsWith("/scraper/project/")) return response(config, { activeProject: projects[0] || makeProject(), tagsMatrix: [], plan, tagBalance: 90, status: "IDLE", lastAnalyzedAt: new Date().toISOString() });
    if (config.url?.endsWith("/history")) return response(config, { analytics: {} });
    throw new Error(`Unexpected mocked API route: ${config.url}`);
  });
  api.defaults.adapter = adapter;
});
afterEach(async () => {
  cleanup();
  api.defaults.adapter = originalAdapter;
  clearPendingProject();
  vi.restoreAllMocks();
  await i18n.changeLanguage("ru");
});

describe("A project link through real authentication components", () => {
  it.each([
    "/guides/kak-pravilno-podbirat-tegi-na-behance",
    "/guides/statistika-behance-i-pozicii-po-tegam",
  ])("carries a guide submission through registration and email verification without importing automatically: %s", async (path) => {
    view(path);
    const formInput = screen.getByLabelText(i18n.t("landing.projectLink.label"));
    fireEvent.change(formInput, { target: { value: `${projectUrl}?private=never-send#secret` } });
    fireEvent.submit(formInput.closest("form")!);
    expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId: null });
    expect(screen.getByText(projectUrl)).toBeInTheDocument();
    expect(callsTo("/auth/register")).toHaveLength(0);
    enterCredentials();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
    const otp = await screen.findByPlaceholderText("••••••");
    expect(localStorage.getItem("token")).toBeNull();
    expect(readPendingProject()?.accountId).toBeNull();
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
    fireEvent.change(otp, { target: { value: "123456" } });
    await screen.findByDisplayValue(projectUrl);
    expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId: accountA });
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
    const beforeImport = adapter.mock.calls.map(([config]) => ({ url: config.url, data: config.data }));
    expect(JSON.stringify(beforeImport)).not.toMatch(/123456789|Private-Case|private=|never-send|secret/);
    fireEvent.click(screen.getByRole("button", { name: i18n.t("modals.addProject.submitBtn") }));
    await waitFor(() => expect(callsTo("/scraper/import-case")).toHaveLength(1));
    expect(JSON.parse(callsTo("/scraper/import-case")[0][0].data)).toEqual({ url: projectUrl });
  });

  it.each([
    "/guides/kak-pravilno-podbirat-tegi-na-behance",
    "/guides/statistika-behance-i-pozicii-po-tegam",
  ])("takes a signed-in guide reader to the existing review and plan-limit flow: %s", async (path) => {
    projects = [makeProject(otherUrl)];
    seedAccount();
    view(path);
    await waitFor(() => expect(callsTo("/auth/me")).toHaveLength(1));
    const input = screen.getByLabelText(i18n.t("landing.projectLink.label"));
    fireEvent.change(input, { target: { value: projectUrl } });
    fireEvent.submit(input.closest("form")!);
    await screen.findByRole("region", { name: i18n.t("pendingProject.offerTitle") });
    expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId: accountA });
    expect(callsTo("/auth/register")).toHaveLength(0);
    expect(callsTo("/events/cta")).toHaveLength(0);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: i18n.t("pendingProject.add") }));
    expect(screen.getByText(i18n.t("dashboard.dialogs.limitTitle"))).toBeInTheDocument();
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
  });

  it("keeps successful login and draft binding through StrictMode's setup/cleanup rehearsal", async () => {
    savePendingProject(projectUrl);
    view("/auth", true);
    enterCredentials();
    fireEvent.click(screen.getByRole("button", { name: "Войти" }));
    await screen.findByDisplayValue(projectUrl);
    expect(readPendingProject()?.accountId).toBe(accountA);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
  });
  it("keeps consent and OTP, prefills only after verification, and waits for an explicit import", async () => {
    view();
    fireEvent.change(screen.getByLabelText(i18n.t("landing.projectLink.label")), { target: { value: `${projectUrl}?utm_source=private#token` } });
    fireEvent.submit(screen.getByLabelText(i18n.t("landing.projectLink.label")).closest("form")!);
    expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId: null });
    expect(screen.getByText(projectUrl)).toBeInTheDocument();
    enterCredentials();
    fireEvent.submit(screen.getByRole("button", { name: "Зарегистрироваться" }).closest("form")!);
    expect(callsTo("/auth/register")).toHaveLength(0);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
    const otp = await screen.findByPlaceholderText("••••••");
    expect(readPendingProject()?.accountId).toBeNull();
    expect(localStorage.getItem("token")).toBeNull();
    fireEvent.change(otp, { target: { value: "000000" } });
    await screen.findByText("Неверный код подтверждения");
    expect(readPendingProject()?.accountId).toBeNull();
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
    fireEvent.change(otp, { target: { value: "123456" } });
    const input = await screen.findByDisplayValue(projectUrl);
    expect(input).toHaveAttribute("id", "new-project-url");
    expect(readPendingProject()?.accountId).toBe(accountA);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
    expect(callsTo("/auth/register")[0][0].data).not.toContain("behance.net");
    expect(callsTo("/auth/verify-code")[1][0].data).not.toContain("behance.net");
    failImport = true;
    fireEvent.click(screen.getByRole("button", { name: i18n.t("modals.addProject.submitBtn") }));
    await screen.findByText("Не удалось добавить проект. Повторите попытку.");
    expect(screen.getByDisplayValue(projectUrl)).toBeInTheDocument();
    expect(readPendingProject()?.url).toBe(projectUrl);
    failImport = false;
    fireEvent.click(screen.getByRole("button", { name: i18n.t("modals.addProject.submitBtn") }));
    await waitFor(() => expect(readPendingProject()).toBeNull());
    expect(callsTo("/scraper/import-case")).toHaveLength(2);
  });

  it("preserves a guest draft after the real axios 401 logout notification", async () => {
    savePendingProject(projectUrl);
    failLogin = true;
    view("/auth");
    enterCredentials();
    fireEvent.click(screen.getByRole("button", { name: "Войти" }));
    await screen.findByText("Неверный email или пароль");
    expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId: null });
    expect(screen.getByText(projectUrl)).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("lets the guest explicitly remove the saved link before authentication", () => {
    savePendingProject(projectUrl);
    view("/auth?mode=register");
    fireEvent.click(screen.getByRole("button", { name: i18n.t("pendingProject.clear") }));
    expect(readPendingProject()).toBeNull();
    expect(screen.queryByText(projectUrl)).not.toBeInTheDocument();
    expect(callsTo("/auth/register")).toHaveLength(0);
  });

  it("prefills a bound draft after remount and clears it on active-account logout", async () => {
    savePendingProject(projectUrl);
    bindPendingProject(accountA);
    seedAccount();
    const first = view();
    await screen.findByDisplayValue(projectUrl);
    first.unmount();
    view();
    await screen.findByDisplayValue(projectUrl);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
    await act(async () => auth.logout());
    expect(readPendingProject()).toBeNull();
    expect(screen.queryByDisplayValue(projectUrl)).not.toBeInTheDocument();
  });

  it("never claims a guest draft just because an existing token is present", async () => {
    savePendingProject(projectUrl);
    seedAccount();
    view();
    await screen.findByLabelText(i18n.t("modals.addProject.urlLabel"));
    expect(readPendingProject()).toBeNull();
    expect(screen.queryByDisplayValue(projectUrl)).not.toBeInTheDocument();
  });

  it("does not transfer a bound link to an account arriving through storage", async () => {
    savePendingProject(projectUrl);
    bindPendingProject(accountA);
    seedAccount();
    view();
    await screen.findByDisplayValue(projectUrl);
    await switchAccount(accountB);
    await screen.findByLabelText(i18n.t("modals.addProject.urlLabel"));
    expect(readPendingProject()).toBeNull();
    expect(screen.queryByDisplayValue(projectUrl)).not.toBeInTheDocument();
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
  });

  it.each(["login", "verifyCode"] as const)("ignores a late %s response after guest logout", async (method) => {
    savePendingProject(projectUrl);
    const waiting = deferred<typeof authResponse>();
    pendingAuth = waiting.promise;
    view("/auth");
    let result!: Promise<unknown>;
    act(() => {
      result = (method === "login" ? auth.login({ email: "fixture@example.test", password: "fixture" }) : auth.verifyCode({ email: "fixture@example.test", code: "123456" })).catch((error: unknown) => error);
    });
    await waitFor(() => expect(callsTo(method === "login" ? "/auth/login" : "/auth/verify-code")).toHaveLength(1));
    await act(async () => auth.logout());
    let error: unknown;
    await act(async () => { waiting.resolve(authResponse); error = await result; });
    expect(error).toBeInstanceOf(DOMException);
    expect(localStorage.getItem("token")).toBeNull();
    expect(readPendingProject()).toMatchObject({ accountId: null, url: projectUrl });
  });

  it("does not apply an old OTP response after an external account switch", async () => {
    savePendingProject(projectUrl);
    const waiting = deferred<typeof authResponse>();
    pendingAuth = waiting.promise;
    view("/auth");
    let result!: Promise<unknown>;
    act(() => { result = auth.verifyCode({ email: "fixture@example.test", code: "123456" }).catch((error: unknown) => error); });
    await waitFor(() => expect(callsTo("/auth/verify-code")).toHaveLength(1));
    await switchAccount(accountB);
    await act(async () => { waiting.resolve(authResponse); await result; });
    expect(localStorage.getItem("token")).toBe("fixture-session-b");
    expect(screen.getByLabelText("Current account")).toHaveTextContent(accountB);
    expect(readPendingProject()).toBeNull();
  });

  it.each(["login", "verifyCode"] as const)("keeps the new account and its draft after an old guest %s request returns 401", async (method) => {
    savePendingProject(projectUrl);
    const waiting = deferred<typeof authResponse>();
    pendingAuth = waiting.promise;
    view("/auth");
    let result!: Promise<unknown>;
    const endpoint = method === "login" ? "/auth/login" : "/auth/verify-code";
    act(() => {
      result = (method === "login" ? auth.login({ email: "fixture@example.test", password: "fixture" }) : auth.verifyCode({ email: "fixture@example.test", code: "123456" })).catch((error: unknown) => error);
    });
    await waitFor(() => expect(callsTo(endpoint)).toHaveLength(1));
    const oldRequest = callsTo(endpoint)[0][0];
    expect(oldRequest.headers.Authorization).toBeUndefined();
    await switchAccount(accountB);
    await waitFor(() => expect(auth.profile?.id).toBe(accountB));
    savePendingProject(otherUrl);
    bindPendingProject(accountB);
    const nextDraft = readPendingProject();
    await act(async () => {
      waiting.reject(new AxiosError("Old guest authentication failed", "ERR_BAD_REQUEST", oldRequest, undefined, response(oldRequest, { message: "Неверные данные" }, 401)));
      await result;
    });
    expect(localStorage.getItem("token")).toBe("fixture-session-b");
    expect(localStorage.getItem("userId")).toBe(accountB);
    expect(auth.profile?.id).toBe(accountB);
    expect(screen.getByLabelText("Current account")).toHaveTextContent(accountB);
    expect(readPendingProject()).toEqual(nextDraft);
  });

  it.each(["login", "verifyCode"] as const)("does not let an unmounted provider's %s replace a new session or draft", async (method) => {
    savePendingProject(projectUrl);
    const waiting = deferred<typeof authResponse>();
    pendingAuth = waiting.promise;
    const previous = view("/auth");
    let result!: Promise<unknown>;
    act(() => {
      result = (method === "login" ? auth.login({ email: "fixture@example.test", password: "fixture" }) : auth.verifyCode({ email: "fixture@example.test", code: "123456" })).catch((error: unknown) => error);
    });
    await waitFor(() => expect(callsTo(method === "login" ? "/auth/login" : "/auth/verify-code")).toHaveLength(1));
    previous.unmount();
    seedAccount(accountB);
    savePendingProject(otherUrl);
    bindPendingProject(accountB);
    const nextDraft = readPendingProject();
    view();
    await screen.findByDisplayValue(otherUrl);
    let error: unknown;
    await act(async () => { waiting.resolve(authResponse); error = await result; });
    expect(error).toBeInstanceOf(DOMException);
    expect(localStorage.getItem("token")).toBe("fixture-session-b");
    expect(screen.getByLabelText("Current account")).toHaveTextContent(accountB);
    expect(readPendingProject()).toEqual(nextDraft);
  });

  it("ignores a late profile response from a previous provider even when the same token survives remount", async () => {
    seedAccount();
    const waiting = deferred<UserProfile>();
    pendingProfile = waiting.promise;
    const previous = view();
    await waitFor(() => expect(callsTo("/auth/me")).toHaveLength(1));
    previous.unmount();
    pendingProfile = null;
    plan = "PRO_STREAM";
    view();
    await waitFor(() => expect(localStorage.getItem("userPlan")).toBe("PRO_STREAM"));
    savePendingProject(otherUrl);
    bindPendingProject(accountA);
    const nextDraft = readPendingProject();
    await act(async () => waiting.resolve({ id: accountA, email: "old-profile@example.test", plan: "FREE" }));
    expect(localStorage.getItem("userPlan")).toBe("PRO_STREAM");
    expect(localStorage.getItem("userEmail")).toBe("fixture@example.test");
    expect(readPendingProject()).toEqual(nextDraft);
  });
});

describe("Safe cabinet handoff", () => {
  it("offers the link beside existing projects and enforces the current plan's project limit", async () => {
    projects = [makeProject(otherUrl)];
    savePendingProject(projectUrl);
    bindPendingProject(accountA);
    seedAccount();
    view();
    await screen.findByRole("region", { name: i18n.t("pendingProject.offerTitle") });
    expect(screen.queryByDisplayValue(projectUrl)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: i18n.t("pendingProject.add") }));
    expect(screen.getByText(i18n.t("dashboard.dialogs.limitTitle"))).toBeInTheDocument();
    expect(readPendingProject()?.url).toBe(projectUrl);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
  });

  it("opens the carried link explicitly when the account has room for a project", async () => {
    projects = [makeProject(otherUrl)];
    plan = "PRO_STREAM";
    savePendingProject(projectUrl);
    bindPendingProject(accountA);
    seedAccount();
    view();
    await screen.findByRole("region", { name: i18n.t("pendingProject.offerTitle") });
    await screen.findByRole("heading", { name: "Fixture project", level: 1 });
    fireEvent.click(screen.getByRole("button", { name: i18n.t("pendingProject.add") }));
    await screen.findByDisplayValue(projectUrl);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
  });

  it("retains a newer same-URL draft when an older explicit import succeeds", async () => {
    savePendingProject(projectUrl);
    bindPendingProject(accountA);
    seedAccount();
    const waiting = deferred<BehanceProject>();
    pendingImport = waiting.promise;
    view();
    await screen.findByDisplayValue(projectUrl);
    const oldId = readPendingProject()!.draftId;
    fireEvent.click(screen.getByRole("button", { name: i18n.t("modals.addProject.submitBtn") }));
    await waitFor(() => expect(callsTo("/scraper/import-case")).toHaveLength(1));
    savePendingProject(projectUrl);
    bindPendingProject(accountA);
    const newId = readPendingProject()!.draftId;
    expect(newId).not.toBe(oldId);
    await act(async () => waiting.resolve(makeProject()));
    expect(readPendingProject()?.draftId).toBe(newId);
  });

  it("keeps a carried link entirely out of the public demo", async () => {
    savePendingProject(projectUrl);
    const draft = readPendingProject();
    view("/demo");
    await screen.findByText(/В демо показаны заранее заданные примеры/);
    expect(screen.queryByText(projectUrl)).not.toBeInTheDocument();
    expect(readPendingProject()).toEqual(draft);
    expect(callsTo("/scraper/import-case")).toHaveLength(0);
  });

  it.each(["add", "empty"] as const)("preserves user input across %s form rerenders and explicit draft clearing", (kind) => {
    const clear = vi.fn();
    const add = vi.fn().mockResolvedValue(undefined);
    const form = (initialUrl: string) => kind === "add"
      ? <AddProjectView hasCustomTags={false} actionLoading={false} onImport={add} onTryDemo={vi.fn()} onOpenMobileMenu={vi.fn()} initialUrl={initialUrl} onClearPendingProject={clear} />
      : <EmptyProjectsView onAddProject={add} onLoadDemo={vi.fn()} initialUrl={initialUrl} onClearPendingProject={clear} />;
    const element = (initialUrl: string) => <ThemeProvider><ToastProvider>{form(initialUrl)}</ToastProvider></ThemeProvider>;
    const rendered = render(element(projectUrl));
    const input = screen.getByDisplayValue(projectUrl);
    fireEvent.change(input, { target: { value: otherUrl } });
    rendered.rerender(element(projectUrl));
    expect(input).toHaveValue(otherUrl);
    fireEvent.click(screen.getByRole("button", { name: i18n.t("pendingProject.clear") }));
    expect(clear).toHaveBeenCalledOnce();
    expect(input).toHaveValue(otherUrl);
    fireEvent.submit(input.closest("form")!);
    expect(add).toHaveBeenCalledWith(otherUrl, ...(kind === "add" ? [undefined] : []));
  });
});
