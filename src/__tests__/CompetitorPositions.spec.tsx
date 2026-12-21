import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import type {
  BehanceProject,
  ProjectDetailsResponse,
} from "../types/analytics.types";
import { analyticsService } from "../services/analyticsService";
import { CompetitorPositions } from "../components/dashboard/CompetitorPositions";
import { SearchIdeas } from "../components/dashboard/SearchIdeas";
import { copyText } from "../utils/clipboard";
import {
  comparePositions,
  draftable,
  safeCell,
} from "../utils/monitorComparison";

vi.mock("../services/analyticsService", () => ({
  analyticsService: { getProjectDetails: vi.fn() },
}));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn(async () => true) }));
const day = "2026-12-19T13:00:00Z";
const project = (id: string, userId = "mine"): BehanceProject => ({
  id,
  behanceId: id,
  userId,
  isCompetitor: id !== "1",
  title: "Case " + id,
  url: "https://www.behance.net/gallery/" + id,
  views: 0,
  comments: 0,
  appreciations: 0,
  lastAnalyzedAt: day,
  isScheduled: false,
  analysisStatus: "IDLE",
  createdAt: day,
  updatedAt: day,
  publicTagsAt: day,
  publicTags: id === "1" ? ["branding"] : ["branding", "logo"],
});
const tag = (tag: string, currentRank: number | null, checkedAt = day) => ({
  tag,
  currentRank,
  onChart: false,
  checkedAt,
});
const report = (id: string): ProjectDetailsResponse => ({
  activeProject: project(id),
  tagsMatrix:
    id === "1"
      ? [tag("branding", -1), tag("ui", 3), tag("old", 48), tag("none", null)]
      : [
          tag("Branding", 5),
          tag("ui", 3),
          tag("old", 3, "2026-12-18T12:59:59Z"),
          tag("none", 5),
          tag("logo", 8),
          tag("missing", null),
        ],
  status: "IDLE",
  plan: "PRO_STREAM",
  tagBalance: 9,
  lastAnalyzedAt: day,
});
afterEach(() => vi.resetAllMocks());

describe("independent comparisons", () => {
  it("distinguishes untracked, no result, failed or mismatched dates, outside and ties", () => {
    const a = report("1"),
      b = report("2");
    const rows = comparePositions([a, b]);
    expect(rows.filter((r) => r.ahead).map((r) => r.phrase)).toEqual([
      "branding",
    ]);
    expect(rows.find((r) => r.phrase === "old")?.cells[1].apart).toBe(true);
    expect(rows.filter((r) => r.missing).map((r) => r.phrase)).toEqual([
      "logo",
      "missing",
    ]);
    expect(rows.find((r) => r.phrase === "none")?.cells[0]).toMatchObject({
      monitored: true,
      rank: undefined,
    });
    expect(
      comparePositions([a, { ...b, status: "FAILED" }]).some((r) => r.ahead),
    ).toBe(false);
    expect(
      comparePositions([
        a,
        { ...b, tagsMatrix: [tag("branding", 1, "bad")] },
      ]).some((r) => r.ahead),
    ).toBe(false);
    expect(safeCell(" =2\t+2\n")).toBe("' =2 +2 ");
    expect(draftable("one, two")).toBe(false);
  });
  it("only requests account projects on demand, exports filtered results, and transfers to a draft", async () => {
    const draft = vi.fn();
    vi.mocked(analyticsService.getProjectDetails).mockImplementation(
      async (id) => report(id),
    );
    render(
      <CompetitorPositions
        en={false}
        capture={() => () => true}
        project={project("1")}
        projects={[project("2"), project("9", "foreign")]}
        busy={false}
        onDraft={draft}
      />,
    );
    fireEvent.click(screen.getByText("Сравнить позиции с конкурентами"));
    expect(screen.queryByText(/Case 9/)).toBeNull();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(analyticsService.getProjectDetails).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Сравнить" }));
    expect(await screen.findByText("Разница больше суток")).toBeVisible();
    expect(screen.getAllByText("Тег Behance")).toHaveLength(3);
    fireEvent.click(screen.getByText("Конкурент выше · 1"));
    expect(screen.getByText("Вне топ-100")).toBeVisible();
    fireEvent.click(screen.getByText(/Скопировать для Excel/));
    expect(await screen.findByText("Скопировано")).toBeVisible();
    expect(vi.mocked(copyText).mock.calls[0][0]).toContain("branding");
    expect(vi.mocked(copyText).mock.calls[0][0]).not.toContain("logo");
    fireEvent.click(screen.getByText("Нет в моём списке · 2"));
    fireEvent.click(
      within(screen.getByText("logo").closest("tr")!).getByRole("button"),
    );
    expect(draft).toHaveBeenCalledWith(["logo"]);
  });
  it("fails closed on a foreign response and caps selection at three competitors", async () => {
    vi.mocked(analyticsService.getProjectDetails).mockImplementation(
      async (id) => ({ ...report(id), activeProject: project(id, "foreign") }),
    );
    render(
      <CompetitorPositions
        en
        capture={() => () => true}
        project={project("1")}
        projects={["2", "3", "4", "5"].map((id) => project(id))}
        busy={false}
      />,
    );
    fireEvent.click(screen.getByText("Compare positions with competitors"));
    const boxes = screen.getAllByRole("checkbox");
    boxes.slice(0, 3).forEach((b) => fireEvent.click(b));
    expect(boxes[3]).toBeDisabled();
    fireEvent.click(screen.getByText("Compare"));
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();
  });
  it("uses explicit project evidence, saves only selected phrases and reports failed saves", async () => {
    const mutate = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const draft = vi.fn();
    render(
      <SearchIdeas
        en
        title="Bakery"
        publicTags={["branding"]}
        savedIdeas={["saved idea"]}
        updateIdeas={mutate}
        active={[]}
        onDirty={vi.fn()}
        onDraft={draft}
        busy={false}
      />,
    );
    fireEvent.click(screen.getByText("Explore search phrases"));
    fireEvent.change(screen.getByLabelText(/^Services/), {
      target: { value: "branding, websites" },
    });
    fireEvent.click(screen.getByLabelText(/Only phrases/));
    expect(screen.queryByLabelText("websites")).toBeNull();
    fireEvent.change(screen.getByLabelText(/What the project/), {
      target: { value: "websites" },
    });
    expect(
      screen.getByLabelText("branding").closest("label"),
    ).toHaveTextContent("All words in the title or public tags");
    expect(
      screen.getByLabelText("websites").closest("label"),
    ).toHaveTextContent("Some words found only in your description");
    fireEvent.click(screen.getByLabelText("websites"));
    fireEvent.click(screen.getByText("Save for later · 1"));
    expect(await screen.findByText(/Could not save/)).toBeVisible();
    expect(mutate).toHaveBeenCalledWith("save", ["websites"]);
    fireEvent.click(screen.getByText("Save for later · 1"));
    expect(await screen.findByText(/Saved list updated/)).toBeVisible();
    expect(draft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("To editor"));
    expect(draft).toHaveBeenCalledWith(["saved idea"]);
  });
});
