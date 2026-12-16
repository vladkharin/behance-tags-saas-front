import type { HistoryPoint, TagMatrixItem } from "../types/analytics.types";
import { parseTagsInput } from "./tagParser";

// Same normalization as the scanner. Chart visibility never changes the scan set.
function key(tag: string) {
  return tag.trim().replace(/^#+\s*/, "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function additionalTags(active: readonly TagMatrixItem[], input: string) {
  const existing = new Set(active.map(item => key(item.tag)));
  return [...new Set(parseTagsInput(input).map(key))].filter(name => name && !existing.has(name));
}

// The history endpoint returns one UTC day per tag, not a local timestamp.
// If concurrent responses disagree, don't attach the date of a different rank.
export function measurementDay(item: TagMatrixItem, history?: HistoryPoint[]) {
  const point = Array.isArray(history) ? history.at(-1) : undefined;
  if (!point || item.currentRank !== point.rank || !(point.rank > 0 || point.rank === -1)) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(point.date)) return;
  const day = new Date(point.date);
  if (Number.isFinite(day.getTime()) && day.toISOString().startsWith(point.date)) return point.date;
}
