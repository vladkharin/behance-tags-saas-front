import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { DemoProjectLinkForm } from "../components/dashboard/DemoProjectLinkForm";
import { AuthContext, type AuthContextType } from "../context/AuthContextInstance";
import { ToastProvider, useToast } from "../context/ToastContext";
import { recordCtaClick } from "../services/acquisition";
import { clearPendingProject, readPendingProject, savePendingProject } from "../services/pendingProject";
import { i18n } from "../test/setup";

vi.mock("../services/acquisition", async (original) => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCtaClick: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../services/pendingProject", async (original) => ({
  ...await original<typeof import("../services/pendingProject")>(),
  savePendingProject: vi.fn(),
}));
const projectUrl = "https://www.behance.net/gallery/123456789/Private-Case";
const accountId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const paths = ["/demo"];
const guest: AuthContextType = {
  isAuthenticated: false, isLoading: false, user: null, profile: null, isAdmin: false,
  login: vi.fn(), register: vi.fn(), verifyCode: vi.fn(), resendCode: vi.fn(), logout: vi.fn(),
};
function Status() {
  const location = useLocation();
  const { toasts } = useToast();
  return <><output aria-label="Current URL">{location.pathname}{location.search}</output><output aria-label="Feedback">{toasts.map(toast => toast.message).join(" ")}</output></>;
}
function view(path = paths[0], auth = guest) {
  return render(<MemoryRouter initialEntries={[path]}><AuthContext.Provider value={auth}><ToastProvider><DemoProjectLinkForm /><Status /></ToastProvider></AuthContext.Provider></MemoryRouter>);
}
function submit(value: string) {
  const input = screen.getByLabelText(i18n.t("landing.projectLink.label"));
  fireEvent.change(input, { target: { value } });
  fireEvent.submit(input.closest("form")!);
  return input;
}
beforeEach(async () => {
  vi.clearAllMocks();
  clearPendingProject();
  const pending = await vi.importActual<typeof import("../services/pendingProject")>("../services/pendingProject");
  vi.mocked(savePendingProject).mockImplementation(pending.savePendingProject);
  await i18n.changeLanguage("ru");
});
afterEach(async () => { cleanup(); vi.restoreAllMocks(); clearPendingProject(); await i18n.changeLanguage("ru"); });

describe("Demo own project form", () => {
  for (const language of ["ru", "en"]) {
    it.each(paths)("normalizes and hands off a valid link with only its dedicated placement (%s, " + language + ")", async (path) => {
      await i18n.changeLanguage(language);
      vi.mocked(recordCtaClick).mockImplementationOnce(() => new Promise(() => undefined));
      view(path);
      expect(recordCtaClick).not.toHaveBeenCalled();
      const input = submit(`${projectUrl}?private=never-send#secret`);
      expect(input).toHaveAttribute("type", "url");
      expect(input).toHaveAttribute("inputmode", "url");
      expect(input).not.toHaveAttribute("name");
      expect(screen.getByLabelText("Current URL")).toHaveTextContent("/auth?mode=register");
      expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId: null });
      expect(recordCtaClick).toHaveBeenCalledExactlyOnceWith(path, "demo_project_submit");
      expect(JSON.stringify(vi.mocked(recordCtaClick).mock.calls)).not.toMatch(/123456789|Private-Case|private|secret|behance\.net/);
    });
  }
  it.each(["", "https://behance.net/profile", "https://behance.net.evil.example/gallery/123/Case", "https://secret:password@www.behance.net/gallery/123/Case"])("rejects invalid input without changing the saved draft or observing a submission: %s", async (url) => {
    const pending = await vi.importActual<typeof import("../services/pendingProject")>("../services/pendingProject");
    pending.savePendingProject(projectUrl);
    const before = readPendingProject();
    view();
    const input = submit(url);
    expect(screen.getByRole("alert")).toHaveTextContent(i18n.t("landing.projectLink.invalid"));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain("demo-project-error");
    expect(readPendingProject()).toEqual(before);
    expect(savePendingProject).not.toHaveBeenCalled();
    expect(recordCtaClick).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Current URL")).toHaveTextContent(paths[0]);
    fireEvent.change(input, { target: { value: projectUrl } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("keeps navigation independent of rejected telemetry", () => {
    vi.mocked(recordCtaClick).mockRejectedValueOnce(new Error("blocked"));
    view();
    submit(projectUrl);
    expect(screen.getByLabelText("Current URL")).toHaveTextContent("/auth?mode=register");
  });
  it("continues with an in-memory draft and a persistence notice", () => {
    vi.mocked(savePendingProject).mockReturnValueOnce({ saved: true, persisted: false });
    view();
    submit(projectUrl);
    expect(screen.getByLabelText("Feedback")).toHaveTextContent(i18n.t("pendingProject.notPersisted"));
    expect(screen.getByLabelText("Current URL")).toHaveTextContent("/auth?mode=register");
  });
  it("does not navigate or observe if the validated draft cannot be saved", () => {
    vi.mocked(savePendingProject).mockReturnValueOnce({ saved: false, persisted: false });
    view();
    submit(projectUrl);
    expect(recordCtaClick).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByLabelText("Current URL")).toHaveTextContent(paths[0]);
  });
  it.each(paths)("lets an authenticated owner explicitly bind a draft and go to review without a signup observation (%s)", (path) => {
    view(path, { ...guest, isAuthenticated: true, user: accountId });
    expect(screen.getByRole("button", { name: i18n.t("guides.projectLink.accountButton") })).toBeInTheDocument();
    submit(projectUrl);
    expect(readPendingProject()).toMatchObject({ url: projectUrl, accountId });
    expect(screen.getByLabelText("Current URL")).toHaveTextContent(/^\/$/);
    expect(recordCtaClick).not.toHaveBeenCalled();
  });
  it("waits while authentication is loading for a guest", () => {
    view("/demo", { ...guest, isLoading: true });
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByLabelText(i18n.t("landing.projectLink.label"))).toBeDisabled();
    submit(projectUrl);
    expect(savePendingProject).not.toHaveBeenCalled();
    expect(recordCtaClick).not.toHaveBeenCalled();
  });
  it("keeps the form separate from the fixed sample with stable accessible identifiers", () => {
    view();
    expect(screen.getByRole("region", { name: i18n.t("dashboard.demo.projectTitle") })).toBeInTheDocument();
    expect(screen.getByText(i18n.t("dashboard.demo.projectDescription"))).toBeInTheDocument();
    expect(screen.getByLabelText(i18n.t("landing.projectLink.label"))).toHaveAttribute("id", "demo-project-url");
    expect(screen.getByRole("heading")).toHaveAttribute("id", "demo-project-title");
  });
  it("waits for a signed-in account identifier instead of binding a draft to an unknown owner", () => {
    view(paths[0], { ...guest, isAuthenticated: true });
    expect(screen.getByRole("button")).toBeDisabled();
    submit(projectUrl);
    expect(savePendingProject).not.toHaveBeenCalled();
    expect(recordCtaClick).not.toHaveBeenCalled();
    expect(readPendingProject()).toBeNull();
  });
});

it.each(["ru","en"])("explains the next step only for a review link (%s)", async lang => {
  await i18n.changeLanguage(lang);
  view("/demo?utm_source=telegram&utm_medium=review&utm_campaign=cover");
  expect(screen.getByText(i18n.t("dashboard.demo.reviewTitle"))).toBeVisible();
  expect(readPendingProject()).toBeNull();
  submit(projectUrl);
  expect(screen.getByLabelText("Current URL")).toHaveTextContent("/auth?mode=register");
});
