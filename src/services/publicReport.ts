import { placement, pickerPath } from "./videoSource";
import { countedPages } from "./countedPages";

export type Row = {
  day: string;
  path: string;
  source: string;
  metric: string;
  count: number;
};
type Series = { today: string; rows: Row[]; videoRows?: Row[] };
export type VisitReport = Series & { archive?: Series };
export type Period = "today" | "yesterday" | "week" | "month";
const pages = new Set<string>(countedPages);
const date = (s: string) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
const code = (s: string) =>
  typeof s === "string" && /^[a-z0-9][a-z0-9_/-]*$/.test(s);

export function validReport(data: VisitReport) {
  return (
    validSeries(data) &&
    (data.archive === undefined ||
      (validSeries(data.archive) && data.archive.today === data.today))
  );
}
function validSeries(data: Series) {
  return (
    data &&
    date(data.today) &&
    (data.videoRows === undefined ||
      (Array.isArray(data.videoRows) &&
        data.videoRows.every(
          (r) =>
            r &&
            r.path === pickerPath &&
            date(r.day) &&
            r.day <= data.today &&
            typeof r.source === "string" &&
            !!placement(r.source) &&
            code(r.metric) &&
            (r.metric === "entry" ||
              /^tag-generator\/[a-z_]+\/(example|description|manual)$/.test(
                r.metric,
              )) &&
            Number.isSafeInteger(r.count) &&
            r.count > 0,
        ))) &&
    Array.isArray(data.rows) &&
    data.rows.every(
      (r) =>
        r &&
        date(r.day) &&
        r.day <= data.today &&
        pages.has(r.path) &&
        code(r.metric) &&
        (r.metric === "entry" ? code(r.source) : r.source === "-") &&
        Number.isSafeInteger(r.count) &&
        r.count > 0,
    )
  );
}
export function csv(rows: Row[]) {
  return (
    "\uFEFFday_utc_plus_5;path;source;metric;count\r\n" +
    rows
      .map((r) => [r.day, r.path, r.source, r.metric, r.count].join(";"))
      .join("\r\n")
  );
}
export function summarize(data: VisitReport, period: Period, path: string) {
  const ago = (n: number) =>
    new Date(Date.parse(data.today) - n * 86400000).toISOString().slice(0, 10);
  const start = ago({ today: 0, yesterday: 1, week: 6, month: 29 }[period]);
  const end = period === "yesterday" ? start : data.today;
  const rows = data.rows.filter(
    (r) => r.day >= start && r.day <= end && (!path || path === r.path),
  );
  const days = new Map<string, number>(),
    popular = new Map<string, number>(),
    sources = new Map<string, number>(),
    actions = new Map<string, number>();
  const add = (m: Map<string, number>, key: string, n: number) =>
    m.set(key, (m.get(key) ?? 0) + n);
  let views = 0,
    entries = 0,
    reloads = 0;
  for (const r of rows) {
    if (r.metric === "entry") {
      entries += r.count;
      add(sources, r.source, r.count);
    } else if (r.metric === "reload") reloads += r.count;
    else if (r.metric !== "navigate") {
      add(actions, r.metric, r.count);
      continue;
    }
    views += r.count;
    add(days, r.day, r.count);
    add(popular, r.path, r.count);
  }
  const top = (m: Map<string, number>) =>
    [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    rows,
    videoRows: data.videoRows?.filter(
      (r) => r.day >= start && r.day <= end && (!path || r.path === path),
    ),
    views,
    entries,
    reloads,
    start,
    end,
    popular: top(popular),
    sources: top(sources),
    actions: top(actions),
    days: [...days].sort((a, b) => b[0].localeCompare(a[0])),
  };
}
