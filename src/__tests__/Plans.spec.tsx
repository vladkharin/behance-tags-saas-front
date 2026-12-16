import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { Plans } from "../pages/Plans";
import { authService } from "../api/auth.service";
import { analyticsService } from "../services/analyticsService";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts: Record<string, string | number> = {}) => key === "plans.checkout.message" ? `${opts.email}: ${opts.product}, ${opts.price}` : (opts?.price !== undefined ? `${opts.price}` : key),
    i18n: { language: "ru", changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "dark", toggleTheme: vi.fn() }),
}));

const mockShowToast = vi.fn();
const mockConfirm = vi.fn();
const mockCloseConfirm = vi.fn();
vi.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: mockShowToast, confirm: mockConfirm, closeConfirm: mockCloseConfirm }),
}));

const mockUseAuth = vi.fn();
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("../services/analyticsService", () => ({
  analyticsService: {
    createPayment: vi.fn(),
  },
}));

vi.mock("../api/auth.service", () => ({ authService: { getProfile: vi.fn() } }));

describe("Plans Page Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    vi.mocked(authService.getProfile).mockResolvedValue({ id: "confirmed-owner", email: "owner@example.com", isEmailVerified: true });
  });

  const renderPlans = () =>
    render(
      <MemoryRouter>
        <Plans onBack={vi.fn()} onNavigateLegal={vi.fn()} />
      </MemoryRouter>
    );

  it("renders all 3 plans with exact ruble prices", () => {
    renderPlans();
    expect(screen.getByText("0 ₽")).toBeDefined();
    expect(screen.getAllByText("390 ₽").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("890 ₽")).toBeDefined();
  });

  it("renders fuel packs with 149 ₽ and 390 ₽ options", () => {
    renderPlans();
    expect(screen.getByText("149 ₽")).toBeDefined();
    expect(screen.getAllByText("390 ₽").length).toBeGreaterThanOrEqual(2);
  });

  it("blocks both paid plans in USD and only changes currency on explicit selection", () => {
    renderPlans();
    fireEvent.click(screen.getByText("USD"));
    expect(screen.getByText("USD")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("$0")).toBeInTheDocument();
    expect(screen.getByText("plans.buttons.openAccount")).toBeEnabled();
    expect(screen.queryByText("$8.99")).toBeNull();
    expect(screen.queryByText("common.monthShort")).toBeNull();
    expect(screen.getAllByText("plans.checkout.rubOnly")).toHaveLength(2);
    for (const name of ["plans.buttons.selectDaily", "plans.buttons.getPro"]) {
      const button = screen.getByText(name);
      expect(button).toBeDisabled();
      expect(button).toHaveAccessibleDescription("plans.checkout.usdNotice");
      fireEvent.click(button);
    }
    expect(authService.getProfile).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("plans.checkout.showRub"));
    expect(screen.getByText("RUB")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("plans.checkout.usdNotice")).toBeNull();
    expect(screen.getByText("plans.buttons.selectDaily")).toBeEnabled();
    expect(screen.getByText("plans.buttons.getPro")).toBeEnabled();
    expect(screen.getByText("890 ₽")).toBeInTheDocument();
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it.each([["500", "$1.49"], ["2000", "$3.99"]])("retains USD for Fuel %s through confirmation", async (target, price) => {
    vi.mocked(analyticsService.createPayment).mockResolvedValueOnce({ url: "#fuel-test" });
    renderPlans();
    fireEvent.click(screen.getByText("USD"));
    const buy = screen.getByText(price);
    expect(buy.closest("#fuel")).toBeInTheDocument();
    fireEvent.click(buy);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    expect(mockConfirm.mock.calls[0][0].message).toContain(price);
    expect(screen.getByText("plans.checkout.showRub")).toBeDisabled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    expect(analyticsService.createPayment).toHaveBeenCalledExactlyOnceWith({
      expectedUserId: "confirmed-owner", target, type: "FUEL", currency: "USD",
    });
  });

  it("shows the actual account and creates no order before confirmation", async () => {
    vi.mocked(analyticsService.createPayment).mockResolvedValueOnce({ url: "#payment-test" });
    renderPlans();
    fireEvent.click(screen.getByText("plans.buttons.getPro"));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].message).toContain("owner@example.com");
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    await waitFor(() => expect(analyticsService.createPayment).toHaveBeenCalledWith({
      expectedUserId: "confirmed-owner", target: "PRO_STREAM", type: "PLAN", currency: "RUB",
    }));
  });

  it("checks the account again on manual retry and never replays an uncertain checkout", async () => {
    vi.mocked(authService.getProfile).mockRejectedValueOnce({ code: "ERR_NETWORK" });
    vi.mocked(analyticsService.createPayment).mockRejectedValueOnce({ code: "ECONNABORTED" });
    renderPlans();
    const pro = screen.getByText("plans.buttons.getPro");
    fireEvent.click(pro);
    await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith(expect.stringContaining("Проверьте соединение"), "error"));
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    fireEvent.click(pro);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    const submit = mockConfirm.mock.calls[0][0].onConfirm;
    await act(async () => { await Promise.all([submit(), submit()]); });
    expect(analyticsService.createPayment).toHaveBeenCalledOnce();
    expect(mockShowToast).toHaveBeenLastCalledWith(expect.stringContaining("Заказ мог быть создан"), "error", undefined, expect.any(Number));
    expect(pro).toBeEnabled();
  });

  it("ignores an old confirmation after leaving the pricing page", async () => {
    const { unmount } = renderPlans();
    fireEvent.click(screen.getByText("plans.buttons.getPro"));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    unmount();
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("does not submit a confirmed checkout after the session changed in another tab", async () => {
    renderPlans();
    fireEvent.click(screen.getByText("plans.buttons.getPro"));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    localStorage.setItem("token", "new-session");
    try {
      await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
      expect(analyticsService.createPayment).not.toHaveBeenCalled();
      expect(mockShowToast).toHaveBeenCalledWith("plans.checkout.accountChanged", "error");
    } finally {
      localStorage.removeItem("token");
    }
  });

  it("closes the old dialog on A to B to A and leaves the new checkout usable", async () => {
    const view = (user: string) => {
      mockUseAuth.mockReturnValue({ isAuthenticated: true, user });
      return <MemoryRouter><Plans onBack={vi.fn()} onNavigateLegal={vi.fn()} /></MemoryRouter>;
    };
    const { rerender } = render(view("confirmed-owner"));
    const pro = screen.getByText("plans.buttons.getPro");
    fireEvent.click(pro);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    const oldConfirm = mockConfirm.mock.calls[0][0].onConfirm;
    rerender(view("other-owner"));
    expect(mockCloseConfirm).toHaveBeenCalledOnce();
    rerender(view("confirmed-owner"));
    expect(pro).toBeEnabled();
    fireEvent.click(pro);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(2));
    await act(async () => oldConfirm());
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    expect(pro).toBeDisabled();
    act(() => mockConfirm.mock.calls[1][0].onCancel());
    expect(pro).toBeEnabled();
  });

  it("cancelling confirmation never creates a payment", async () => {
    renderPlans();
    fireEvent.click(screen.getByText("plans.buttons.getPro"));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    act(() => mockConfirm.mock.calls[0][0].onCancel());
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    expect((screen.getByText("plans.buttons.getPro") as HTMLButtonElement).disabled).toBe(false);
  });

  it("shows an account-switch error rather than redirecting to another account's invoice", async () => {
    vi.mocked(analyticsService.createPayment).mockRejectedValueOnce({ response: { status: 409 } });
    renderPlans();
    fireEvent.click(screen.getByText("plans.buttons.getPro"));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith("plans.checkout.accountChanged", "error"));
  });

  it("does not offer payment if the current account cannot be checked", async () => {
    vi.mocked(authService.getProfile).mockRejectedValueOnce(new Error("Offline"));
    renderPlans();
    fireEvent.click(screen.getByText("plans.buttons.getPro"));
    await waitFor(() => expect(mockShowToast).toHaveBeenCalled());
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated users to auth modal if not logged in", () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    renderPlans();

    const selectProBtn = screen.getByText("plans.buttons.getPro");
    fireEvent.click(selectProBtn);

    expect(mockShowToast).toHaveBeenCalledWith(
      expect.stringContaining("Для выбора тарифа"),
      "info"
    );
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });
});

it('lets a new visitor start with the free plan without creating a payment', async () => {
  vi.clearAllMocks();
  mockUseAuth.mockReturnValue({isAuthenticated:false});
  const {Routes, Route} = await import('react-router-dom');
  render(<MemoryRouter initialEntries={['/plans']}><Routes>
    <Route path='/plans' element={<Plans onBack={vi.fn()} onNavigateLegal={vi.fn()} />} />
    <Route path='/auth' element={<span>Registration page</span>} />
  </Routes></MemoryRouter>);
  fireEvent.click(screen.getByText('plans.buttons.freeAccess'));
  expect(screen.getByText('Registration page')).toBeInTheDocument();
  expect(analyticsService.createPayment).not.toHaveBeenCalled();
});
