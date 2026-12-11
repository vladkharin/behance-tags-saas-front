import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WelcomeModal } from "../components/WelcomeModal";
import { ThemeProvider } from "../context/ThemeContext";
import { i18n } from "../test/setup";

afterEach(() => vi.unstubAllGlobals());

describe("Welcome modal with unavailable browser storage", () => {
  it.each(["continue", "tutorial"])("does not trap the user when %s cannot save onboarding completion", action => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => { throw new DOMException("Unavailable", "SecurityError"); },
    });
    const onClose = vi.fn();
    const onOpenTutorial = vi.fn();
    render(<ThemeProvider><WelcomeModal onClose={onClose} onOpenTutorial={onOpenTutorial} /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button", { name: i18n.t(action === "continue" ? "onboarding.button" : "onboarding.videoGuide") }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onOpenTutorial).toHaveBeenCalledTimes(action === "tutorial" ? 1 : 0);
  });
});
