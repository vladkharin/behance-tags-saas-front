import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CtaInteractions } from "../components/admin/CtaInteractions";

describe("CTA reporting boundaries", () => {
  it("identifies the generator registration button separately from the catalogue", () => {
    render(<CtaInteractions report={{
      model: "unique-browser-cta", trackingSince: "2026-12-14T00:00:00Z",
      rows: [
        { cta: "generator_register", path: "/behance-tag-generator", visitors: 3, registered: 1, firstScan: 0 },
        { cta: "guide_tags_generator", path: "/guides/kak-pravilno-podbirat-tegi-na-behance", visitors: 5, registered: 1, firstScan: 0 },
      ],
    }} />);
    const row = screen.getByRole("row", { name: /Подбор тегов → регистрация/ });
    expect(within(row).getByText("/behance-tag-generator")).toBeInTheDocument();
    const shortcut = screen.getByRole("row", { name: /Гайд о тегах → подборщик тегов/ });
    expect(within(shortcut).getByText("/guides/kak-pravilno-podbirat-tegi-na-behance")).toBeInTheDocument();
  });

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
    expect(within(row).getAllByText("—")).toHaveLength(6);
    expect(screen.getByText(/строки нельзя складывать/)).toBeInTheDocument();
    expect(screen.getByText(/а не A\/B-тест/)).toBeInTheDocument();
  });

  it("shows the distinct guide submissions and post-scan payment/return stages without treating them as page visits", () => {
    render(<CtaInteractions report={{
      model: "unique-browser-cta", trackingSince: "2026-12-12T10:00:00Z",
      rows: [{ cta: "guide_tags_project_submit", path: "/guides/kak-pravilno-podbirat-tegi-na-behance", visitors: 15, registered: 12, verified: 11, projectAdded: 10, firstScan: 9, reportViewed: 8, returnedToReport: 7, paid: 6, paidAfterFirstScan: 5 }],
    }} />);
    const row = screen.getByRole("row", { name: /Гайд о тегах → ссылка на проект/ });
    expect(within(row).getAllByRole("cell").map(cell => cell.textContent)).toEqual(["15", "12", "11", "10", "9", "8", "7", "6", "5"]);
    expect(screen.getByRole("columnheader", { name: "Оплатили после первого скана" })).toBeInTheDocument();
    expect(screen.getByText(/только отправка допустимой ссылки/)).toBeInTheDocument();
    expect(screen.getByText(/поздний день по UTC/)).toBeInTheDocument();
  });
});
