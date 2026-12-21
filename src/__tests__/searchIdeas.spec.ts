import { describe, expect, it } from "vitest";
import { rankCounts } from "../utils/rankGroup";
import { searchIdeas } from "../utils/searchIdeas";
import type { TagMatrixItem } from "../types/analytics.types";
const list = (s: string, n: number) =>
  Array.from({ length: n }, (_, i) => s + i);
describe("reviewing search ideas", () => {
  it("builds up to 200 explained combinations using 10 monitored roots", () => {
    const roots = list("service", 10);
    const { ideas } = searchIdeas(
      "",
      roots.join(","),
      list("niche", 20).join("\n"),
      roots,
    );
    expect(ideas).toHaveLength(200);
    expect(ideas[0]).toEqual({
      phrase: "niche0 service0",
      kind: "combined",
      source: "service0 + niche0",
    });
    expect(new Set(ideas.map((i) => i.phrase)).size).toBe(200);
  });
  it("omits tracked terms, repeated words, mixed languages and long phrases", () => {
    const { ideas, skipped } = searchIdeas(
      "",
      "Логотип, #логотип",
      "кафе, отеля, логотип, hotel," + "а".repeat(118),
      ["#ЛОГОТИП КАФЕ"],
    );
    expect(ideas.map((i) => i.phrase)).toEqual(["логотип", "логотип отеля"]);
    expect(skipped).toBe(3);
  });
  it("rejects malformed or oversized inputs and recovers after editing", () => {
    for (const bad of [
      "=formula",
      "https://example.com",
      "123",
      "а".repeat(121),
    ])
      expect(searchIdeas("", bad, "", []).problem).toBe("format");
    expect(searchIdeas("", list("a", 11).join(","), "", []).problem).toBe(
      "count",
    );
    expect(searchIdeas("", "a", list("b", 21).join(","), []).problem).toBe(
      "count",
    );
    expect(
      searchIdeas("Coffee logo design", "", "", []).ideas.some(
        (i) => i.kind === "candidate" && i.source,
      ),
    ).toBe(true);
    expect(searchIdeas("", "", "", []).ideas).toHaveLength(0);
  });
  it("separates all rank boundaries, unmeasured and outside the search depth", () => {
    const tags = [1, 10, 11, 30, 31, 100, -1, null].map((currentRank) => ({
      currentRank,
    })) as TagMatrixItem[];
    expect(rankCounts(tags)).toEqual({
      top10: 2,
      potential: 2,
      lower: 2,
      lost: 1,
      unmeasured: 1,
      total: 8,
    });
  });
});
