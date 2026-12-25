import { it, vi, expect, afterEach } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import api from "../api/axios";
import { VisitsPanel } from "../components/admin/VisitsPanel";
import { summarize, csv, validReport } from "../services/publicReport";
vi.mock("../api/axios", () => ({ default: { get: vi.fn() } }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ i18n: { language: "ru" } }),
}));
const today = "2026-01-01";
const data = {
  today,
  rows: [
    { day: today, path: "/help", metric: "entry", source: "google", count: 2 },
    { day: today, path: "/help", metric: "reload", source: "-", count: 1 },
    { day: today, path: "/", metric: "navigate", source: "-", count: 6 },
    {
      day: today,
      path: "/",
      metric: "cta/landing_demo",
      source: "-",
      count: 8,
    },
    {
      day: "2025-12-31",
      path: "/",
      metric: "entry",
      source: "yandex",
      count: 4,
    },
    {
      day: "2025-12-25",
      path: "/",
      metric: "entry",
      source: "direct",
      count: 9,
    },
  ],
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("sorts popular pages and exports the selected rows without including clicks in views", () => {
  expect(validReport(data)).toBe(true);
  expect(
    validReport({ ...data, rows: [{ ...data.rows[0], source: "=cmd" }] }),
  ).toBe(false);
  const report = summarize(data, "week", "");
  expect(report).toMatchObject({
    views: 13,
    entries: 6,
    reloads: 1,
    popular: [
      ["/", 10],
      ["/help", 3],
    ],
    sources: [
      ["yandex", 4],
      ["google", 2],
    ],
    actions: [["cta/landing_demo", 8]],
  });
  expect(summarize(data, "month", "").views).toBe(22);
  expect(
    csv(summarize(data, "yesterday", "").rows)
      .split("\r\n")
      .slice(1),
  ).toEqual(["2025-12-31;/;yandex;entry;4"]);
});
it("recovers from failure, filters by path and day and distinguishes no observations", async () => {
  vi.mocked(api.get)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ data });
  render(<VisitsPanel />);
  expect(await screen.findByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByText("Повторить"));
  expect(await screen.findByText("Яндекс")).toBeTruthy();
  expect(api.get).toHaveBeenCalledWith("/admin/public-counts");
  fireEvent.change(screen.getByLabelText("Страница"), {
    target: { value: "/help" },
  });
  expect(screen.queryByText("Яндекс")).toBeNull();
  expect(screen.getByText("Google")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Период"), {
    target: { value: "yesterday" },
  });
  expect(screen.getByRole("status").textContent).toContain("Нет данных");
  expect(screen.getByText("Скачать CSV")).toBeDisabled();
});
