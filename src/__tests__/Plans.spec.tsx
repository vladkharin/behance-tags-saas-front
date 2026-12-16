import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { Plans } from "../pages/Plans";
import { authService } from "../api/auth.service";
import { analyticsService } from "../services/analyticsService";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts: Record<string, string | number> = {}) => {
      if (key === "plans.checkout.message") return `${opts.email}: ${opts.product}, ${opts.price} ${opts.currency} ${opts.provider}`;
      if (key === "plans.fuel.product") return `Fuel ${opts.amount}`;
      return opts?.price !== undefined ? String(opts.price) : key;
    },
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
    getBillingAvailability: vi.fn(() => new Promise(() => {})),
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

  it("keeps USD disabled while availability is pending and preserves Free", () => {
    renderPlans();
    expect(screen.getByText("plans.checkout.currencyNotice")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "USD" })).toBeDisabled();
    expect(screen.queryByText(/[$€]/)).toBeNull();
    expect(screen.getByText("plans.buttons.openAccount")).toBeEnabled();
    expect(authService.getProfile).not.toHaveBeenCalled();
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  it.each([
    ["PLAN", "DAILY_FRESH", "390 ₽", "plans.buttons.selectDaily"],
    ["PLAN", "PRO_STREAM", "890 ₽", "plans.buttons.getPro"],
    ["FUEL", "500", "149 ₽", "149 ₽"],
    ["FUEL", "2000", "390 ₽", "390 ₽"],
  ])("quotes the ruble price and owner before charging %s %s", async (type, target, price, button) => {
    vi.mocked(analyticsService.createPayment).mockResolvedValueOnce({ url: "#payment-test" });
    renderPlans();
    const buy = screen.getByRole("button", { name: button });
    expect(buy).toHaveAccessibleDescription(type === "PLAN" ? "plans.checkout.currencyNotice" : "plans.fuel.loading");
    fireEvent.click(buy);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    expect(mockConfirm.mock.calls[0][0].message).toContain(price + " RUB Robokassa");
    expect(mockConfirm.mock.calls[0][0].message).toContain("owner@example.com");
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    expect(analyticsService.createPayment).toHaveBeenCalledExactlyOnceWith({
      expectedUserId: "confirmed-owner", target, type, currency: "RUB",
    });
  });

  it.each([
    ["FUEL_USD_2000", "2000", "$5.96", "$7.98"],
    ["FUEL_USD_4000", "4000", "$7.98", "$5.96"],
  ] as const)("only sells the available pack %s, after an explicit switch and confirmation", async (target, amount, price, absent) => {
    vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce({ usdFuel: [target] }).mockResolvedValueOnce({ usdFuel: [target] });
    vi.mocked(analyticsService.createPayment).mockResolvedValueOnce({ url: "#payment-test" });
    renderPlans();
    const usd = screen.getByRole("button", { name: "USD" });
    await waitFor(() => expect(usd).toBeEnabled());
    expect(screen.queryByText(price)).toBeNull();
    fireEvent.click(usd);
    expect(screen.getByText("plans.buttons.openAccount")).toBeEnabled();
    expect(screen.queryByText(absent)).toBeNull();
    expect(screen.queryByText("149 ₽")).toBeNull();
    for (const blocked of screen.getAllByText("plans.checkout.rubOnly")) {
      expect(blocked).toBeDisabled();
      fireEvent.click(blocked);
    }
    expect(authService.getProfile).not.toHaveBeenCalled();
    const buy = screen.getByRole("button", { name: price });
    expect(buy.closest("#fuel")).toBeInTheDocument();
    fireEvent.click(buy);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    expect(screen.getByText("RUB")).toBeDisabled();
    expect(mockConfirm.mock.calls[0][0].message).toBe(`owner@example.com: Fuel ${amount}, ${price} USD Lava.top`);
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    expect(analyticsService.getBillingAvailability).toHaveBeenCalledTimes(2);
    expect(analyticsService.createPayment).toHaveBeenCalledExactlyOnceWith({
      expectedUserId: "confirmed-owner", target, type: "FUEL", currency: "USD",
    });
  });

  it.each(["withdrawn", "offline"])("does not substitute RUB if USD becomes %s before confirmation", async reason => {
    vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce({ usdFuel: ["FUEL_USD_4000"] });
    if (reason === "offline") vi.mocked(analyticsService.getBillingAvailability).mockRejectedValueOnce(new Error("offline"));
    else vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce({ usdFuel: [] });
    renderPlans();
    const usd = screen.getByRole("button", { name: "USD" });
    await waitFor(() => expect(usd).toBeEnabled());
    fireEvent.click(usd);
    fireEvent.click(screen.getByText("$7.98"));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
    expect(usd).toHaveAttribute("aria-pressed", "true");
    expect(usd).toBeDisabled();
    expect(screen.queryByText("$7.98")).toBeNull();
    expect(mockShowToast).toHaveBeenCalledWith("plans.checkout.unavailable", "error");
    fireEvent.click(screen.getByText("RUB"));
    expect(screen.getByText("149 ₽")).toBeEnabled();
    expect(screen.getByText("plans.buttons.getPro")).toBeEnabled();
  });

  it("keeps paid RUB orders available after an unavailable public API and can retry the read", async () => {
    vi.mocked(analyticsService.getBillingAvailability).mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce({ usdFuel: ["FUEL_USD_2000"] });
    renderPlans();
    const retry = await screen.findByText("plans.fuel.retry");
    expect(screen.getByText("USD")).toBeDisabled();
    expect(screen.getByText("149 ₽")).toBeEnabled();
    expect(screen.getByText("plans.buttons.selectDaily")).toBeEnabled();
    fireEvent.click(retry);
    await waitFor(() => expect(screen.getByText("USD")).toBeEnabled());
    expect(screen.getByText("RUB")).toHaveAttribute("aria-pressed", "true");
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
  });

  const workshop = { usdFuel: [], workshop: { days: 30, rub: 249, usd: 5 } } as const;
  it.each([["RUB", "249 ₽", "Robokassa"], ["USD", "$5", "Lava.top"]] as const)(
    "rechecks the Workshop offer and confirms a single %s payment to the verified owner", async (currency, price, provider) => {
      const offer = { ...workshop, usdFuel: [] };
      vi.mocked(analyticsService.getBillingAvailability).mockResolvedValueOnce(offer).mockResolvedValueOnce(offer);
      vi.mocked(analyticsService.createPayment).mockResolvedValueOnce({url:"#safe"});
      renderPlans();
      const usd = screen.getByRole("button", {name:"Мастерская · USD"});
      await waitFor(() => expect(usd).toBeEnabled());
      if (currency === "USD") fireEvent.click(usd);
      fireEvent.click(screen.getByRole("button", {name:"Добавить 30 суток · " + currency}));
      await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
      const prompt = mockConfirm.mock.calls[0][0];
      expect(prompt.message).toContain(price + " " + currency + " " + provider);
      expect(prompt.message).toContain("owner@example.com");
      expect(prompt.message).toContain("100 текстовых версий");
      expect(analyticsService.createPayment).not.toHaveBeenCalled();
      await act(async () => { await prompt.onConfirm(); await prompt.onConfirm(); });
      expect(analyticsService.getBillingAvailability).toHaveBeenCalledTimes(2);
      expect(analyticsService.createPayment).toHaveBeenCalledExactlyOnceWith({
        type:"WORKSHOP", target:"WORKSHOP_30D", currency, expectedUserId:"confirmed-owner",
      });
    });

  it("never substitutes another currency when Workshop access is withdrawn", async () => {
    vi.mocked(analyticsService.getBillingAvailability)
      .mockResolvedValueOnce({ ...workshop, usdFuel: [] })
      .mockResolvedValueOnce({ usdFuel: [], workshop: {days:30, rub:null, usd:5} });
    renderPlans();
    fireEvent.click(await screen.findByRole("button", {name:"Добавить 30 суток · RUB"}));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledOnce());
    await act(async () => mockConfirm.mock.calls[0][0].onConfirm());
    expect(screen.getByRole("button", {name:"Мастерская · RUB"})).toBeDisabled();
    expect(screen.queryByRole("button", {name:/Добавить 30 суток/})).toBeNull();
    expect(analyticsService.createPayment).not.toHaveBeenCalled();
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
