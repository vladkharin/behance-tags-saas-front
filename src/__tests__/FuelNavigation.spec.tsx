import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Link, MemoryRouter, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { MainApp } from "../App";
import { AuthContext, type AuthContextType } from "../context/AuthContextInstance";
import { ThemeContext } from "../context/ThemeContextInstance";
import { ToastProvider } from "../context/ToastContext";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { authService } from "../api/auth.service";
import { analyticsService } from "../services/analyticsService";
import { i18n } from "../test/setup";

vi.mock("../services/analyticsService", () => ({
  analyticsService: {
    getUserProjects: vi.fn(),
    getProjectDetails: vi.fn(),
    getProjectHistory: vi.fn(),
    analyzeProject: vi.fn(),
    createPayment: vi.fn(),
    getBillingAvailability: vi.fn(() => new Promise(() => {})),
  },
}));
vi.mock("../services/acquisition", async (original) => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordVisit: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../services/productEvents", () => ({ recordReportViewed: vi.fn().mockResolvedValue(undefined) }));

const account: AuthContextType = {
  user: "synthetic-owner",
  profile: { id: "synthetic-owner", email: "owner@example.test", plan: "FREE", tagBalance: 1, isEmailVerified: true },
  isAuthenticated: true,
  isLoading: false,
  isAdmin: false,
  login: vi.fn().mockResolvedValue(undefined),
  register: vi.fn().mockResolvedValue({}),
  verifyCode: vi.fn().mockResolvedValue(undefined),
  resendCode: vi.fn().mockResolvedValue({ success: true, message: "" }),
  logout: vi.fn(),
};
const project = {
  id: "synthetic-project", behanceId: "123456", userId: "synthetic-owner",
  title: "Synthetic project", url: "https://www.behance.net/gallery/123456/Example",
  views: 0, appreciations: 0, comments: 0, isScheduled: false,
  lastAnalyzedAt: "2026-12-13T00:00:00.000Z", analysisStatus: "IDLE" as const,
  createdAt: "2026-12-13T00:00:00.000Z", updatedAt: "2026-12-13T00:00:00.000Z",
};
const details = {
  activeProject: project, plan: "FREE" as const, tagBalance: 1, status: "IDLE" as const,
  lastAnalyzedAt: project.lastAnalyzedAt,
  tagsMatrix: [
    { tag: "branding", currentRank: 4, previousRank: 5, onChart: true },
    { tag: "identity", currentRank: 9, previousRank: 10, onChart: false },
  ],
};

// Reproduce a route-level top reset; the Fuel jump must take place afterwards.
function RouteHarness() {
  const { pathname, hash } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return <>
    <output aria-label="Current route">{pathname}{hash}</output>
    <Link to="/help">Leave plans</Link>
    <MainApp />
  </>;
}
function renderRoute(path = "/") {
  return render(<MemoryRouter initialEntries={[path]}>
    <ThemeContext.Provider value={{ theme: "light", toggleTheme: vi.fn() }}>
      <AuthContext.Provider value={account}>
        <ToastProvider><RouteHarness /><ConfirmModal /></ToastProvider>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  </MemoryRouter>);
}

describe("Fuel purchase navigation", () => {
  const scrollIntoView = vi.fn();
  const previousScrollIntoView = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
  let frames: Map<number, FrameRequestCallback>;
  let frameId: number;
  const flushFrames = () => act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(0));
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("ru");
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem("onboarding_complete", "true");
    localStorage.setItem("token", "synthetic-token");
    localStorage.setItem("userId", account.user!);
    frames = new Map(); frameId = 0;
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => {
      const id = ++frameId; frames.set(id, callback); return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(id => { frames.delete(id); });
    vi.mocked(analyticsService.getUserProjects).mockResolvedValue([project]);
    vi.mocked(analyticsService.getProjectDetails).mockResolvedValue(details);
    vi.mocked(analyticsService.getProjectHistory).mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    if (previousScrollIntoView) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", previousScrollIntoView);
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
    localStorage.clear(); sessionStorage.clear();
  });

  it("takes the dashboard balance button to Fuel after the destination mounts and route-top effects finish", async () => {
    renderRoute();
    await waitFor(() => expect(screen.getByRole("button", { name: /ПРОВЕРКИ: 1/ })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /ПРОВЕРКИ: 1/ }));
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/plans#fuel");
    expect(scrollIntoView).not.toHaveBeenCalled();
    flushFrames();
    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById("fuel")]);
    expect(scrollIntoView.mock.invocationCallOrder[0]).toBeGreaterThan(vi.mocked(window.scrollTo).mock.invocationCallOrder.at(-1)!);
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("takes the insufficient-checks confirmation to Fuel without starting a scan or payment", async () => {
    renderRoute();
    await waitFor(() => expect(screen.getByRole("button", { name: "ОБНОВИТЬ ПОЗИЦИИ" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "ОБНОВИТЬ ПОЗИЦИИ" }));
    fireEvent.click(screen.getByRole("button", { name: "Пополнить баланс" }));
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/plans#fuel");
    flushFrames();
    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById("fuel")]);
    expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("keeps the project-slot upgrade on the plan comparison", async () => {
    renderRoute();
    await waitFor(() => expect(screen.getByRole("button", { name: /ПРОВЕРКИ: 1/ })).toBeInTheDocument());
    fireEvent.click(screen.getAllByRole("button", { name: /НОВЫЙ ПРОЕКТ/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Перейти к тарифам" }));
    expect(screen.getByLabelText("Current route")).toHaveTextContent(/^\/plans$/);
    flushFrames();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it("keeps the history-chart upgrade on the plan comparison", async () => {
    renderRoute();
    await waitFor(() => expect(screen.getByRole("button", { name: "Узнать больше" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Узнать больше" }));
    expect(screen.getByLabelText("Current route")).toHaveTextContent(/^\/plans$/);
    flushFrames();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("keeps the explicit Fuel selection through language changes and shows the one-time checkout details", async () => {
    vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce({ usdFuel: ["FUEL_USD_2000", "FUEL_USD_4000"] });
    vi.spyOn(authService, "getProfile").mockResolvedValueOnce(account.profile!);
    const { container } = renderRoute("/plans#fuel");
    const prices = () => container.textContent?.match(/\d+ ₽|\$\d+\.\d{2}/g);
    const rub = ["0 ₽", "390 ₽", "890 ₽", "149 ₽", "390 ₽"];
    const usd = ["0 ₽", "390 ₽", "890 ₽", "$5.96", "$7.98"];
    expect(prices()).toEqual(rub);
    const toggle = screen.getByRole("button", { name: "USD" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "RU" }));
    expect(await screen.findByText(/separate packs and prices/)).toBeInTheDocument();
    expect(prices()).toEqual(rub);
    fireEvent.click(toggle);
    expect(prices()).toEqual(usd);
    expect(screen.getAllByRole("button", { name: "Plan available in RUB only" })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(await screen.findByText(/разные наборы проверок и цены/)).toBeInTheDocument();
    expect(prices()).toEqual(usd);
    fireEvent.click(screen.getByText("Купить $7.98"));
    expect(await screen.findByText(/4000 проверок тегов.*owner@example.test.*Разовый платёж.*\$7.98.*USD.*Lava\.top/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "К оплате в USD" })).toBeEnabled();
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(/не платите повторно.*dom\.craft\.digital@gmail\.com/);
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
    fireEvent.click(screen.getByRole("button", { name: "RUB" }));
    expect(prices()).toEqual(rub);
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus on payment choices and restores the original USD trigger on Escape", async () => {
    vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce({ usdFuel: ["FUEL_USD_2000"] });
    vi.spyOn(authService, "getProfile").mockResolvedValueOnce(account.profile!);
    renderRoute("/plans#fuel");
    const toggle = screen.getByRole("button", { name: "USD" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    const buy = screen.getByRole("button", { name: "Купить $5.96" });
    fireEvent.click(buy);
    const dialog = await screen.findByRole("dialog", { name: "Проверьте заказ" });
    const cancel = screen.getByRole("button", { name: "Отмена" });
    const pay = screen.getByRole("button", { name: "К оплате в USD" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(cancel).toHaveFocus();
    for (const shiftKey of [false, true]) {
      fireEvent.keyDown(cancel, { key: "Tab", shiftKey });
      expect(pay).toHaveFocus();
      fireEvent.keyDown(pay, { key: "Tab", shiftKey });
      expect(cancel).toHaveFocus();
    }
    fireEvent.keyDown(cancel, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(buy).toHaveFocus());
    expect(buy).toBeEnabled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("shows English duplicate-payment advice for USD only and restores focus on cancellation", async () => {
    await i18n.changeLanguage("en");
    vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce({ usdFuel: ["FUEL_USD_2000"] });
    vi.spyOn(authService, "getProfile").mockResolvedValue(account.profile!);
    renderRoute("/plans#fuel");
    const rub = screen.getByRole("button", { name: "Buy 149 ₽" });
    fireEvent.click(rub);
    expect(await screen.findByRole("dialog")).not.toHaveTextContent("dom.craft.digital@gmail.com");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(rub).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: "USD" }));
    const usd = screen.getByRole("button", { name: "Buy $5.96" });
    fireEvent.click(usd);
    expect(await screen.findByRole("dialog")).toHaveAccessibleDescription(/don’t pay again.*dom\.craft\.digital@gmail\.com/);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(usd).toHaveFocus());
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("returns a guest to the selected Workshop currency after sign-in without placing an order", async () => {
    const offer = { usdFuel: [], workshop: { days:30 as const, rub:249 as const, usd:5 as const } };
    vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce(offer).mockResolvedValueOnce(offer);
    const tree = (authenticated: boolean) => <MemoryRouter initialEntries={["/plans#workshop"]}>
      <ThemeContext.Provider value={{theme:"dark", toggleTheme:vi.fn()}}>
        <AuthContext.Provider value={authenticated ? account : {...account, profile:null, user:null, isAuthenticated:false}}>
          <ToastProvider><RouteHarness /><ConfirmModal /></ToastProvider>
        </AuthContext.Provider>
      </ThemeContext.Provider>
    </MemoryRouter>;
    const view = render(tree(false));
    await screen.findByRole("button", { name: "Войти для покупки · RUB" });
    fireEvent.click(screen.getByRole("button", {name:"Мастерская · USD"}));
    fireEvent.click(screen.getByRole("button", { name:"Войти для покупки · USD" }));
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/auth");
    view.rerender(tree(true));
    await screen.findByRole("button", {name:"Добавить 30 суток · USD"});
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/plans#workshop");
    flushFrames();
    expect(document.getElementById("workshop")).toHaveFocus();
    expect(screen.getByRole("button", {name:"Мастерская · USD"})).toHaveAttribute("aria-pressed","true");
    fireEvent.click(screen.getByRole("button", {name:"RU"}));
    expect(await screen.findByRole("button",{name:"Add 30 days · USD"})).toBeEnabled();
    expect(screen.getByText(/One-time payment via Lava.top/)).toBeInTheDocument();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("positions a direct Fuel URL after hydration effects", () => {
    renderRoute("/plans#fuel");
    flushFrames();
    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById("fuel")]);
  });

  it("repositions Fuel on same-page navigation, including selecting the already active anchor again", () => {
    renderRoute("/plans");
    flushFrames();
    const link = screen.getByRole("link", { name: /пакеты Fuel/ });
    expect(link).toHaveAttribute("href", "/plans#fuel");
    fireEvent.click(link); flushFrames();
    fireEvent.click(link); flushFrames();
    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById("fuel"), document.getElementById("fuel")]);
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("cancels a pending Fuel jump when navigation leaves the plans page", () => {
    renderRoute("/plans#fuel");
    fireEvent.click(screen.getByRole("link", { name: "Leave plans" }));
    flushFrames();
    expect(screen.getByLabelText("Current route")).toHaveTextContent("/help");
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
