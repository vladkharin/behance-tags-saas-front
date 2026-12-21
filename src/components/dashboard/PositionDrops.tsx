import { useMemo, useState } from "react";
import type {
  AnalysisStatus,
  TagMatrixItem,
} from "../../types/analytics.types";
import { copyText } from "../../utils/clipboard";

type Props = { tags: TagMatrixItem[]; status: AnalysisStatus; en: boolean };
const ranked = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 100;

export function PositionDrops({ tags, status, en }: Props) {
  const [outside, setOutside] = useState(false);
  const [copy, setCopy] = useState("");
  const { comparable, drops } = useMemo(() => {
    let comparable = 0;
    const drops = tags.flatMap(
      ({
        tag,
        currentRank: now,
        previousRank: before,
        previousCheckedAt,
        checkedAt,
      }) => {
        if (!(before === -1 || ranked(before)) || !(now === -1 || ranked(now)))
          return [];
        comparable++;
        if (before === -1 || (now !== -1 && now <= before)) return [];
        const lost = [10, 30, 100].filter(
          (n) => before <= n && (now === -1 || now > n),
        );
        return [{ tag, before, now, lost, previousCheckedAt, checkedAt }];
      },
    );
    drops.sort((a, b) =>
      a.now === -1 && b.now === -1
        ? a.before - b.before
        : a.now === -1
          ? -1
          : b.now === -1
            ? 1
            : b.now - b.before - (a.now - a.before),
    );
    return { comparable, drops };
  }, [tags]);
  if (!tags.length) return null;
  const exited = drops.filter((d) => d.now === -1);
  const rows = outside && exited.length ? exited : drops;
  const date = (value?: string) =>
    value && Number.isFinite(Date.parse(value))
      ? new Date(value).toLocaleString(en ? "en-GB" : "ru-RU", {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "—";
  const delta = (row: (typeof drops)[number]) =>
    row.now === -1
      ? en
        ? "Outside top 100"
        : "Вне топ-100"
      : "−" + (row.now - row.before);
  const exportRows = async () => {
    const lines = [
      en
        ? "Phrase\tPrevious date\tBefore\tLatest date\tNow\tChange"
        : "Фраза\tДата до\tБыло\tДата после\tСтало\tИзменение",
      ...rows.map((r) =>
        [
          "#" + r.tag.replace(/[\t\r\n]/g, " "),
          date(r.previousCheckedAt),
          r.before,
          date(r.checkedAt),
          r.now === -1 ? ">100" : r.now,
          delta(r),
        ].join("\t"),
      ),
    ];
    const ok = await copyText(lines.join("\n"));
    setCopy(
      ok
        ? en
          ? "Copied"
          : "Скопировано"
        : en
          ? "Clipboard unavailable"
          : "Нет доступа к буферу",
    );
  };
  if (status !== "IDLE") return null;
  return (
    <details className="my-4 rounded-2xl border border-zinc-200 p-4 text-sm dark:border-white/15">
      <summary className="cursor-pointer font-bold">
        {en ? "Lost positions" : "Потеряли позиции"}
        <span className="mx-2 rounded-lg bg-rose-500/10 px-2 py-1 text-rose-700 dark:text-rose-300">
          {comparable ? drops.length : "—"}
        </span>
        <span className="text-xs font-normal opacity-80">
          {comparable
            ? en
              ? `Compared ${comparable} of ${tags.length}`
              : `Сравнили ${comparable} из ${tags.length}`
            : en
              ? "Two checks needed"
              : "Нужны два замера"}
        </span>
      </summary>
      <p className="mt-3 text-xs">
        {en
          ? "Two latest successful checks per phrase, in local time. Missing a check? That phrase is excluded."
          : "Два последних успешных замера каждой фразы по местному времени. Фразы без пары замеров исключены."}
      </p>
      {comparable > 0 && !drops.length && (
        <p className="mt-2">{en ? "No declines found." : "Падений нет."}</p>
      )}
      {drops.length > 0 && (
        <>
          <div className="my-3 flex flex-wrap items-center gap-3 text-xs">
            {exited.length > 0 && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={outside}
                  onChange={(e) => {
                    setOutside(e.target.checked);
                    setCopy("");
                  }}
                />
                {en
                  ? "Only exits from top 100"
                  : "Только вылетевшие из топ-100"}{" "}
                ({exited.length})
              </label>
            )}
            <button
              type="button"
              className="rounded-lg border px-3 py-2 font-semibold"
              onClick={exportRows}
            >
              {en ? "Copy for Excel" : "Скопировать для Excel"}
            </button>
            <span role="status">{copy}</span>
          </div>
          <ul className="max-h-80 overflow-y-auto divide-y divide-zinc-400/25 ym-hide-content">
            {rows.map((r) => (
              <li
                key={r.tag}
                className="grid gap-1 py-3 sm:grid-cols-[1fr_auto]"
              >
                <strong className="[overflow-wrap:anywhere]">#{r.tag}</strong>
                <span className="font-semibold tabular-nums">
                  #{r.before} → {r.now === -1 ? ">100" : "#" + r.now}
                  <span className="ml-2 text-rose-700 dark:text-rose-300">
                    {delta(r)}
                  </span>
                </span>
                <small>
                  {date(r.previousCheckedAt)} → {date(r.checkedAt)}
                </small>
                {!!r.lost.length && (
                  <small className="font-semibold sm:text-right">
                    {en ? "Left" : "Выход из"}{" "}
                    {r.lost.map((n) => (en ? "top " : "топ-") + n).join(", ")}
                  </small>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
