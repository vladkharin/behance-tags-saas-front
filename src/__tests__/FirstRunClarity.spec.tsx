import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "../components/AuthForm";
import { WelcomeModal } from "../components/WelcomeModal";
import { ThemeProvider } from "../context/ThemeContext";
import { i18n } from "../test/setup";

const resendCode = vi.fn();
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({
    register: async () => ({ requiresVerification: true }),
    resendCode,
    isLoading: false,
  }),
}));
vi.mock("../context/ToastContext", () => ({ useToast: () => ({ showToast: vi.fn() }) }));

afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  await i18n.changeLanguage("ru");
});

describe("First run", () => {
  it.each([
    ["ru", "Вставьте ссылку", "Проверьте её", "Выбирать их не нужно"],
    ["en", "Paste your Behance", "Check it", "You don’t need to select them"],
  ])("uses the current project link state and launch button in %s", async (language, paste, check, auto) => {
    await i18n.changeLanguage(language);
    const launch = i18n.t("modals.addProject.submitBtn").replace(/^🚀\s*/, "");
    const { rerender } = render(<WelcomeModal onClose={vi.fn()} />, { wrapper: ThemeProvider });
    expect(screen.getByText(paste, { exact: false })).toHaveTextContent(launch);
    expect(screen.queryByText(check, { exact: false })).not.toBeInTheDocument();

    rerender(<WelcomeModal onClose={vi.fn()} hasPendingProject />);
    expect(screen.getByText(check, { exact: false })).toHaveTextContent(launch);
    expect(screen.queryByText(paste, { exact: false })).not.toBeInTheDocument();
    expect(screen.getByText(auto, { exact: false })).toHaveTextContent("Free");
  });

  it("counts down from 01:00 and only enables resend after 60 seconds", async () => {
    vi.useFakeTimers();
    render(
      <AuthForm initialMode="register" onNavigatePrivacy={vi.fn()} onNavigateTerms={vi.fn()} />,
      { wrapper: ThemeProvider },
    );
    fireEvent.change(screen.getByPlaceholderText("example@domain.com"), { target: { value: "test@example.test" } });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), { target: { value: "Test123" } });
    fireEvent.click(screen.getByRole("checkbox"));
    const button = (key: string) => screen.getByRole("button", { name: i18n.t(key) });
    await act(async () => { fireEvent.click(button("auth.registerBtn")); });
    expect(screen.getByText("01:00")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByText("00:59")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(58000); });
    expect(screen.getByText("00:01")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: i18n.t("auth.resendBtn") })).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1000); });
    await act(async () => { fireEvent.click(button("auth.resendBtn")); });
    expect(resendCode).toHaveBeenCalledOnce();
    expect(screen.getByText("01:00")).toBeInTheDocument();
  });
});
