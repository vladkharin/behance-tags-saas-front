import { useState } from "react";
import { csv, type Row } from "../../services/publicReport";
import { placement, platforms } from "../../services/videoSource";
import { videoLinks } from "./videoLinks";

export function VideoBreakdown({
  rows,
  en,
  period,
}: {
  rows?: Row[];
  en: boolean;
  period: string;
}) {
  const t = (ru: string, eng: string) => (en ? eng : ru);
  const [failed, setFailed] = useState(false);
  const columns = [
    ["entry", t("Входы", "Entries")],
    ["tag-generator/started/description", t("Ввод", "Input")],
    ["tag-generator/submit/description", t("Запуск", "Submit")],
    ["tag-generator/result/description", t("Получены теги", "Tags generated")],
    [
      "tag-generator/copy_request/description",
      t("Нажато «Копировать»", "Copy requested"),
    ],
    ["tag-generator/copy/description", t("Скопировано", "Copied")],
    ["tag-generator/copy/manual", t("Ручной набор¹", "Manual set¹")],
    ["tag-generator/result/example", t("Пример", "Example")],
  ];
  const byLink = new Map<string, Map<string, number>>();
  for (const r of rows ?? []) {
    const group = byLink.get(r.source) ?? new Map<string, number>();
    group.set(r.metric, (group.get(r.metric) ?? 0) + r.count);
    byLink.set(r.source, group);
  }
  const groups = [...byLink].sort(([a], [b]) => a.localeCompare(b));
  function download() {
    if (!rows?.length) return;
    setFailed(false);
    try {
      const file = new Blob([csv(rows)], { type: "text/csv;charset=utf-8" });
      const href = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.download = "beranked-video-" + period + ".csv";
      a.href = href;
      document.body.append(a);
      try {
        a.click();
      } finally {
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 30000);
      }
    } catch {
      setFailed(true);
    }
  }
  function title(key: string) {
    const info = placement(key);
    if (!info) return;
    const { site, item } = info;
    const label =
      item === "profile"
        ? t("Профиль канала", "Channel profile")
        : item === "ref"
          ? t("Без метки ролика", "No video tag")
          : t("Сайт пекарни", "Bakery site") +
            " · " +
            (item === "bakery26"
              ? t("Общая ссылка", "Shared link")
              : item.slice(-2).toUpperCase());
    const text = (
      <>
        <b>{platforms[site]}</b>
        <span className="block text-xs font-normal">{label}</span>
      </>
    );
    return videoLinks[key] ? (
      <a
        href={videoLinks[key]}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        {text}
      </a>
    ) : (
      text
    );
  }
  return (
    <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm dark:bg-zinc-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-bold">
          {t(
            "Подбор тегов по площадкам и роликам",
            "Tag picker by platform and video",
          )}
        </h3>
        {!!groups.length && (
          <button
            className="rounded-lg border px-3 py-2 text-sm"
            onClick={download}
          >
            {t("CSV по роликам", "Video CSV")}
          </button>
        )}
      </div>
      {failed && (
        <p role="alert">
          {t(
            "Ошибка выгрузки. Повторите попытку.",
            "Export failed. Try again.",
          )}
        </p>
      )}
      {!rows ? (
        <p>{t("Разбивка пока недоступна.", "Breakdown unavailable.")}</p>
      ) : !groups.length ? (
        <p className="mt-2 text-sm">
          {t(
            "За этот период нет данных о переходах в подборщик из соцсетей. Для входов до запуска отчёта разбивка недоступна.",
            "No recognized social sources for the picker in this period. Earlier visits have no breakdown.",
          )}
        </p>
      ) : (
        <>
          <p className="my-3 text-sm">
            {t(
              "Входы показывают открытия по ссылке. От «Ввода» до «Скопировано» учитывается работа со своим описанием. Копирование засчитывается после успешной записи в буфер.",
              "From input through copied, only personal descriptions count. A successful clipboard write is separate from the click.",
            )}
          </p>
          <table className="block w-full text-sm lg:table lg:table-fixed">
            <thead className="hidden lg:table-header-group">
              <tr>
                <th className="w-1/5 text-left">{t("Источник", "Source")}</th>
                {columns.map(([key, label]) => (
                  <th
                    key={key}
                    scope="col"
                    className="px-1 pb-2 text-right text-xs [overflow-wrap:anywhere]"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="block lg:table-row-group">
              {groups.map(([key, values]) => (
                <tr
                  key={key}
                  className="block border-t border-zinc-200 py-3 lg:table-row dark:border-zinc-700"
                >
                  <th
                    scope="row"
                    className="block py-2 text-left lg:table-cell"
                  >
                    {title(key)}
                  </th>
                  {columns.map(([metric, label]) => (
                    <td
                      key={metric}
                      className={
                        "flex justify-between gap-3 px-1 py-1 text-right tabular-nums lg:table-cell " +
                        (metric === "tag-generator/result/description" ||
                        metric === "tag-generator/copy/description"
                          ? "font-bold text-emerald-800 dark:text-emerald-300"
                          : "")
                      }
                    >
                      <span className="lg:hidden">{label}</span>
                      {values.get(metric) ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs leading-relaxed opacity-80">
            {t(
              "¹ Копирование набора из ручного режима. Пример — подбор по учебному описанию. Каждый шаг учитывается один раз за открытие страницы, в день действия. Ссылка определяет выпуск, но не подтверждает просмотр или число людей. Профиль и общую ссылку нельзя разделить по языкам.",
              "¹ Copies from manual mode. Example counts sample results. Each step counts once per page opening, on the day it occurs. Link labels do not establish video views or unique people. Shared and profile links have no language attribution.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
