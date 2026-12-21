import type { TagMatrixItem } from "../types/analytics.types";
export type RankFilter =
  | "all"
  | "top10"
  | "potential"
  | "lower"
  | "lost"
  | "unmeasured";
export function rankGroup(rank: number | null): Exclude<RankFilter, "all"> {
  if (rank === -1) return "lost";
  if (rank === null || !Number.isInteger(rank) || rank < 1 || rank > 100)
    return "unmeasured";
  return rank <= 10 ? "top10" : rank <= 30 ? "potential" : "lower";
}
export function rankCounts(tags: TagMatrixItem[]) {
  const count = {
    top10: 0,
    potential: 0,
    lower: 0,
    lost: 0,
    unmeasured: 0,
    total: tags.length,
  };
  for (const tag of tags) count[rankGroup(tag.currentRank)]++;
  return count;
}
