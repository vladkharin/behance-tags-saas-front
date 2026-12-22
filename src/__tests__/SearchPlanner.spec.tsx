import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { SearchPlanner } from "../components/SearchPlanner";
import { StoredPhrases } from "../components/dashboard/StoredPhrases";
import { prepare, readList, storeList } from "../utils/searchList";
import { recap, csv, reminder } from "../utils/searchRecap";
import { classifyAcquisition } from "../services/sourceAttribution";
import { recordCtaClick } from "../services/acquisition";
vi.mock("../services/acquisition", () => ({
  recordCtaClick: vi.fn(async () => {}),
}));
afterEach(() => {
  sessionStorage.clear();
  vi.clearAllMocks();
  vi.useRealTimers();
});
it("counts a sample separately and never sends pasted phrases", () => {
  const plans = vi.fn();
  render(<SearchPlanner en={false} plans={plans} start={vi.fn()} />);
  fireEvent.click(screen.getByText("Пример из 30 фраз"));
  expect(screen.getByText(/30 × 3 = 90/)).toBeVisible();
  fireEvent.click(screen.getByText("Сохранить в этой вкладке"));
  expect(recordCtaClick).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Очистить поле"));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Private\t#private\n secret words" },
  });
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "10" } });
  expect(screen.getByText(/2 × 10 = 20/)).toBeVisible();
  fireEvent.click(screen.getByText("Сохранить в этой вкладке"));
  expect(readList()?.phrases).toEqual(["private", "secret words"]);
  fireEvent.click(screen.getByText("Сравнить тарифы"));
  expect(plans).toHaveBeenCalledOnce();
  expect(vi.mocked(recordCtaClick).mock.calls).toEqual([
    ["/", "landing_list_saved"],
    ["/", "landing_list_plans"],
  ]);
});
it.each([
  " ",
  "###",
  "www.example.com",
  "https://behance.net",
  "=1",
  "x".repeat(121),
  Array.from({ length: 501 }, (_, i) => "a" + i).join(","),
])("rejects malformed or oversized input %#", (input) =>
  expect(prepare(input).valid).toBe(false),
);
it("binds only on explicit application to a valid link in the current paid account", () => {
  vi.useFakeTimers();
  storeList({ phrases: ["web app"], projects: 2, expires: Date.now() + 10000 });
  const apply = vi.fn(),
    recipient = {
      owner: "a",
      account: "test@example.invalid",
      paid: true,
      en: true,
      plans: vi.fn(),
      current: () => true,
    };
  const url = "https://www.behance.net/gallery/123/test";
  const view = (url: string, paid = true) => (
    <StoredPhrases
      disabled={false}
      apply={apply}
      recipient={{ ...recipient, paid }}
      url={url}
    />
  );
  const { rerender } = render(view(""));
  expect(screen.getByText("Add phrases to draft")).toBeDisabled();
  rerender(view(url, false));
  expect(screen.queryByText("Add phrases to draft")).toBeNull();
  rerender(view(url));
  expect(screen.getByText(/test@example.invalid/)).toHaveTextContent(url);
  expect(apply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Add phrases to draft"));
  expect(apply).toHaveBeenCalledWith(["web app"]);
  expect(readList("b")).toBeUndefined();
  expect(readList()).toBeUndefined();
  expect(readList("a")?.phrases).toEqual(["web app"]);
  expect(storeList(undefined, "b")).toBe(false);
  vi.advanceTimersByTime(11000);
  expect(readList("a")).toBeUndefined();
});
it("keeps unavailable, outside, unchanged and crossings distinct", () => {
  const tags = ["a", "b", "c", "d", "e"].map((tag) => ({
    tag,
    onChart: false,
    currentRank: null,
  }));
  const point = (rank: number, date = "2026-12-22") => ({ rank, date });
  const prior = (r: number) => point(r, "2026-12-15");
  expect(
    recap(
      tags,
      {
        a: [point(-1), prior(1)],
        b: [prior(-1), point(5)],
        c: [prior(3), point(0)],
        d: [point(3), point(6, "2026-12-08")],
        e: [point(-1), prior(-1)],
      },
      "2026-12-22",
      true,
    ).map((r) => r.result),
  ).toEqual(["lost", "entered", "missing", "first", "same"]);
  expect(csv([["=formula", 'with"quotes']])).toContain(
    '"\'=formula";"with""quotes"',
  );
  expect(reminder(Date.parse("2026-12-28T11:00:00Z"), true)).toContain(
    "DTSTART;VALUE=DATE:20270104",
  );
});
it.each([
  ["telegram", "community", "telegram"],
  ["course", "partner", "course"],
  ["dsgners", "article", "article"],
  ["beranked", "share", "share"],
])("attributes only the intended home campaign %s", (source, medium, slug) => {
  const query =
    "?utm_source=" +
    source +
    "&utm_medium=" +
    medium +
    "&utm_campaign=beranked-compare#compare";
  expect(
    classifyAcquisition("https://beranked.domcraft.digital/" + query, ""),
  ).toBe("compare-" + slug);
  expect(
    classifyAcquisition("https://beranked.domcraft.digital/demo" + query, ""),
  ).not.toBe("compare-" + slug);
});
