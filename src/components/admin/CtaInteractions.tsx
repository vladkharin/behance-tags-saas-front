import type { CtaId } from "../../services/acquisition";

export interface InteractionReport {
  model: "unique-browser-cta";
  trackingSince: string | null;
  rows: {
    cta: CtaId;
    path: string;
    visitors: number;
    registered: number;
    firstScan: number;
  }[];
}

const labels: Record<CtaId, string> = {
  landing_register: "Главная → регистрация",
  landing_demo: "Главная → демо",
  guide_register: "Гайд → регистрация",
  guide_demo: "Гайд → демо",
  demo_register: "Демо → регистрация",
};

export function CtaInteractions({ report }: { report?: InteractionReport }) {
  return (
    <section className="space-y-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
      <h2 className="font-bold">От кнопки к первому скану</h2>
      {!report || report.model !== "unique-browser-cta" ? (
        <p className="text-sm text-zinc-500">
          Измерение кнопок пока недоступно. Нажатия до его включения не восстановлены.
        </p>
      ) : (
        <>
          <p className="text-sm text-zinc-500">
            За последние 30 дней: уникальные идентификаторы браузеров, нажавших
            конкретный тип кнопки на странице. Затем — регистрация после нажатия и
            первый успешный скан своего проекта после регистрации. Внутренние
            проверки исключены. Один браузер может попасть в несколько строк;
            строки нельзя складывать или трактовать как число людей и все клики.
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
                    <th scope="col" className="p-2">Первый скан</th>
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
                      <td className="p-2">{row.firstScan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm">Нажатия за этот период ещё не записаны.</p>
          )}
          <p className="text-xs text-zinc-500">
            Это наблюдение за действиями в браузере, а не A/B-тест или доказательство
            влияния кнопки. Источник и первая посадочная остаются в сквозной воронке выше.
          </p>
        </>
      )}
    </section>
  );
}
