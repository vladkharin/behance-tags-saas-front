import { Link } from "react-router-dom";
export interface AcquisitionMetrics {
  visitors: number;
  tagHelperPrepared?: number;
  tagHelperCopied?: number;
  registered: number;
  emailVerified: number;
  projectAdded: number;
  firstScan: number;
  paidAfterFirstScan: number;
  paidUsers: number;
  visitToRegistrationPct: number | null;
  registrationToFirstScanPct: number | null;
  firstScanToPaymentPct: number | null;
}
export interface AcquisitionReport {
  model: "first-touch-30d";
  since: string;
  trackingSince: string | null;
  groups: Array<AcquisitionMetrics & { source: string; landingPath: string }>;
  totals: AcquisitionMetrics;
  unattributedRegistrations: number;
  internalExcludedVisitors: number;
  internalExcludedUsers: number;
}
const sourceLabels: Record<string, string> = {
  google: "Google: поисковый переход",
  yandex: "Яндекс: поисковый переход",
  direct: "Прямой / источник не передан",
  referral: "Другие сайты",
  campaign: "Кампания / размеченный переход",
  dsgners: "Dsgners: статья о статистике Behance",
  "dsgners-case-presentation": "Dsgners: оформление SaaS-кейса",
  "dsgners-uiux-query-selection": "Dsgners: подбор UI/UX-фраз",
  behance: "Behance: UI/UX-кейс BeRanked",
  dprofile: "Dprofile: UI/UX-кейс BeRanked",
};
function percent(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value}%`
    : "—";
}
function count(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("ru-RU")
    : "—";
}
export function AcquisitionFunnel({ report }: { report?: AcquisitionReport }) {
  if (!report)
    return (
      <p className="rounded-2xl border p-5 text-sm text-zinc-500">
        Сквозная атрибуция пока недоступна. Ниже показан отдельный срез событий
        зарегистрированных аккаунтов.
      </p>
    );
  const steps: Array<[string, number]> = [
    ["Первые посещения браузеров", report.totals.visitors],
    ["Создали аккаунт", report.totals.registered],
    ["Подтвердили почту", report.totals.emailVerified],
    ["Добавили проект", report.totals.projectAdded],
    ["Первый успешный скан", report.totals.firstScan],
    ["Оплата подтверждена после скана", report.totals.paidAfterFirstScan],
  ];
  return (
    <section
      aria-label="Сквозная воронка первых посещений"
      className="space-y-4"
    >
      <div>
        <h2 className="text-xl font-bold">От первого посещения до оплаты</h2>
        <p className="text-sm text-zinc-500">
          Первые касания браузеров за 30 дней. Источник и посадочная страница
          закрепляются при первом входе на 30 дней; прямые возвраты и переход на
          регистрацию их не меняют.
        </p>
        <p className="mt-2 text-sm text-zinc-500">
          Идентификатор относится к браузеру, а не к человеку. Связывается
          только первый аккаунт этого браузера; другой браузер, очистка
          хранилища и блокировки могут разорвать связь. Источник определяется по
          доступному referrer или метке кампании, без независимого подтверждения
          источника. Строки Dsgners и Behance учитывают первое касание по
          размеченным ссылкам публикаций; возврат по размеченной ссылке не меняет
          прежний источник браузера.
        </p>
      </div>
      <p className="text-sm">
        Новая модель собирает данные с{" "}
        {report.trackingSince
          ? new Date(report.trackingSince).toLocaleString("ru-RU")
          : "первого измеряемого посещения (событий ещё нет)"}
        . История до внедрения не восстановлена.
      </p>
      <ol className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {steps.map(([label, value], index) => (
          <li
            key={label}
            className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-4"
          >
            <span className="text-xs text-zinc-500">
              {index + 1}. {label}
            </span>
            <strong className="block text-2xl">{count(value)}</strong>
          </li>
        ))}
      </ol>
      <p className="text-sm">
        Аккаунтов этой когорты с успешной оплатой в любом порядке:{" "}
        <strong>{count(report.totals.paidUsers)}</strong>, в том числе до
        первого скана. В последнем этапе учитывается подтверждение оплаты после
        серверного события первого скана. Порядок шагов определяется временем
        серверных событий; подтверждение оплаты может прийти с задержкой.
        Тестовые платежи исключены.
      </p>
      {typeof report.totals.tagHelperPrepared === "number" && typeof report.totals.tagHelperCopied === "number" && (
        <section aria-label="Использование помощника тегов" className="space-y-3 rounded-2xl border border-zinc-300 dark:border-zinc-700 p-4">
          <h3 className="font-bold">Помощник подготовки тегов</h3>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><dt className="text-sm">Подготовили непустой список</dt><dd className="text-2xl font-bold">{count(report.totals.tagHelperPrepared)}</dd></div>
            <div><dt className="text-sm">Скопировали результат</dt><dd className="text-2xl font-bold">{count(report.totals.tagHelperCopied)}</dd></div>
          </dl>
          <p className="text-sm text-zinc-500">
            Уникальные браузеры из наблюдаемой когорты за 30 дней. Эти действия
            не являются регистрациями, сканами или нажатиями кнопок перехода.
            Списки тегов не сохраняются. Ручное копирование не учитывается;
            блокировка аналитики может уменьшить показатели.
          </p>
          <details>
            <summary className="cursor-pointer text-sm font-semibold">Использование по первому источнику и посадочной</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Действия помощника по источнику первого посещения</caption>
                <thead><tr><th className="p-2">Источник / посадочная</th><th className="p-2">Подготовили список</th><th className="p-2">Скопировали</th></tr></thead>
                <tbody>
                  {report.groups.length ? report.groups.map((group) => (
                    <tr key={`${group.source}:${group.landingPath}`}>
                      <td className="p-2">{sourceLabels[group.source] || "Источник не определён"}<br /><Link className="text-blue-500 underline break-all" to={group.landingPath}>{group.landingPath}</Link></td>
                      <td className="p-2">{count(group.tagHelperPrepared)}</td>
                      <td className="p-2">{count(group.tagHelperCopied)}</td>
                    </tr>
                  )) : <tr><td className="p-2" colSpan={3}>Наблюдаемых первых посещений пока нет.</td></tr>}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}
      <div className="overflow-x-auto rounded-2xl border border-zinc-300 dark:border-zinc-700">
        <table className="w-full text-left text-sm">
          <caption className="p-4 text-left font-semibold">
            Когорта по первому источнику и посадочной странице
          </caption>
          <thead>
            <tr>
              {[
                "Источник / посадочная",
                "Браузеры",
                "Регистрация",
                "Почта",
                "Проект",
                "Первый скан",
                "Подтверждена оплата",
                "Вход → регистрация",
                "Регистрация → скан",
                "Скан → подтверждение оплаты",
              ].map((label) => (
                <th key={label} className="p-3">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.groups.length ? (
              report.groups.map((group) => (
                <tr
                  key={`${group.source}:${group.landingPath}`}
                  className="border-t border-zinc-200 dark:border-zinc-800"
                >
                  <td className="p-3">
                    {sourceLabels[group.source] || "Источник не определён"}
                    <br />
                    <Link
                      className="text-blue-500 underline break-all"
                      to={group.landingPath}
                    >
                      {group.landingPath}
                    </Link>
                  </td>
                  {[
                    group.visitors,
                    group.registered,
                    group.emailVerified,
                    group.projectAdded,
                    group.firstScan,
                    group.paidAfterFirstScan,
                  ].map((value, index) => (
                    <td key={index} className="p-3">
                      {count(value)}
                    </td>
                  ))}
                  {[
                    group.visitToRegistrationPct,
                    group.registrationToFirstScanPct,
                    group.firstScanToPaymentPct,
                  ].map((value, index) => (
                    <td key={index} className="p-3">
                      {percent(value)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="p-4 text-zinc-500">
                  Измеряемых первых посещений пока нет.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-zinc-500">
        Регистраций без подтверждённой связи с посещением:{" "}
        {count(report.unattributedRegistrations)}. Это отдельная группа, не
        прямой трафик. Исключено внутренних браузеров:{" "}
        {count(report.internalExcludedVisitors)}, аккаунтов:{" "}
        {count(report.internalExcludedUsers)}.
      </p>
    </section>
  );
}
