import { sourceLabel } from "./funnelSources";

const columns = [
  ["entries","Входы"], ["demo","Видели демо"], ["examples","Пример"], ["results","Свой результат"],
  ["submitted","Передали ссылку"], ["auth","Вход / регистрация"], ["registered","Создали аккаунт"],
  ["verified","Подтвердили почту"], ["projects","Добавили проект"], ["scans","Первый скан"], ["paid","Оплатили"],
] as const;
export type EntryCounts = { source:string } & Record<(typeof columns)[number][0],number>;

export function EntryPanel({rows}:{rows:EntryCounts[]}) {
  return <section className="min-w-0 space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-white/10" aria-labelledby="entry-title">
    <h3 id="entry-title" className="font-bold">По источнику текущего перехода · 30 дней</h3>
    <p className="text-sm leading-relaxed opacity-80">Каждая новая ссылка с меткой открывает отдельный вход. Один человек может прийти несколько раз. Повтор шага внутри входа считается один раз. Внутренние проверки и распознанные боты исключены.</p>
    {rows.length ? <div className="overflow-x-auto" role="region" tabIndex={0} aria-label="Действия по источникам">
      <table className="w-full text-right text-sm tabular-nums">
        <thead><tr><th className="p-2 text-left" scope="col">Источник</th>{columns.map(([key,label])=><th key={key} scope="col" className="p-2">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.source} className="border-t border-zinc-200 dark:border-white/10">
          <th scope="row" className="min-w-44 p-2 text-left">{sourceLabel(row.source)}</th>
          {columns.map(([key])=><td className="p-2" key={key}>{row[key]}</td>)}
        </tr>)}</tbody>
      </table>
    </div> : <p className="text-sm">Внешних переходов с новым учётом пока нет.</p>}
    <p className="text-xs leading-relaxed opacity-75">Пример и свой результат учитывают генерацию, проверку или копирование набора тегов. Регистрацию связываем с подтверждённым переходом за 30 минут. Скан учитывается после успешного запуска пользователем и получения позиций, включая выход за топ-100. Автопроверки исключены. Данные доступны с момента выпуска.</p>
  </section>;
}
