import type { ComponentProps } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TagsMatrix } from "../components/dashboard/TagsMatrix";
import { ThemeContext } from "../context/ThemeContextInstance";
import { ToastProvider } from "../context/ToastContext";
import { i18n } from "../test/setup";
import type { TagMatrixItem } from "../types/analytics.types";

const scanDate = "2026-12-12T08:30:00.000Z";
const title = "Что делать, если позиция не найдена";
const tags: TagMatrixItem[] = [
  { tag: "found", currentRank: 5, previousRank: 7, onChart: true },
  { tag: "absent-one", currentRank: -1, onChart: false },
  { tag: "absent-two", currentRank: -1, onChart: false },
  { tag: "unmeasured", currentRank: null, onChart: false },
  { tag: "zero", currentRank: 0, onChart: false },
];

function makeProps(overrides: Partial<ComponentProps<typeof TagsMatrix>> = {}): ComponentProps<typeof TagsMatrix> {
  return {
    tags,
    visibleTags: [],
    tagColors: {},
    activeFilter: "all",
    hasCustomTags: false,
    isDemoMode: false,
    isBusy: false,
    analysisStatus: "IDLE",
    lastAnalyzedAt: scanDate,
    analysisError: null,
    onToggleTag: vi.fn(),
    onToggleAllTags: vi.fn(),
    onAddCustomTags: vi.fn(async () => undefined),
    onFocusTag: vi.fn(),
    ...overrides,
  };
}

function view(props: ComponentProps<typeof TagsMatrix>) {
  return (
    <ToastProvider>
      <ThemeContext.Provider value={{ theme: "dark", toggleTheme: vi.fn() }}>
        <TagsMatrix {...props} />
      </ThemeContext.Provider>
    </ToastProvider>
  );
}

beforeEach(async () => {
  await i18n.changeLanguage("ru");
});

afterEach(cleanup);

describe("Help after a recorded search absence", () => {
  it("scopes one help block to exactly the absent phrases in mixed results", () => {
    const props = makeProps();
    render(view(props));
    const region = screen.getByRole("region", { name: title });
    expect(screen.getAllByRole("region", { name: title })).toHaveLength(1);
    expect(within(region).getByText("В текущем списке фраз без найденной позиции: 2.")).toBeInTheDocument();
    expect(within(region).getByText(/не точное место 101/)).toBeInTheDocument();
    expect(within(region).getByText(/Последний успешный скан проекта/)).toBeInTheDocument();
    const time = region.querySelector("time")!;
    expect(time).toHaveAttribute("datetime", scanDate);
    expect(time.textContent).toMatch(/GMT|UTC/);
    expect(within(region).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(region).queryByRole("button")).not.toBeInTheDocument();
    expect(props.onAddCustomTags).not.toHaveBeenCalled();
    expect(props.onToggleTag).not.toHaveBeenCalled();
    expect(props.onToggleAllTags).not.toHaveBeenCalled();
  });

  it("works when every active result is absent, independently of chart visibility", () => {
    render(view(makeProps({ tags: tags.filter(tag => tag.currentRank === -1), visibleTags: [] })));
    const region = screen.getByRole("region", { name: title });
    expect(within(region).getByText(/позиции: 2\./)).toBeInTheDocument();
    expect(within(region).getByRole("link", { name: "Диагностика видимости" })).toHaveAttribute("href", "/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat#visibility");
    expect(within(region).getByRole("link", { name: "Пустой журнал проверок — CSV" })).toHaveAttribute("href", "/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal");
  });

  it.each([
    ["all found", [{ tag: "found", currentRank: 8, onChart: true }]],
    ["unmeasured", [{ tag: "unknown", currentRank: null, onChart: false }]],
    ["zero", [{ tag: "zero", currentRank: 0, onChart: false }]],
    ["missing rank", [{ tag: "missing", onChart: false }]],
    ["no active phrases", []],
  ])("does not infer absence from %s", (_description, values) => {
    render(view(makeProps({ tags: values as TagMatrixItem[] })));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
  });

  it.each(["FAILED", "PENDING", "PROCESSING", undefined] as const)(
    "hides older absence results while status is %s",
    (analysisStatus) => {
      render(view(makeProps({ analysisStatus })));
      expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    },
  );

  it.each([null, undefined, "", "not-a-date"])(
    "requires an actual project completion time (%s)",
    (lastAnalyzedAt) => {
      render(view(makeProps({ lastAnalyzedAt })));
      expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    },
  );

  it("hides results when an error is present even with an IDLE status and an older scan date", () => {
    render(view(makeProps({ analysisError: "Provider failed after the previous successful scan" })));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
  });

  it("keeps the successful scan date through a failure and an IDLE recovery", () => {
    const oldSuccessDate = "2026-11-30T12:15:00.000Z";
    const props = makeProps({ lastAnalyzedAt: oldSuccessDate });
    const { rerender } = render(view(props));
    expect(screen.getByRole("region", { name: title }).querySelector("time")).toHaveAttribute("datetime", oldSuccessDate);

    rerender(view({ ...props, analysisStatus: "FAILED", analysisError: "The later attempt failed" }));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    rerender(view({ ...props, analysisStatus: "IDLE", analysisError: "The later attempt failed" }));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();

    // Returning to IDLE does not invent a fresh success time. Import metadata
    // can restore IDLE while preserving the previous successful measurement.
    rerender(view({ ...props, analysisStatus: "IDLE", analysisError: null }));
    expect(screen.getByRole("region", { name: title }).querySelector("time")).toHaveAttribute("datetime", oldSuccessDate);

    const newSuccessDate = "2026-12-12T09:45:00.000Z";
    rerender(view({ ...props, lastAnalyzedAt: newSuccessDate }));
    expect(screen.getByRole("region", { name: title }).querySelector("time")).toHaveAttribute("datetime", newSuccessDate);
  });

  it.each([{ isBusy: true }, { isResultLoading: true }])(
    "does not present a settled result during loading (%j)",
    (state) => {
      render(view(makeProps(state)));
      expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    },
  );

  it("updates its scope with controlled rank filters", () => {
    const props = makeProps();
    const { rerender } = render(view(props));
    expect(screen.getByRole("region", { name: title })).toBeInTheDocument();
    rerender(view({ ...props, activeFilter: "top10" }));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    rerender(view({ ...props, activeFilter: "lost" }));
    expect(within(screen.getByRole("region", { name: title })).getByText(/позиции: 2\./)).toBeInTheDocument();
    rerender(view({ ...props, tags: tags.filter(tag => tag.currentRank !== -1) }));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
  });

  it("follows the displayed search and rising filters instead of hidden results", () => {
    render(view(makeProps()));
    const search = screen.getByPlaceholderText("Поиск по тегам...");
    fireEvent.change(search, { target: { value: "absent-one" } });
    expect(within(screen.getByRole("region", { name: title })).getByText(/позиции: 1\./)).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "found" } });
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Растущие/ }));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
  });

  it("labels the fixed demo without presenting its refreshed opening date as a scan", () => {
    render(view(makeProps({ isDemoMode: true, lastAnalyzedAt: new Date().toISOString() })));
    const region = screen.getByRole("region", { name: title });
    expect(within(region).getByText(/Учебный пример: это фиксированные данные демо/)).toBeInTheDocument();
    expect(region.querySelector("time")).toBeNull();
    expect(within(region).queryByText(/Последний успешный скан проекта/)).not.toBeInTheDocument();
  });

  it("does not show help for a failed or loading demonstration", () => {
    const props = makeProps({ isDemoMode: true, analysisStatus: "FAILED" });
    const { rerender } = render(view(props));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    rerender(view({ ...props, analysisStatus: "IDLE", isBusy: true }));
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
  });

  it("provides English wording and the same working guide targets", async () => {
    render(view(makeProps()));
    await act(async () => { await i18n.changeLanguage("en"); });
    const region = screen.getByRole("region", { name: "What to do when a position is not found" });
    expect(within(region).getByText("Phrases without a found position in the current list: 2.")).toBeInTheDocument();
    expect(within(region).getByText(/Last successful project scan/)).toBeInTheDocument();
    expect(within(region).getByRole("link", { name: "Search visibility checklist" })).toHaveAttribute("href", "/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat#visibility");
    expect(within(region).getByRole("link", { name: "Blank rank-check journal — CSV" })).toHaveAttribute("href", "/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal");
  });
});
