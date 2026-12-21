import { useState } from "react";
import type {
  BehanceProject,
  ProjectDetailsResponse,
} from "../../types/analytics.types";
import { analyticsService } from "../../services/analyticsService";
import {
  comparePositions,
  draftable,
  safeCell,
  timestamp,
  type Reading,
} from "../../utils/monitorComparison";
import { copyText } from "../../utils/clipboard";

type Props = {
  en: boolean;
  project: BehanceProject;
  projects: BehanceProject[];
  busy: boolean;
  onDraft?: (items: string[]) => void;
  capture: () => () => boolean;
};
const btn =
  "min-h-10 rounded-xl border border-zinc-400/40 px-3 py-2 text-xs font-semibold disabled:opacity-50";
export function CompetitorPositions({
  en,
  project,
  projects,
  busy,
  onDraft,
  capture,
}: Props) {
  const [picked, setPicked] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [reports, setReports] = useState<ProjectDetailsResponse[]>([]);
  const others = projects.filter(
    (p) =>
      p.userId === project.userId &&
      p.isCompetitor &&
      p.id !== project.id &&
      p.behanceId !== project.behanceId,
  );
  const list = others.filter((p) => picked.includes(p.id));
  const run = async () => {
    if (!list.length || list.length > 3 || loading || busy) return;
    const valid = capture();
    if (!valid()) return;
    setLoading(true);
    setError(false);
    setReports([]);
    try {
      const data = await Promise.all(
        [project, ...list].map(async (p) => {
          const details = await analyticsService.getProjectDetails(p.id);
          const item = details.activeProject;
          if (
            item.id !== p.id ||
            item.userId !== project.userId ||
            item.behanceId !== p.behanceId ||
            !!item.isCompetitor !== !!p.isCompetitor ||
            !Array.isArray(details.tagsMatrix)
          )
            throw Error("Stale selection");
          return details;
        }),
      );
      if (valid()) setReports(data);
    } catch {
      if (valid()) setError(true);
    } finally {
      setLoading(false);
    }
  };
  return (
    <details className="ym-hide-content min-w-0 rounded-2xl border border-blue-500/25 bg-blue-500/5 p-4 text-sm [overflow-wrap:anywhere]">
      <summary className="cursor-pointer font-bold">
        {en
          ? "Compare positions with competitors"
          : "Сравнить позиции с конкурентами"}
      </summary>
      {others.length === 0 ? (
        <p className="pt-3">
          {en
            ? "Add a public project as a competitor or change the label in its report."
            : "Добавьте публичный кейс с меткой «Конкурент» или измените метку в его отчёте."}
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          <p>
            {en
              ? "Choose up to three competitors in your account. Reading saved positions is free."
              : "Выберите до трёх конкурентов из своего кабинета. Сравнение сохранённых позиций бесплатно."}
          </p>
          <fieldset
            disabled={busy || loading}
            className="flex min-w-0 flex-wrap gap-2"
          >
            <legend className="sr-only">
              {en ? "Competitors" : "Конкуренты"}
            </legend>
            {others.map((p) => (
              <label
                key={p.id}
                className={
                  btn +
                  " flex max-w-full items-center gap-2 bg-white dark:bg-zinc-900"
                }
              >
                <input
                  type="checkbox"
                  checked={picked.includes(p.id)}
                  disabled={list.length >= 3 && !picked.includes(p.id)}
                  onChange={(e) => {
                    setPicked(
                      e.target.checked
                        ? [...picked, p.id]
                        : picked.filter((id) => id !== p.id),
                    );
                    setReports([]);
                    setError(false);
                  }}
                />
                <span>
                  {p.title} · #{p.behanceId}
                </span>
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            className={btn + " bg-blue-700 text-white"}
            disabled={!list.length || busy || loading}
            onClick={run}
          >
            {loading
              ? en
                ? "Loading…"
                : "Загрузка…"
              : reports.length
                ? en
                  ? "Reload saved data"
                  : "Обновить данные из отчётов"
                : en
                  ? "Compare"
                  : "Сравнить"}
          </button>
          {error && (
            <p role="alert">
              {en
                ? "Could not load these reports. Check the project list and try again."
                : "Не удалось загрузить отчёты. Проверьте список проектов и повторите попытку."}
            </p>
          )}
          {reports.length > 1 &&
            reports
              .slice(1)
              .every((r) => list.some((p) => p.id === r.activeProject.id)) && (
              <Results
                en={en}
                reports={reports}
                onDraft={busy ? undefined : onDraft}
              />
            )}
        </div>
      )}
    </details>
  );
}
function Results({
  en,
  reports,
  onDraft,
}: {
  en: boolean;
  reports: ProjectDetailsResponse[];
  onDraft?: Props["onDraft"];
}) {
  const [filter, setFilter] = useState("all");
  const [copied, setCopied] = useState("");
  const [fallback, setFallback] = useState("");
  const [limit, setLimit] = useState(30);
  const rows = comparePositions(reports);
  const groups = {
    all: rows,
    common: rows.filter((r) => r.common),
    ahead: rows.filter((r) => r.ahead),
    missing: rows.filter((r) => r.missing),
  };
  const labels = {
    all: en ? "All" : "Все",
    common: en ? "Shared" : "Общие",
    ahead: en ? "Competitor ahead" : "Конкурент выше",
    missing: en ? "Not in my list" : "Нет в моём списке",
  };
  const visible = groups[filter as keyof typeof groups];
  const date = (n?: number) =>
    n === undefined
      ? "—"
      : new Date(n).toLocaleString(en ? "en-GB" : "ru-RU", {
          dateStyle: "short",
          timeStyle: "short",
        });
  const label = (c: Reading) =>
    !c.monitored
      ? en
        ? "Not tracked"
        : "Не отслеживается"
      : c.rank === undefined
        ? en
          ? "No measurement"
          : "Нет замера"
        : c.rank === -1
          ? en
            ? "Outside top 100"
            : "Вне топ-100"
          : "#" + c.rank;
  const titles = reports.map(
    ({ activeProject: p }) => p.title + " · #" + p.behanceId,
  );
  const apart = en ? "Over 24 h apart" : "Разница больше суток";
  const native = en ? "Behance tag" : "Тег Behance";
  const exportRows = async () => {
    const sheet = [
      [en ? "Phrase" : "Фраза", ...titles],
      ...visible.map((row) => [
        row.phrase,
        ...row.cells.map((c, i) =>
          [
            label(c),
            c.time === undefined ? "" : date(c.time),
            c.native
              ? native +
                " " +
                date(timestamp(reports[i].activeProject.publicTagsAt))
              : "",
            c.apart ? apart : "",
            reports[i].status === "IDLE" ? "" : reports[i].status,
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      ]),
    ]
      .map((row) => row.map(safeCell).join("\t"))
      .join("\n");
    const ok = await copyText(sheet);
    setCopied(
      ok
        ? en
          ? "Copied"
          : "Скопировано"
        : en
          ? "Copy manually"
          : "Скопируйте вручную",
    );
    setFallback(ok ? "" : sheet);
  };
  return (
    <section className="space-y-3">
      <p className="text-xs leading-relaxed">
        {en
          ? "Latest saved results. A competitor is ahead only when both scans succeeded within 24 hours of each other. A public tag alone does not explain a ranking."
          : "Последние сохранённые результаты. Считаем конкурента выше, только если оба замера успешны и сделаны с разницей до суток. Наличие тега само по себе не объясняет позицию."}
      </p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(groups) as Array<keyof typeof groups>).map((k) => (
          <button
            type="button"
            key={k}
            className={btn + (filter === k ? " bg-blue-700 text-white" : "")}
            aria-pressed={filter === k}
            onClick={() => {
              setFilter(k);
              setLimit(30);
              setCopied("");
              setFallback("");
            }}
          >
            {labels[k]} · {groups[k].length}
          </button>
        ))}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label={en ? "Position table" : "Таблица позиций"}
        className="max-h-[28rem] overflow-auto rounded-xl border border-zinc-400/30"
      >
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-zinc-100 dark:bg-zinc-800">
            <tr>
              <th scope="col" className="min-w-28 p-3">
                {en ? "Phrase" : "Фраза"}
              </th>
              {reports.map(({ activeProject: p, status }, i) => (
                <th
                  key={p.id}
                  scope="col"
                  className="min-w-40 max-w-64 p-3 align-top"
                >
                  {titles[i]}
                  <span className="block font-normal">
                    {en ? "Public tags" : "Публичные теги"} ·{" "}
                    {date(timestamp(p.publicTagsAt))}
                  </span>
                  {status !== "IDLE" && (
                    <span className="block">
                      {status === "FAILED"
                        ? en
                          ? "Last scan failed"
                          : "Последняя проверка не удалась"
                        : en
                          ? "Checking…"
                          : "Идёт проверка"}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.slice(0, limit).map((r) => (
              <tr key={r.phrase} className="border-t border-zinc-400/20">
                <th scope="row" className="p-3">
                  {r.phrase}
                  {onDraft && r.missing && draftable(r.phrase) && (
                    <button
                      type="button"
                      className="block py-2 text-blue-700 underline dark:text-blue-300"
                      onClick={() => onDraft([r.phrase])}
                    >
                      {en ? "To draft" : "В черновик"}
                    </button>
                  )}
                </th>
                {r.cells.map((c, i) => (
                  <td
                    key={titles[i]}
                    className={
                      "p-3 " + (c.ahead ? "bg-amber-500/10 font-bold" : "")
                    }
                  >
                    {label(c)}
                    {c.rank !== undefined && (
                      <span className="block font-normal">
                        {c.time === undefined
                          ? en
                            ? "Date unknown"
                            : "Дата неизвестна"
                          : date(c.time)}
                      </span>
                    )}
                    {c.apart && <span className="block">{apart}</span>}
                    {c.native && (
                      <span className="block text-blue-700 dark:text-blue-300">
                        {native}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <p role="status">
          {en
            ? "No phrases in this group. Try All or track the same phrases in both projects."
            : "В этой группе нет фраз. Выберите «Все» или добавьте одинаковые фразы в оба проекта."}
        </p>
      )}
      {limit < visible.length && (
        <button
          type="button"
          className={btn}
          onClick={() => setLimit((n) => n + 30)}
        >
          {en ? "Show more" : "Показать ещё"}
        </button>
      )}
      {visible.length > 0 && (
        <button className={btn} type="button" onClick={exportRows}>
          {en ? "Copy for Excel" : "Скопировать для Excel"} · {visible.length}
        </button>
      )}
      <span role="status" className="px-2">
        {copied}
      </span>
      {fallback && (
        <textarea
          readOnly
          value={fallback}
          className="w-full"
          aria-label={en ? "Export" : "Экспорт"}
          onFocus={(e) => e.target.select()}
        />
      )}
    </section>
  );
}
