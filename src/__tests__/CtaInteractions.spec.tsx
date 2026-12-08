import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CtaInteractions } from "../components/admin/CtaInteractions";

describe("CTA reporting boundaries", () => {
  it("distinguishes an older API from an empty measured window", () => {
    const { rerender } = render(<CtaInteractions />);
    expect(screen.getByText(/Измерение кнопок пока недоступно/)).toBeInTheDocument();
    expect(screen.queryByText(/Нажатия за этот период ещё не записаны/)).not.toBeInTheDocument();
    rerender(<CtaInteractions report={{ model: "unique-browser-cta", trackingSince: null, rows: [] }} />);
    expect(screen.getByText(/Нажатия за этот период ещё не записаны/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows post-click activation counts without a fabricated aggregate conversion", () => {
    render(<CtaInteractions report={{
      model: "unique-browser-cta",
      trackingSince: "2026-12-08T17:00:00Z",
      rows: [{ cta: "guide_register", path: "/guides/example", visitors: 12, registered: 4, firstScan: 2 }],
    }} />);
    const row = screen.getByRole("row", { name: /Гайд → регистрация/ });
    expect(within(row).getByText("12")).toBeInTheDocument();
    expect(within(row).getByText("4")).toBeInTheDocument();
    expect(within(row).getByText("2")).toBeInTheDocument();
    expect(screen.getByText(/строки нельзя складывать/)).toBeInTheDocument();
    expect(screen.getByText(/а не A\/B-тест/)).toBeInTheDocument();
  });
});
