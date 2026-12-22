import { useState } from "react";
import { placementLink } from "../../services/sourceAttribution";
import type { AcquisitionReport } from "./AcquisitionFunnel";
import type { EntryCounts } from "./EntryPanel";

interface Props {
  labels: Record<string, string>;
  entries: EntryCounts[];
  groups?: AcquisitionReport["groups"];
}

export function PlacementPanel({ labels, entries, groups }: Props) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("");
  const [generator, setGenerator] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [trafficOnly, setTrafficOnly] = useState(false);
  const traffic = new Map(entries.map((row) => [row.source, row]));
  const first = new Map<string, number>();
  for (const row of groups ?? [])
    first.set(row.source, (first.get(row.source) ?? 0) + row.visitors);
  const rows = Object.entries(labels)
    .filter(
      ([id, label]) =>
        (id + " " + label).toLowerCase().includes(query.trim().toLowerCase()) &&
        (!trafficOnly || traffic.has(id) || first.has(id)),
    )
    .sort(
      ([a], [b]) =>
        (traffic.get(b)?.entries ?? 0) - (traffic.get(a)?.entries ?? 0) ||
        a.localeCompare(b),
    );
  const source = rows.find(([key]) => key === chosen)?.[0] ?? rows[0]?.[0];
  const link = source && placementLink(source, generator);
  const row = traffic.get(source);
  const counts = [
    ["Входы", row?.entries ?? 0],
    ["Пример", row?.examples ?? 0],
    ["Свой результат", row?.results ?? 0],
    ["Регистрации", row?.registered ?? 0],
    ["Подтвердили почту", row?.verified ?? 0],
    ["Добавили проект", row?.projects ?? 0],
    ["Успешная проверка", row?.scans ?? 0],
    ["Оплатили", row?.paid ?? 0],
  ] as const;
  const control =
    "mt-1 block w-full min-w-0 rounded-lg border border-zinc-300 bg-white p-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white";
  return (
    <section
      className="min-w-0 space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-white/10"
      aria-label="Статистика площадок"
    >
      <h3 className="font-bold">Площадки за 30 дней</h3>
      <p className="text-sm">
        По меткам учтено входов —{" "}
        {entries
          .filter((e) => Object.hasOwn(labels, e.source))
          .reduce((n, e) => n + e.entries, 0)}
        . Боты и внутренние проверки исключены. Отсутствие входов не
        подтверждает, что публикация состоялась.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm">
          Найти площадку
          <input
            type="search"
            className={control}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFeedback("");
              setChosen("");
            }}
            placeholder="Название или номер"
          />
        </label>
        <label className="min-w-0 text-sm">
          Площадка ({rows.length})
          <select
            className={control}
            value={source ?? ""}
            onChange={(e) => {
              setChosen(e.target.value);
              setFeedback("");
            }}
          >
            {rows.map(([id, label]) => (
              <option key={id} value={id}>
                {id.slice(5)} · {label} · входов {traffic.get(id)?.entries ?? 0}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={trafficOnly}
          onChange={(e) => {
            setTrafficOnly(e.target.checked);
            setFeedback("");
          }}
        />
        Только с переходами
      </label>
      {!source ? (
        <p role="status">Совпадений нет. Измените запрос или снимите фильтр.</p>
      ) : (
        <>
          <p className="break-words font-semibold">
            {labels[source]} · №{source.slice(5)}
          </p>
          <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {counts.map(([title, value]) => (
              <div
                key={title}
                className="rounded-xl bg-zinc-100 p-3 dark:bg-zinc-800"
              >
                <dt className="text-xs">{title}</dt>
                <dd className="mt-1 text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm">
            Первое знакомство за 30 дней —{" "}
            {groups ? (first.get(source) ?? 0) : "нет данных"} браузеров. Выше
            показаны действия после текущего перехода. Повторный вход может
            иметь другой источник. Регистрацию связываем с входом в течение 30
            минут. Оплата учитывается независимо от проверки.
          </p>
          <label className="block text-sm">
            Куда вести читателей
            <select
              className={control}
              value={generator ? "tags" : "compare"}
              onChange={(e) => {
                setGenerator(e.target.value === "tags");
                setFeedback("");
              }}
            >
              <option value="tags">Бесплатный подбор тегов</option>
              <option value="compare">Расчёт проверок для сравнения</option>
            </select>
          </label>
          {link && (
            <>
              <label className="block text-sm">
                Ссылка для публикации
                <textarea
                  readOnly
                  className={control}
                  value={link}
                  rows={3}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button
                type="button"
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    setFeedback("Ссылка скопирована");
                  } catch {
                    setFeedback("Выделите ссылку в поле и скопируйте вручную.");
                  }
                }}
              >
                Скопировать ссылку
              </button>
              <span className="ml-2 text-sm" role="status">
                {feedback}
              </span>
            </>
          )}
        </>
      )}
      <p className="text-xs">
        Передавайте ссылку для согласованной публикации. Редакторское открытие
        также может попасть в статистику. Для своей проверки используйте
        исключённый браузер.
      </p>
    </section>
  );
}
