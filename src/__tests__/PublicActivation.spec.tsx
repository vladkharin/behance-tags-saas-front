import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { MainApp } from "../App";
import { AuthContext } from "../context/AuthContextInstance";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider, useToast } from "../context/ToastContext";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { analyticsService } from "../services/analyticsService";
import { recordCtaClick } from "../services/acquisition";
import { recordReportViewed } from "../services/productEvents";
import { i18n } from "../test/setup";

vi.mock("../services/acquisition", async (importOriginal) => ({
  ...await importOriginal<typeof import("../services/acquisition")>(),
  recordCtaClick: vi.fn(),
  recordVisit: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../services/productEvents", () => ({ recordReportViewed: vi.fn() }));
vi.mock("../services/analyticsService", () => ({
  analyticsService: {
    getUserProjects: vi.fn().mockResolvedValue([]),
    importCase: vi.fn(),
    analyzeProject: vi.fn(),
    getProjectDetails: vi.fn(),
    getProjectHistory: vi.fn(),
  },
}));

const guidePath = "/guides/kak-pravilno-podbirat-tegi-na-behance";
const guest = {
  user: null,
  profile: null,
  isLoading: false,
  isAuthenticated: false,
  isAdmin: false,
  login: vi.fn(),
  register: vi.fn(),
  verifyCode: vi.fn(),
  resendCode: vi.fn(),
  logout: vi.fn(),
};

function Outcome() {
  const { pathname, search } = useLocation();
  const { toasts } = useToast();
  return <>
    <output aria-label="Current route">{pathname}{search}</output>
    <output aria-label="Feedback">{JSON.stringify(toasts.map(({ message, type }) => ({ message, type })))}</output>
  </>;
}

function view(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <AuthContext.Provider value={guest}>
          <ToastProvider>
            <MainApp />
            <ConfirmModal />
            <Outcome />
          </ToastProvider>
        </AuthContext.Provider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  localStorage.clear();
  vi.clearAllMocks();
  vi.mocked(recordCtaClick).mockResolvedValue(undefined);
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  await i18n.changeLanguage("ru");
});
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await i18n.changeLanguage("ru");
});

describe("Public calls to action", () => {
  it.each([
    /^Начать бесплатно$/,
    /Начать бесплатно прямо сейчас/,
  ])("opens registration from landing CTA %s even when measurement fails", async (name) => {
    vi.mocked(recordCtaClick).mockRejectedValueOnce(new Error("analytics blocked"));
    view("/");
    fireEvent.click(screen.getByRole("button", { name }));
    expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/auth?mode=register");
    expect(recordCtaClick).toHaveBeenCalledWith("/", "landing_register");
  });

  it.each([0, 1])("opens the interactive demo from landing placement %s without waiting for analytics", async (index) => {
    vi.mocked(recordCtaClick).mockImplementationOnce(() => new Promise(() => undefined));
    view("/");
    fireEvent.click(screen.getAllByRole("button", { name: /Открыть демо/ })[index]);
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/demo");
    await screen.findByText(/В демо показаны заранее заданные примеры/);
    expect(recordCtaClick).toHaveBeenCalledWith("/", "landing_demo");
    expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
  });

  it("keeps the explicit login action separate from registration measurement", () => {
    view(guidePath);
    fireEvent.click(screen.getByRole("button", { name: "Войти" }));
    expect(screen.getByLabelText("Current route")).toHaveTextContent(/^\/auth$/);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(recordCtaClick).not.toHaveBeenCalled();
  });

  it.each(["ru", "en"])("opens registration directly from a %s guide and explains report statuses", async (language) => {
    await i18n.changeLanguage(language);
    view(guidePath);
    fireEvent.click(screen.getByText(i18n.t("common.rankMethod.title")));
    for (const key of ["position", "outside", "unmeasured", "failed"]) {
      expect(screen.getByText(i18n.t(`common.rankMethod.${key}`))).toBeInTheDocument();
    }
    expect(screen.getByText(i18n.t("dashboard.demo.sampleNotice"))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: i18n.t("guides.checkCaseBtn") }));
    expect(screen.getByRole("button", { name: i18n.t("auth.registerBtn") })).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
    expect(recordCtaClick).toHaveBeenCalledWith(guidePath, "guide_register");
  });

  it("opens the guide's sample report with a demo event", async () => {
    view(guidePath);
    fireEvent.click(screen.getByRole("button", { name: /Открыть интерактивное демо/ }));
    await screen.findByText(/В демо показаны заранее заданные примеры/);
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/demo");
    expect(recordCtaClick).toHaveBeenCalledWith(guidePath, "guide_demo");
  });

  it.each([
    ["/auth?mode=register", "guide_register"],
    ["/demo", "guide_demo"],
  ])("measures inline guide CTA %s and navigates inside the app", async (target, cta) => {
    const { container } = view(guidePath);
    const body = container.querySelector(".guide-content")!;
    body.insertAdjacentHTML("beforeend", `<a href="${target}"><span>Inline test CTA</span></a>`);
    await act(async () => { fireEvent.click(screen.getByText("Inline test CTA")); });
    expect(recordCtaClick).toHaveBeenCalledWith(guidePath, cta);
    expect(screen.getByLabelText("Current route")).toHaveTextContent(target);
  });

  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }])("preserves modified inline-link navigation: %o", (modifiers) => {
    const { container } = view(guidePath);
    container.querySelector(".guide-content")!.insertAdjacentHTML("beforeend", '<a href="/demo">Open inline demo</a>');
    const allowNativeNavigation = fireEvent.click(screen.getByText("Open inline demo"), modifiers);
    expect(allowNativeNavigation).toBe(true);
    expect(screen.getByLabelText("Current route")).toHaveTextContent(guidePath);
    expect(recordCtaClick).toHaveBeenCalledWith(guidePath, "guide_demo");
  });
});

describe("Honest interactive demo", () => {
  it.each([0, 1, 2])("opens registration from demo banner/sidebar %s", async (index) => {
    vi.mocked(recordCtaClick).mockRejectedValueOnce(new Error("blocked"));
    view("/demo");
    await screen.findByText(/В демо показаны заранее заданные примеры/);
    fireEvent.click(screen.getAllByRole("button", { name: /Начать бесплатно/ })[index]);
    expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toBeInTheDocument();
    expect(recordCtaClick).toHaveBeenCalledWith("/demo", "demo_register");
  });

  it("offers registration when a guest tries to add a real project from the demo", async () => {
    view("/demo");
    await screen.findByText(/В демо показаны заранее заданные примеры/);
    fireEvent.click(screen.getAllByRole("button", { name: /НОВЫЙ ПРОЕКТ/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Создать аккаунт бесплатно/ }));
    expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toBeInTheDocument();
    expect(recordCtaClick).toHaveBeenCalledWith("/demo", "demo_register");
  });

  it("does not claim custom or suggested tags were added and never sends a real scan", async () => {
    view("/demo");
    await screen.findByText(/В демо показаны заранее заданные примеры/);
    fireEvent.click(screen.getByRole("button", { name: /Добавить тег/ }));
    fireEvent.change(screen.getByPlaceholderText(/Вставьте теги из Excel/), { target: { value: "new demo phrase" } });
    fireEvent.click(screen.getByRole("button", { name: /^Проверить$/ }));
    const notice = i18n.t("dashboard.demo.tagActionNotice");
    await waitFor(() => expect(screen.getByLabelText("Feedback")).toHaveTextContent(JSON.stringify({ message: notice, type: "info" })));
    expect(screen.queryByRole("rowheader", { name: /new demo phrase/ })).toBeNull();
    fireEvent.click(screen.getByText("Подобрать поисковые фразы"));
    fireEvent.change(screen.getByLabelText(/^Услуги/), {target:{value:"wearable design"}});
    fireEvent.click(screen.getByLabelText("wearable design"));
    fireEvent.click(screen.getByText(/В редактор/));
    expect(screen.getByLabelText("Свои поисковые фразы")).toHaveValue("new demo phrase\nwearable design");
    fireEvent.click(screen.getByRole("button", { name: /^Проверить$/ }));
    expect(screen.queryByRole("rowheader", { name: /wearable design/ })).toBeNull();
    const feedback = JSON.parse(screen.getByLabelText("Feedback").textContent!);
    expect(feedback.filter((item: { message: string }) => item.message === notice)).toHaveLength(2);
    expect(feedback.every((item: { type: string }) => item.type === "info")).toBe(true);
    expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
    expect(analyticsService.importCase).not.toHaveBeenCalled();
    expect(recordReportViewed).not.toHaveBeenCalled();
  });
});
