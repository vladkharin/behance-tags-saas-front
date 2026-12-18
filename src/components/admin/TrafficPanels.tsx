import { sourceLabel } from "./funnelSources";
import { AUDIT_TOOL_PATH, CASE_TOOL_PATH, COMPETITOR_TOOL_PATH, COVER_TOOL_PATH, DESCRIPTION_TOOL_PATH } from "../../services/sourceAttribution";
import type { CaseToolMode } from "../../services/acquisition";

const qualityLabels = [
  ["browser", "Учтено в отчётах"],
  ["bot", "Боты"],
  ["probe", "Автопроверки"],
  ["internal", "Внутренние проверки"],
  ["unknown", "Не удалось определить"],
  ["legacy", "До включения фильтра"],
] as const;

const generatorLabels = [
  ["visitors", "Открыли подборщик"],
  ["edited", "Изменили подборку"],
  ["copied", "Скопировали теги"],
  ["csvStarted", "Запустили выгрузку CSV"],
  ["registerClicks", "Нажали на регистрацию"],
  ["registered", "Создали аккаунт"],
] as const;

export type TrafficQuality = Record<(typeof qualityLabels)[number][0], number>;
type GeneratorCounts = Record<(typeof generatorLabels)[number][0], number>;
const modeLabels = {
  description: "Своё описание",
  manual: "Ручной подбор",
  example: "Готовый пример описания",
} as const;
export interface TagGeneratorReport {
  totals: GeneratorCounts;
  groups: Array<GeneratorCounts & { source: string }>;
  modes?: Array<Pick<GeneratorCounts, "edited" | "copied" | "csvStarted"> & { mode: keyof typeof modeLabels }>;
  guideSearch?: Array<{
    source: "google" | "yandex";
    visitors: number;
    clicked: number;
    opened: number;
  }>;
}

export interface CaseToolReport {
  path: string;
  visitors: number;
  modes: Array<{
    mode: CaseToolMode;
    activeVisitors?: number;
    generated?: number;
    checked?: number;
    rechecked?: number;
    copied: number;
    saved?: number;
    toTags?: number;
    toDescription?: number;
    downloadStarted?: number;
    revisionCompared?: number;
    revisionCopied?: number;
    revisionDownloadStarted?: number;
  }>;
}

const caseModeLabels = { custom: "Свой проект", example: "Готовый пример" } as const;

const textColumns = [
  ["copied", "Скопировали"],
  ["saved", "Сохранили"],
  ["toTags", "Выбрали переход к тегам"],
] as const;
type CaseColumn = readonly [Exclude<keyof CaseToolReport["modes"][number], "mode">, string];
const casePanels = [
  {
    path: CASE_TOOL_PATH, heading: "Подбор названия для Behance",
    caption: "Действия при подборе названия",
    note: "Введённый текст и названия в аналитику не передаются.",
    columns: [["generated", "Получили варианты"], ...textColumns, ["toDescription", "Выбрали перенос в описание"]],
  },
  {
    path: DESCRIPTION_TOOL_PATH, heading: "Описание проекта для Behance",
    caption: "Действия при составлении описания",
    note: "Текст описания в аналитику не передаётся. Браузер не подтверждает сохранение TXT.",
    columns: [["generated", "Составили описание"], ...textColumns, ["downloadStarted", "Запустили выгрузку TXT"]],
  },
  {
    path: COVER_TOOL_PATH, heading: "Проверка обложки для Behance",
    caption: "Действия при проверке обложки",
    note: "Файл, его параметры и текст отчёта в аналитику не передаются. Браузер не подтверждает сохранение PNG.",
    columns: [
      ["checked", "Получили результат проверки"], ["rechecked", "Проверили повторно"],
      ["copied", "Скопировали отчёт"], ["downloadStarted", "Запустили выгрузку PNG"],
    ],
  },
  {
    path: AUDIT_TOOL_PATH, heading: "Аудит кейса на Behance",
    caption: "Действия при аудите кейса",
    note: "Содержимое полей, изображения и текст отчёта в аналитику не передаются. Браузер не подтверждает сохранение файла.",
    columns: [
      ["checked", "Получили результат аудита"], ["rechecked", "Проверили повторно"],
      ["copied", "Скопировали отчёт"], ["downloadStarted", "Запустили выгрузку отчёта"],
    ],
  },
  {
    path: COMPETITOR_TOOL_PATH, heading: "Сравнение проектов Behance",
    caption: "Действия при сравнении проектов",
    note: "Названия, ссылки, даты и другие данные проектов в аналитику не передаются. Браузер не подтверждает сохранение файла.",
    columns: [
      ["checked", "Сравнили проекты"], ["rechecked", "Сравнили повторно"],
      ["copied", "Скопировали отчёт"], ["downloadStarted", "Запустили выгрузку отчёта"],
    ],
  },
] as const;

export function CaseToolsPanel({ reports }: { reports: CaseToolReport[] }) {
  return <>{casePanels.map(panel => {
    const report = reports.find(item => item.path === panel.path);
    return report ? <CaseToolPanel key={panel.path} report={report} panel={panel} /> : null;
  })}</>;
}

function CaseToolPanel({ report, panel }: { report: CaseToolReport; panel: (typeof casePanels)[number] }) {
  const { heading, caption, note } = panel;
  const columns: CaseColumn[] = [["activeVisitors", "Любое действие"], ...panel.columns,
    ["revisionCompared", "Сравнили два текста"],
    ["revisionCopied", "Скопировали результат сравнения"],
    ["revisionDownloadStarted", "Начали выгрузку после сравнения"],
  ];
  // Show zeroes for measured metrics, but omit fields absent from older reports.
  const available = columns.filter(([key]) => report.modes.some(row => row[key] !== undefined));
  return (
    <section
      aria-label={heading}
      className="min-w-0 space-y-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <h2 className="text-xl font-bold">{heading}</h2>
      <p className="text-sm">
        Уникальные браузеры за 30 дней — <strong>{report.visitors.toLocaleString("ru-RU")}</strong>.
        Внутренние проверки и распознанные боты исключены.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className="p-2 text-left">Режим</th>
              {available.map(([key, label]) => <th key={key} scope="col" className="p-2">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {report.modes.map(row => (
              <tr key={row.mode} className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className="p-2 text-left font-medium">{caseModeLabels[row.mode]}</th>
                {available.map(([key]) => <td key={key} className="p-2">{row[key]?.toLocaleString("ru-RU") ?? "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Каждый браузер учитывается один раз для каждого действия в каждом режиме.
        {" "}Оба режима могут включать одни и те же браузеры.
        {" "}{note}
      </p>
    </section>
  );
}

function Counts<K extends string>({
  labels,
  counts,
}: {
  labels: ReadonlyArray<readonly [K, string]>;
  counts: Record<K, number>;
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {labels.map(([key, label]) => (
        <div key={key} className="flex flex-col justify-between rounded-xl bg-zinc-100 p-3 dark:bg-zinc-800">
          <dt className="text-sm [overflow-wrap:anywhere]">{label}</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums">
            {counts[key].toLocaleString("ru-RU")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function TrafficQualityPanel({ counts }: { counts: TrafficQuality }) {
  return (
    <section
      aria-label="Фильтрация трафика"
      className="space-y-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <h2 className="text-xl font-bold">Фильтрация трафика</h2>
      <p className="text-sm">
        События посещения страниц за 30 дней. Всего записано {qualityLabels.reduce((sum, [key]) => sum + counts[key], 0).toLocaleString("ru-RU")}.
        Один браузер может открыть несколько страниц.
        В отчёты попадают только посещения с признаками обычного браузера.
      </p>
      <Counts labels={qualityLabels} counts={counts} />
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        События до включения фильтра сохранены и исключены из расчёта. Не сравнивайте старые показатели напрямую с новыми.
        Среди неопознанных клиентов могут быть люди. Часть ботов может выглядеть как обычные браузеры.
        Для собственных проверок включите исключение выше до посещения сайта.
      </p>
    </section>
  );
}

export function TagGeneratorPanel({ report }: { report: TagGeneratorReport }) {
  return (
    <section
      aria-label="Бесплатный подборщик тегов"
      className="min-w-0 space-y-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <h2 className="text-xl font-bold">Бесплатный подборщик тегов</h2>
      <p className="text-sm">
        Уникальные браузеры, открывшие подборщик без входа за 30 дней.
        Каждое действие учитывается один раз независимо от остальных.
        Регистрация учитывается после посещения подборщика, даже если аккаунт создали с другой страницы.
      </p>
      <Counts labels={generatorLabels} counts={report.totals} />
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Копирование засчитывается, когда браузер подтверждает запись в буфер обмена.
        Для CSV виден только запуск выгрузки. Введённый текст и теги в аналитику не передаются.
      </p>
      {report.modes && report.modes.length > 0 && (
        <div className="space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm tabular-nums">
              <caption className="pb-2 text-left text-base font-semibold">Действия по способу подбора тегов</caption>
              <thead>
                <tr>
                  <th scope="col" className="p-2 text-left">Способ подбора</th>
                  <th scope="col" className="p-2">Собрали или изменили список</th>
                  <th scope="col" className="p-2">Скопировали теги</th>
                  <th scope="col" className="p-2">Запустили выгрузку CSV</th>
                </tr>
              </thead>
              <tbody>
                {report.modes.map(({ mode, edited, copied, csvStarted }) => (
                  <tr key={mode} className="border-t border-zinc-200 dark:border-zinc-800">
                    <th scope="row" className="p-2 text-left font-medium">{modeLabels[mode]}</th>
                    <td className="p-2">{edited.toLocaleString("ru-RU")}</td>
                    <td className="p-2">{copied.toLocaleString("ru-RU")}</td>
                    <td className="p-2">{csvStarted.toLocaleString("ru-RU")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Один браузер может попасть в несколько строк, если в нём использовали разные режимы.
            Действия до начала учёта режимов входят только в общие показатели.
          </p>
        </div>
      )}
      {report.groups.length > 0 ? (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">По первому источнику перехода на сайт</summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <caption className="sr-only">Действия в подборщике по источникам</caption>
              <thead>
                <tr>
                  <th scope="col" className="p-2">Источник</th>
                  {generatorLabels.map(([key, label]) => (
                    <th scope="col" key={key} className="p-2">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.groups.map((group) => (
                  <tr key={group.source} className="border-t border-zinc-200 dark:border-zinc-800">
                    <th scope="row" className="p-2 font-medium">{sourceLabel(group.source)}</th>
                    {generatorLabels.map(([key]) => (
                      <td key={key} className="p-2">{group[key].toLocaleString("ru-RU")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : (
        <p className="text-sm">Пока нет посещений подборщика после фильтрации.</p>
      )}
      {report.guideSearch && (
        <div className="space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <h3 className="font-semibold">Из поиска через гайд по тегам</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Считаем браузеры, в которых за последние 30 дней первое посещение сайта началось с гайда.
            Чтобы засчитать открытие подборщика, нужны и нажатие ссылки в гайде, и посещение подборщика.
            Долю открытий считаем от всех входов в гайд из соответствующего поисковика.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <caption className="sr-only">Переходы из поиска через гайд по тегам</caption>
              <thead>
                <tr>
                  <th scope="col" className="p-2">Поиск</th>
                  <th scope="col" className="p-2">Попали в гайд</th>
                  <th scope="col" className="p-2">Нажали ссылку</th>
                  <th scope="col" className="p-2">Открыли подборщик</th>
                  <th scope="col" className="p-2">Доля открытий</th>
                </tr>
              </thead>
              <tbody>
                {report.guideSearch.map(({ source, visitors, clicked, opened }) => (
                  <tr key={source} className="border-t border-zinc-200 dark:border-zinc-800">
                    <th scope="row" className="p-2 font-medium">{source === "google" ? "Google" : "Яндекс"}</th>
                    <td className="p-2">{visitors.toLocaleString("ru-RU")}</td>
                    <td className="p-2">{clicked.toLocaleString("ru-RU")}</td>
                    <td className="p-2">{opened.toLocaleString("ru-RU")}</td>
                    <td className="p-2">
                      {visitors > 0
                        ? `${((opened / visitors) * 100).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
