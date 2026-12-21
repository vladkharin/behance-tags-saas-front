import type { ProjectDetailsResponse } from "../types/analytics.types";
import { parseTagsInput } from "./tagParser";

export type Reading = {
  rank?: number;
  time?: number;
  monitored: boolean;
  native: boolean;
  comparable: boolean;
  ahead: boolean;
  apart: boolean;
};
export function timestamp(value?: string | null) {
  const ms = value && Date.parse(value);
  return typeof ms === "number" && Number.isFinite(ms) ? ms : undefined;
}
export function draftable(phrase: string) {
  const parts = parseTagsInput(phrase);
  return (
    parts.length === 1 &&
    parts[0] === phrase &&
    [...phrase].length <= 120 &&
    !/^[=+@]/.test(phrase)
  );
}
const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export function comparePositions(reports: ProjectDetailsResponse[]) {
  const phrases = new Set<string>();
  const columns = reports.map(({ tagsMatrix, activeProject, status }) => {
    const tags = new Map(tagsMatrix.map((t) => [normalize(t.tag), t]));
    const native = new Set(
      timestamp(activeProject.publicTagsAt) !== undefined
        ? activeProject.publicTags?.map(normalize)
        : [],
    );
    for (const key of [...tags.keys(), ...native]) if (key) phrases.add(key);
    return { tags, native, status };
  });
  return [...phrases].map((phrase) => {
    const cells: Reading[] = [];
    for (const { tags, native, status } of columns) {
      const t = tags.get(phrase);
      const n = t?.currentRank;
      const rank =
        typeof n === "number" &&
        Number.isInteger(n) &&
        (n === -1 || (n > 0 && n <= 100))
          ? n
          : undefined;
      const time = rank === undefined ? undefined : timestamp(t?.checkedAt);
      const own = cells[0];
      const both = !!own && own.time !== undefined && time !== undefined;
      const apart = both && Math.abs(own.time! - time!) > 86400000;
      const comparable =
        both && !apart && columns[0].status === "IDLE" && status === "IDLE";
      cells.push({
        rank,
        time,
        monitored: !!t,
        native: native.has(phrase),
        comparable,
        apart,
        ahead:
          comparable && rank !== -1 && (own.rank === -1 || rank! < own.rank!),
      });
    }
    return {
      phrase,
      cells,
      ahead: cells.some((c) => c.ahead),
      common: cells.slice(1).some((c) => c.monitored) && cells[0].monitored,
      missing:
        !cells[0].monitored &&
        cells.slice(1).some((c) => c.monitored || c.native),
    };
  });
}
export function safeCell(text: string) {
  const value = text.replace(/[\t\n\r]/g, " ");
  return /^[\s\uFEFF]*[=+@-]/.test(value) ? "'" + value : value;
}
