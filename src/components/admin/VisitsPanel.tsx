import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../../api/axios";
import { readLocalStorage } from "../../utils/browserStorage";
import { countedPages } from "../../services/countedPages";
import {
  csv,
  summarize,
  validReport,
  type Period,
  type VisitReport,
} from "../../services/publicReport";
import { VideoBreakdown } from "./VideoBreakdown";
import { pickerPath, platforms } from "../../services/videoSource";
import { pickerLabel } from "../../services/pickerSteps";
import { sourceLabel } from "./funnelSources";

const card =
  "min-w-0 rounded-2xl bg-white p-4 shadow-sm dark:bg-zinc-900 sm:p-5";
const control =
  "min-w-0 max-w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:bg-zinc-900 dark:border-zinc-700 disabled:opacity-50";
function Ranking({
  title,
  items,
  label,
  empty,
}: {
  title: string;
  items: [string, number][];
  label?: (key: string) => string;
  empty: string;
}) {
  const max = Math.max(1, ...items.map(([, n]) => n));
  return (
    <section className={card}>
      <h3 className="mb-4 font-bold">{title}</h3>
      {!items.length && <p className="text-sm opacity-75">{empty}</p>}
      <ol className="space-y-4">
        {items.map(([key, n]) => (
          <li key={key}>
            <div className="flex items-start justify-between gap-3 text-sm">
              <span className="break-all">{label?.(key) ?? key}</span>
              <b className="tabular-nums">{n}</b>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{ width: (100 * n) / max + "%" }}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function VisitsPanel() {
  const { i18n } = useTranslation();
  const en = i18n.language?.startsWith("en");
  const t = (ru: string, eng: string) => (en ? eng : ru);
  const [archive, setArchive] = useState(false);
  const [period, setPeriod] = useState<Period>("week");
  const [path, setPath] = useState("");
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<VisitReport | null | undefined>(undefined);
  const [exportFailed, setExportFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const token = readLocalStorage("token");
    const current = () => alive && token === readLocalStorage("token");
    api
      .get<VisitReport>("/admin/public-counts")
      .then((res) => {
        if (current()) setData(validReport(res.data) ? res.data : null);
      })
      .catch(() => {
        if (current()) setData(null);
      });
    return () => {
      alive = false;
    };
  }, [revision]);
  const legacy = archive && !!data?.archive;
  const series = legacy ? data?.archive : data;
  const report = series && summarize(series, period, path);
  const labels: Record<string, string> = {
    ...platforms,
    direct: t("Прямой вход или источник скрыт", "Direct or unknown"),
    campaign: t("Другие кампании", "Other campaigns"),
    referral: t("Другие сайты", "Other sites"),
    other: t("Прочее", "Other"),
    google: "Google",
    yandex: t("Яндекс", "Yandex"),
    telegram: "Telegram",
    vk: "VK",
    youtube: "YouTube",
    linkedin: "LinkedIn",
    reddit: "Reddit",
    instagram: "Instagram",
    facebook: "Facebook",
    duckduckgo: "DuckDuckGo",
    bing: "Bing",
    pinterest: "Pinterest",
    behance: "Behance",
    dprofile: "Dprofile",
    dsgners: "Dsgners",
  };
  const source = (key: string) =>
    Object.hasOwn(labels, key) ? labels[key] : en ? key : sourceLabel(key);
  const empty = t("Нет данных за этот период.", "No data for this period.");
  function download() {
    if (!report?.rows.length) return;
    setExportFailed(false);
    try {
      const url = URL.createObjectURL(
        new Blob([csv(report.rows)], { type: "text/csv;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.download =
        (legacy ? "beranked-archive-" : "beranked-active-") +
        report.start +
        "-" +
        report.end +
        ".csv";
      a.href = url;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setExportFailed(true);
    }
  }
  return (
    <section className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          {t("Посещения сайта", "Website visits")}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            className={control}
            disabled={data === undefined}
            onClick={() => {
              setData(undefined);
              setRevision((r) => r + 1);
            }}
          >
            {data === undefined
              ? t("Загрузка…", "Loading…")
              : data === null
                ? t("Повторить", "Retry")
                : t("Обновить", "Refresh")}
          </button>
          <button
            className={control}
            disabled={!report?.rows.length}
            onClick={download}
          >
            {t("Скачать CSV", "Download CSV")}
          </button>
        </div>
      </div>
      {data === null && (
        <p role="alert">
          {t(
            "Не удалось загрузить посещения. Повторите запрос.",
            "Could not load visits. Please retry.",
          )}
        </p>
      )}
      {exportFailed && (
        <p role="alert">
          {t(
            "Не удалось скачать CSV. Повторите попытку.",
            "CSV download failed. Please retry.",
          )}
        </p>
      )}
      {report && (
        <>
          {data?.archive && (
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label={t("Метод подсчёта", "Counting method")}
                className={control}
                value={legacy ? "archive" : "active"}
                onChange={(e) => setArchive(e.target.value === "archive")}
              >
                <option value="active">
                  {t("Только с действием", "With interaction only")}
                </option>
                <option value="archive">
                  {t("Архив без проверки", "Unverified archive")}
                </option>
              </select>
              <p className="text-sm leading-relaxed opacity-80">
                {legacy
                  ? t(
                      "Старый счётчик включал автоматические открытия. Эти данные исключены из основного отчёта.",
                      "The old counter included automated loads. These figures are excluded from the main report.",
                    )
                  : t(
                      "С 26 декабря 2026 года вход учитывается после нажатия, касания, ввода или прокрутки. Чтение без действий пропускается. Автоматизация может имитировать действия.",
                      "Since December 26, 2026, entries require a click, tap, input or scroll. Passive readers are omitted. Automation can simulate input.",
                    )}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <select
              className={control}
              aria-label={t("Период", "Period")}
              value={period}
              onChange={(e) => setPeriod(e.target.value as Period)}
            >
              <option value="today">{t("Сегодня", "Today")}</option>
              <option value="yesterday">{t("Вчера", "Yesterday")}</option>
              <option value="week">{t("7 дней", "7 days")}</option>
              <option value="month">{t("30 дней", "30 days")}</option>
            </select>
            <select
              aria-label={t("Страница", "Page")}
              className={control + " sm:w-72"}
              value={path}
              onChange={(e) => setPath(e.target.value)}
            >
              <option value="">{t("Все страницы", "All pages")}</option>
              {countedPages.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <small>
              {report.start}
              {report.start !== report.end && " — " + report.end} · UTC+5
            </small>
          </div>
          <p className="text-sm leading-relaxed opacity-80">
            {t(
              "Вход — открытие сайта извне или без видимого источника. Просмотры включают входы, внутренние переходы и перезагрузки. Один человек может зайти несколько раз.",
              "An entrance starts from an external or missing referrer. Views include entrances, navigation and reloads. One person can enter several times.",
            )}
          </p>
          {(!path || path === pickerPath) && (
            <VideoBreakdown
              rows={report.videoRows}
              en={!!en}
              period={
                (legacy ? "archive-" : "active-") +
                report.start +
                "-" +
                report.end
              }
            />
          )}
          {!report.rows.length ? (
            <p role="status" className={card}>
              {empty}{" "}
              {t(
                "Выберите другую страницу или период. Данные до смены метода доступны в архиве.",
                "Try another page or period. Older counts are available in the archive.",
              )}
            </p>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  [t("Входы", "Entrances"), report.entries],
                  [t("Просмотры", "Views"), report.views],
                  [t("Страницы", "Pages"), report.popular.length],
                  [t("Перезагрузки", "Reloads"), report.reloads],
                ].map(([title, n]) => (
                  <div key={title} className={card + " !p-3 sm:!p-5"}>
                    <dt className="text-xs opacity-80 break-words">{title}</dt>
                    <dd className="mt-2 text-2xl font-bold tabular-nums">
                      {n}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="grid items-start gap-4 lg:grid-cols-2">
                <Ranking
                  title={t("Страницы по просмотрам", "Page views")}
                  items={report.popular}
                  empty={empty}
                />
                <Ranking
                  title={t("Источники входов", "Entrance sources")}
                  label={source}
                  items={report.sources}
                  empty={t(
                    "Входов на эту страницу не зафиксировано.",
                    "No entrances recorded.",
                  )}
                />
                <Ranking
                  title={t("Просмотры по дням", "Views by day")}
                  items={report.days}
                  empty={empty}
                />
                {report.actions.length > 0 && (
                  <Ranking
                    title={t(
                      "Действия отдельно от просмотров",
                      "Actions counted separately",
                    )}
                    items={report.actions}
                    label={(key) => pickerLabel(key, en)}
                    empty={empty}
                  />
                )}
              </div>
            </>
          )}
          <p className="text-xs leading-relaxed opacity-75">
            {t(
              "Анонимные итоги с момента запуска счётчика. Согласие на Google Analytics не требуется для этого отчёта. Проверки команды и распознанные боты исключаются. Блокировщики и отключённый JavaScript могут уменьшать показатели. Действие учитывается один раз за просмотр для каждого режима. При повторном подборе могут учитываться и отсутствие совпадений, и результат. До 26 декабря подбор и правка объединялись.",
              "Anonymous totals since launch, independent of Google Analytics consent. Team tests and recognized bots are filtered. Blockers and disabled JavaScript can reduce counts. Actions count once per view and mode. A retry may record both no matches and a result. Generation and edits were combined before December 26.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
