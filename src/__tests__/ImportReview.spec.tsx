import { render, screen, fireEvent, act } from "@testing-library/react";
import { expect, vi, it, afterEach } from "vitest";
import { ImportReview } from "../components/dashboard/ImportReview";
import type { ImportQuote } from "../services/analyticsService";
const base = {
  en: false,
  account: "test@example.invalid",
  url: "https://www.behance.net/gallery/123/test",
  onEdit: vi.fn(),
  onRetry: vi.fn(),
  onConfirm: vi.fn(),
};
const quote: ImportQuote = {
  id: "quote",
  state: "ready",
  title: "Test",
  owner: "user",
  url: base.url,
  behanceId: "123",
  scheduled: true,
  phrases: ["design", "brand"],
  cost: 2,
  balance: 2,
  expiresAt: Date.now() + 600000,
};
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});
it("requires explicit consent and prevents a repeated submit", () => {
  render(<ImportReview {...base} quote={quote} />);
  expect(screen.getByText(/Останется после проверки/)).toHaveTextContent("0");
  expect(screen.getByText(/Автопроверка включена/)).toBeVisible();
  fireEvent.click(screen.getByText(/Все фразы/));
  expect(screen.getByText("design")).toBeVisible();
  expect(base.onConfirm).not.toHaveBeenCalled();
  const btn = screen.getByRole("button", { name: /Подтвердить списание · 2/ });
  fireEvent.click(btn);
  fireEvent.click(btn);
  expect(base.onConfirm).toHaveBeenCalledTimes(1);
  expect(base.onConfirm).toHaveBeenCalledWith(quote);
});
it("allows cancellation and distinguishes errors, no tags, and insufficient balance", () => {
  const { rerender } = render(<ImportReview {...base} />);
  fireEvent.click(screen.getByText("Вернуться к редактированию"));
  expect(base.onEdit).toHaveBeenCalledTimes(1);
  rerender(<ImportReview {...base} en error="Load failed" />);
  fireEvent.click(screen.getByText("Recalculate"));
  expect(base.onRetry).toHaveBeenCalledTimes(1);
  rerender(
    <ImportReview {...base} quote={{ ...quote, phrases: [], cost: 0 }} />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Нет активных фраз");
  rerender(<ImportReview {...base} en quote={{ ...quote, balance: 1 }} />);
  expect(screen.getByText(/Short by/)).toHaveTextContent("1");
  expect(screen.queryByText(/Confirm and use/)).toBeNull();
  expect(base.onConfirm).not.toHaveBeenCalled();
});
it("expires an open quote without a charge", () => {
  vi.useFakeTimers();
  render(
    <ImportReview
      {...base}
      quote={{ ...quote, expiresAt: Date.now() + 1000 }}
    />,
  );
  act(() => vi.advanceTimersByTime(1100));
  expect(screen.queryByText(/Подтвердить списание/)).toBeNull();
  expect(screen.getByText(/Расчёт устарел/)).toBeVisible();
});

it("offers support and editing instead of retrying a blocked English import", () => {
  render(<ImportReview {...base} en accountConflict />);
  expect(screen.getByRole("dialog")).toHaveAccessibleName(
    "Refresh the project list",
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "No checks were deducted.",
  );
  expect(screen.getByRole("link", { name: "contact support" })).toHaveAttribute(
    "href",
    "mailto:dom.craft.digital@gmail.com",
  );
  expect(screen.queryByText(/Recalculate|Confirm and use/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Change link" }));
  expect(base.onEdit).toHaveBeenCalledOnce();
});

it("identifies the private label, automatic scans and reuse before payment", () => {
  const p = { ...quote, isCompetitor: true, scheduled: false };
  const { rerender } = render(<ImportReview {...base} quote={p} />);
  expect(screen.getByText("Конкурент")).toBeVisible();
  expect(screen.getByText("Автопроверка выключена.")).toBeVisible();
  rerender(
    <ImportReview
      {...base}
      en
      quote={{ ...p, existing: true, scheduled: true }}
    />,
  );
  expect(screen.getByText(/Competitor.*Already tracked/)).toBeVisible();
  expect(screen.getByText(/Automatic checks are on/)).toBeVisible();
  expect(base.onConfirm).not.toHaveBeenCalled();
});
it("recalculates during a first import with insufficient funds and authorizes one phrase once", () => {
  const first = {
    ...quote,
    canSelect: true,
    isCompetitor: true,
    scheduled: false,
    balance: 1,
  };
  render(<ImportReview {...base} quote={first} />);
  expect(screen.getByText(/Не хватает проверок/)).toBeVisible();
  fireEvent.click(screen.getByText("Снять все"));
  expect(screen.getByText(/Выберите хотя бы/)).toBeVisible();
  expect(screen.queryByText(/Подтвердить списание/)).toBeNull();
  fireEvent.click(screen.getByText("Выбрать все"));
  expect(screen.getByText(/К списанию/)).toHaveTextContent("2");
  fireEvent.click(screen.getByRole("checkbox", { name: "design" }));
  expect(screen.getByText(/Останется после проверки/)).toHaveTextContent("0");
  const button = screen.getByRole("button", {
    name: "Подтвердить списание · 1",
  });
  expect(base.onConfirm).not.toHaveBeenCalled();
  fireEvent.click(button);
  fireEvent.click(button);
  expect(base.onConfirm).toHaveBeenCalledExactlyOnceWith(first, ["brand"]);
});
it("retains a subset by name on renewal without silently adding new phrases", () => {
  render(
    <ImportReview
      {...base}
      en
      initialSelection={["brand", "missing"]}
      quote={{ ...quote, canSelect: true, expiresAt: Date.now() - 1 }}
    />,
  );
  expect(screen.getByRole("checkbox", { name: "brand" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "design" })).not.toBeChecked();
  expect(screen.queryByText(/Confirm and use/)).toBeNull();
  fireEvent.click(screen.getByText("Recalculate"));
  expect(base.onRetry).toHaveBeenCalledWith(["brand"]);
});
it.each([true, false])(
  "charges just the chosen list and asks for repeats (opt in %s)",
  (auto) => {
    const first = { ...quote, existing: false, canSelect: true };
    render(<ImportReview {...base} quote={first} requested={["brand"]} />);
    fireEvent.click(screen.getByText("Только мои фразы"));
    const schedule = screen.getByRole("checkbox", {
      name: /Включить автопроверки/,
    });
    expect(schedule).not.toBeChecked();
    if (auto) fireEvent.click(schedule);
    expect(base.onConfirm).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Подтвердить списание · 1" }),
    );
    if (auto)
      expect(base.onConfirm).toHaveBeenCalledExactlyOnceWith(first, ["brand"]);
    else
      expect(base.onConfirm).toHaveBeenCalledExactlyOnceWith(
        first,
        ["brand"],
        true,
      );
  },
);
