import type { TagMatrixItem, HistoryPoint } from "../types/analytics.types";
import { safeCell } from "./monitorComparison";
const day = 86400000;
export const iso = (ts: number) => new Date(ts).toISOString().slice(0, 10);
export function recap(
  tags: TagMatrixItem[],
  history: Record<string, HistoryPoint[]>,
  today: string,
  weekly: boolean,
) {
  const date = Date.parse(today);
  return tags.map((tag) => {
    const usable = (rank: unknown): rank is number =>
      typeof rank === "number" &&
      Number.isInteger(rank) &&
      (rank === -1 || (rank >= 1 && rank <= 100));
    const points = (Array.isArray(history[tag.tag]) ? history[tag.tag] : [])
      .filter(
        (p) =>
          usable(p.rank) &&
          /^\d{4}-\d\d-\d\d$/.test(p.date) &&
          Date.parse(p.date) <= date,
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    const reading = (rank?: number | null, stamp?: string) =>
      usable(rank) && stamp && Number.isFinite(Date.parse(stamp))
        ? { rank, date: iso(Date.parse(stamp)) }
        : undefined;
    const current = weekly
      ? points.find((p) => p.date >= iso(date - 6 * day))
      : reading(tag.currentRank, tag.checkedAt);
    const before = weekly
      ? points.find(
          (p) => p.date < iso(date - 6 * day) && p.date >= iso(date - 13 * day),
        )
      : reading(tag.previousRank, tag.previousCheckedAt);
    const result = !current
      ? "missing"
      : !before
        ? "first"
        : current.rank === before.rank
          ? "same"
          : current.rank === -1
            ? "lost"
            : before.rank === -1
              ? "entered"
              : before.rank > current.rank
                ? "up"
                : "down";
    return { phrase: tag.tag, current, before, result } as const;
  });
}
export function csv(rows: string[][]) {
  return (
    "\ufeff" +
    rows
      .map((row) =>
        row.map((s) => '"' + safeCell(s).replaceAll('"', '""') + '"').join(";"),
      )
      .join("\r\n")
  );
}
export function reminder(now: number, en: boolean) {
  const fmt = (n: number) => iso(n).replaceAll("-", "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BeRanked//Check//EN",
    "BEGIN:VEVENT",
    "UID:check-" + now + "@beranked.domcraft.digital",
    "DTSTAMP:" +
      new Date(now).toISOString().replace(/[-:]/g, "").split(".")[0] +
      "Z",
    "DTSTART;VALUE=DATE:" + fmt(now + 7 * day),
    "DTEND;VALUE=DATE:" + fmt(now + 8 * day),
    "SUMMARY:BeRanked - " + (en ? "Review positions" : "Сверить позиции"),
    "URL:https://beranked.domcraft.digital/",
    "BEGIN:VALARM",
    "TRIGGER:-PT15H",
    "ACTION:DISPLAY",
    "DESCRIPTION:BeRanked",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
