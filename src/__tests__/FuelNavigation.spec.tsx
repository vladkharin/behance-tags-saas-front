import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Link, MemoryRouter, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { MainApp } from "../App";
import { AuthContext, type AuthContextType } from "../context/AuthContextInstance";
import { ThemeContext } from "../context/ThemeContextInstance";
import { ToastProvider } from "../context/ToastContext";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { analyticsService } from "../services/analyticsService";
import { i18n } from "../test/setup";

vi.mock("../services/analyticsService", () => ({
  analyticsService: {
    getUserProjects: vi.fn(),
    getProjectDetails: vi.fn(),
    getProjectHistory: vi.fn(),
    analyzeProject: vi.fn(),
    createPayment: vi.fn(),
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
