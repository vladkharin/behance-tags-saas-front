import { useState } from "react";
import { csv, iso, recap, reminder } from "../../utils/searchRecap";
import { downloadText } from "../../utils/searchList";
import type {
  HistoryPoint,
  ProjectDetailsResponse,
} from "../../types/analytics.types";
export function SearchRecap({
  en,
  data,
  history,
  paid,
}: {
  en: boolean;
  data: ProjectDetailsResponse;
  history: Record<string, HistoryPoint[]>;
  paid: boolean;
}) {
  const t = (ru: string, eng: string) => (en ? eng : ru);
  const [week, mode] = useState(false);
  const [status, tell] = useState("");
  const [today] = useState(() => iso(Date.now()));
  const rows = recap(data.tagsMatrix, history, today, week && paid);
  if (!rows.length) return null;
  const labels = {
    entered: t("Вошёл в топ-100", "Entered top 100"),
    lost: t("Вышел из топ-100", "Left top 100"),
    same: t("Без изменений", "Unchanged"),
    up: t("Выше", "Up"),
    down: t("Ниже", "Down"),
    first: t("Нет предыдущего замера", "No earlier reading"),
    missing: t("Нет замера", "No reading"),
  };
  const rank = (r?: number) =>
    r === -1 ? t("Вне 100", "Outside 100") : r ? String(r) : "—";
  const totals = (key: keyof typeof labels) =>
    rows.filter((r) => r.result === key).length;
  const insight =
    rows.find((r) => r.result === "lost") ||
    rows.find((r) => r.result === "down") ||
    rows.find((r) => r.result === "entered" || r.result === "up");
  const heading = [
    t("Запрос", "Search"),
    t("Было", "Before"),
    t("Стало", "After"),
    t("Изменение", "Change"),
  ];
  const table = rows.map(({ phrase, before, current, result }) => [
    phrase,
    [rank(before?.rank), before?.date].join(" "),
    [rank(current?.rank), current?.date].join(" "),
    labels[result],
  ]);
  const dl = (text: string, ext: string) =>
    tell(
      downloadText(text, "beranked-" + today + "." + ext)
        ? t("Скачивание запрошено.", "Download requested.")
        : t(
            "Не удалось скачать. Скопируйте строки вручную.",
            "Download failed. Copy the rows manually.",
          ),
    );
  const btn =
    "min-h-11 font-bold rounded-xl px-3 border border-zinc-400/40 hover:bg-blue-500/10";
  const period =
    week && paid
      ? t("Две недели", "Two weeks")
      : t("Последние два замера", "Last two checks");
  return (
    <details className="ym-hide-content my-4 p-4 min-w-0 border rounded-xl border-zinc-400/30 text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-zinc-900">
      <summary className="cursor-pointer font-bold leading-7 break-words">
        {period} · {t("выше", "up")} {totals("up") + totals("entered")} ·{" "}
        {t("ниже", "down")} {totals("down") + totals("lost")} ·{" "}
        {t("без пары", "unpaired")} {totals("first") + totals("missing")}
      </summary>
      <div className="space-y-3 mt-4">
        {paid && (
          <button
            type="button"
            className={btn}
            onClick={() => {
              mode(!week);
              tell("");
            }}
          >
            {week
              ? t("К последним замерам", "Back to latest checks")
              : t("Сравнить неделю с предыдущей", "Compare with previous week")}
          </button>
        )}
        {week && paid && (
          <p>
            {t(
              "Последние замеры за каждые 7 дней, включая сегодня",
              "Last reading per 7-day window through today",
            )}{" "}
            · {iso(Date.parse(today) - 13 * 86400000)} — {today} UTC
          </p>
        )}
        {data.status !== "IDLE" && (
          <p role="status">
            {data.status === "FAILED"
              ? t(
                  "Последняя проверка не удалась. Ниже сохранённые результаты.",
                  "Last check failed. Showing saved results.",
                )
              : t(
                  "Идёт проверка. Ниже сохранённые результаты.",
                  "Scan in progress. Showing saved results.",
                )}
          </p>
        )}
        <p>
          {t(
            "Гостевой поиск. Даты в UTC. Прочерк означает отсутствие замера. Изменение позиций само по себе не доказывает эффект правок.",
            "Signed-out search. Dates in UTC. A dash means no reading. Changes alone do not prove the impact of edits.",
          )}
        </p>
        <p className="break-words">
          {insight ? (
            <>
              {" "}
              <strong>{insight.phrase}</strong> · {rank(insight.before?.rank)} →{" "}
              {rank(insight.current?.rank)}.{" "}
              {t(
                "Сверьте с конкурентом и перепроверьте эту фразу через неделю.",
                "Compare with a competitor and recheck this phrase in a week.",
              )}
            </>
          ) : (
            t(
              "Повторите замер по тем же фразам. Сверяйте даты в строках.",
              "Repeat the same queries. Compare dates by row.",
            )
          )}
        </p>
        <div tabIndex={0} className="overflow-auto max-h-64">
          <table className="w-full text-left text-xs">
            <thead>
              <tr>
                {heading.map((s) => (
                  <th key={s} className="p-2">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((line) => (
                <tr key={line[0]} className="border-t border-zinc-400/30">
                  {line.map((s, i) => (
                    <td key={i} className="p-2 max-w-48 break-words">
                      {s}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btn}
            onClick={() =>
              dl(
                csv([
                  [
                    "BeRanked",
                    data.activeProject.title,
                    period,
                    "UTC · " + today,
                    data.status,
                  ],
                  [...heading, t("Источник", "Source")],
                  ...table.map((line) => [
                    ...line,
                    t("Гостевой поиск", "Signed-out search"),
                  ]),
                ]),
                "csv",
              )
            }
          >
            {t("Скачать CSV", "Download CSV")}
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => dl(reminder(Date.now(), en), "ics")}
          >
            {t("В календарь через 7 дней · ICS", "Calendar in 7 days · ICS")}
          </button>
        </div>
        <p>
          {t(
            "Откройте ICS в календаре. Напоминание не запускает проверку.",
            "Open the ICS file in your calendar. It does not start a scan.",
          )}{" "}
          {status}
        </p>
      </div>
    </details>
  );
}
