import type { CtaId } from "../../services/acquisition";

export interface InteractionReport {
  model: "unique-browser-cta";
  trackingSince: string | null;
  since?: string;
  until?: string;
  cohort?: "first-cta-per-browser-path";
  returnDefinition?: "same-project-later-utc-day";
  rows: {
    cta: CtaId;
    path: string;
    visitors: number;
    registered: number;
    verified?: number;
    projectAdded?: number;
    firstScan: number;
    reportViewed?: number;
    returnedToReport?: number;
    paid?: number;
    paidAfterFirstScan?: number;
    visitToRegistrationPct?: number | null;
    registrationToFirstScanPct?: number | null;
    firstScanToPaymentPct?: number | null;
    reportToReturnPct?: number | null;
  }[];
}

const labels: Record<CtaId, string> = {
  workshop_example: "Мастерская → сменили версию в примере",
  workshop_pricing: "Мастерская → нажали на стоимость",
  landing_register: "Главная → регистрация",
  landing_project_submit: "Главная → ссылка на проект",
  landing_compare: "Главная → открыть сравнение",
  landing_list_saved: "Главная → список сохранён в браузере",
  landing_list_plans: "Сравнение → тарифы",
  landing_demo: "Главная → демо",
  generator_register: "Подбор тегов → регистрация",
  guide_register: "Гайд → регистрация",
  guide_demo: "Гайд → демо",
  guide_tags_generator: "Гайд о тегах → подборщик тегов",
  guide_tags_project_submit: "Гайд о тегах → ссылка на проект",
  guide_stats_project_submit: "Гайд о статистике → ссылка на проект",
  demo_register: "Демо → регистрация",
  demo_project_submit: "Демо → ссылка на проект",
};

export function CtaInteractions({ report }: { report?: InteractionReport }) {
  return (
    <section className="space-y-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
      <h2 className="font-bold">От кнопки к проверке и оплате</h2>
      {!report || report.model !== "unique-browser-cta" ? (
        <p className="text-sm text-zinc-500">
          Измерение кнопок пока недоступно. Нажатия до его включения не восстановлены.
        </p>
      ) : (
        <>
          <p className="text-sm text-zinc-500">
            За последние 30 дней: уникальные идентификаторы браузеров, нажавших
            конкретный тип кнопки на странице. Для формы со ссылкой учитывается
            только отправка допустимой ссылки. Затем — регистрация после первого
            такого действия, подтверждение почты, добавление проекта и первый
            успешный скан этого проекта. Внутренние
            проверки исключены. Один браузер может попасть в несколько строк;
            строки нельзя складывать или трактовать как число людей и все клики.
            В строках Мастерской учтён интерес гостей. Оплата в таблице может относиться к любому продукту.
          </p>
          {report.trackingSince && (
            <p className="text-xs text-zinc-500">
              Первое записанное нажатие: {new Date(report.trackingSince).toLocaleString("ru-RU")}.
            </p>
          )}
          {report.rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-300 dark:border-zinc-700">
                    <th scope="col" className="p-2">Кнопка и страница</th>
                    <th scope="col" className="p-2">Нажали</th>
                    <th scope="col" className="p-2">Зарегистрировались</th>
                    <th scope="col" className="p-2">Подтвердили почту</th>
                    <th scope="col" className="p-2">Добавили проект</th>
                    <th scope="col" className="p-2">Первый скан</th>
                    <th scope="col" className="p-2">Открыли отчёт</th>
                    <th scope="col" className="p-2">Вернулись в отчёт (другой день)</th>
                    <th scope="col" className="p-2">Оплатили после регистрации</th>
                    <th scope="col" className="p-2">Оплатили после первого скана</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => (
                    <tr key={`${row.path}#${row.cta}`} className="border-b border-zinc-200 dark:border-zinc-800">
                      <th scope="row" className="p-2 font-normal">
                        <span className="block font-medium">{labels[row.cta] || row.cta}</span>
                        <span className="block break-all text-xs text-zinc-500">{row.path}</span>
                      </th>
                      <td className="p-2">{row.visitors}</td>
                      <td className="p-2">{row.registered}</td>
                      <td className="p-2">{row.verified ?? "—"}</td>
                      <td className="p-2">{row.projectAdded ?? "—"}</td>
                      <td className="p-2">{row.firstScan}</td>
                      <td className="p-2">{row.reportViewed ?? "—"}</td>
                      <td className="p-2">{row.returnedToReport ?? "—"}</td>
                      <td className="p-2">{row.paid ?? "—"}</td>
                      <td className="p-2">{row.paidAfterFirstScan ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm">Нажатия за этот период ещё не записаны.</p>
          )}
          <p className="text-xs text-zinc-500">
            Возврат — повторное открытие того же отчёта после первого скана в более
            поздний день по UTC; фоновые обновления не считаются. Оплаты — успешные
            реальные платежи. «—» означает, что API ещё не передал этот этап.
          </p>
          <p className="text-xs text-zinc-500">
            Это наблюдение за действиями в браузере, а не A/B-тест или доказательство
            влияния кнопки. Источник и первая посадочная остаются в сквозной воронке выше.
          </p>
        </>
      )}
    </section>
  );
}
