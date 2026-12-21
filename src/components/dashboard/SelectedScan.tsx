import { useMemo, useRef, useState } from "react";
import type { TagMatrixItem } from "../../types/analytics.types";

type Props = {
  tags: TagMatrixItem[];
  available: number;
  en: boolean;
  busy: boolean;
  project: string;
  submit: (names: string[]) => Promise<boolean>;
};

export function SelectedScan({
  tags,
  available,
  en,
  busy,
  project,
  submit,
}: Props) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [review, setReview] = useState(false);
  const [sending, setSending] = useState(false);
  const lock = useRef(false);
  const limit = Math.min(available, tags.length - 1, 500);
  const items = useMemo(() => {
    const age = (tag: TagMatrixItem) => Date.parse(tag.checkedAt ?? "") || 0;
    return [...tags].sort((a, b) => age(a) - age(b));
  }, [tags]);
  const chosen = picked.filter((name) =>
    items.some((item) => item.tag === name),
  );
  const visible = items.filter((item) =>
    review
      ? chosen.includes(item.tag)
      : item.tag.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const valid =
    chosen.length > 0 &&
    chosen.length <= limit &&
    chosen.length === picked.length;
  const disabled = busy || sending;
  async function send() {
    if (!review || !valid || disabled || lock.current) return;
    lock.current = true;
    setSending(true);
    try {
      if (await submit(chosen)) {
        setOpen(false);
        setPicked([]);
        setReview(false);
        setFilter("");
      }
    } finally {
      lock.current = false;
      setSending(false);
    }
  }
  if (!Number.isSafeInteger(limit) || limit <= 0) return null;
  const button =
    "rounded-lg border border-current px-3 py-2 font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <section className="my-3 rounded-xl border border-blue-500/30 bg-blue-50 p-4 text-sm text-slate-900 dark:bg-blue-950/30 dark:text-slate-100 [overflow-wrap:anywhere]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="cursor-pointer font-bold"
      >
        {en ? "Check selected tags only" : "Проверить только выбранные теги"}
      </button>
      {open && (
        <>
          <p className="mt-2">
            {en
              ? "Pick part of the list. Only these positions will update. The full scan date, chart selection and schedule stay unchanged."
              : "Выберите часть списка. Обновятся только эти позиции. Дата полной проверки, выбор линий графика и расписание сохранятся."}
          </p>
          <p className="my-2 font-semibold">{project}</p>
          {!review && (
            <>
              <input
                type="search"
                aria-label={en ? "Find a tag" : "Найти тег"}
                placeholder={en ? "Find a tag" : "Найти тег"}
                className="mb-2 w-full min-w-0 rounded-lg border border-slate-400 bg-transparent p-2 text-base"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              <p>
                {en
                  ? "Oldest measurements first"
                  : "Сначала теги с самыми старыми замерами"}
              </p>
            </>
          )}
          <div className="my-2 max-h-60 overflow-y-auto rounded-lg bg-white dark:bg-zinc-900">
            {visible.length === 0 && (
              <p className="p-3">
                {en
                  ? "No tags match. Clear the search."
                  : "Совпадений нет. Очистите поиск."}
              </p>
            )}
            {visible.map(({ tag, checkedAt }) => {
              const checked = chosen.includes(tag);
              return (
                <label
                  key={tag}
                  className="flex min-h-11 flex-wrap items-center gap-2 border-b border-slate-400/20 px-3 py-2"
                >
                  {!review && (
                    <input
                      type="checkbox"
                      className="size-5"
                      checked={checked}
                      aria-label={tag}
                      disabled={
                        disabled || (!checked && chosen.length >= limit)
                      }
                      onChange={() =>
                        setPicked(
                          checked
                            ? chosen.filter((n) => n !== tag)
                            : [...chosen, tag],
                        )
                      }
                    />
                  )}
                  <span className="min-w-0 flex-1">#{tag}</span>
                  <small>
                    {checkedAt && Number.isFinite(Date.parse(checkedAt))
                      ? new Date(checkedAt).toLocaleDateString(
                          en ? "en-US" : "ru-RU",
                        )
                      : en
                        ? "No date"
                        : "Нет даты"}
                  </small>
                </label>
              );
            })}
          </div>
          <p aria-live="polite" className="mb-3">
            {en
              ? `Selected ${chosen.length} of ${limit} available. Credits after success: ${available - chosen.length}.`
              : `Выбрано ${chosen.length} из ${limit} доступных. После успешной проверки останется ${available - chosen.length}.`}
          </p>
          {available >= tags.length && (
            <p className="mb-2">
              {en
                ? "Use the full refresh button to check every tag."
                : "Чтобы проверить все теги, нажмите «Обновить позиции»."}
            </p>
          )}
          {review && !valid && (
            <p role="alert">
              {en
                ? "The selection or balance changed. Edit your selection."
                : "Состав тегов или баланс изменился. Исправьте выбор."}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {review ? (
              <>
                <button
                  type="button"
                  className={button}
                  disabled={disabled}
                  onClick={() => setReview(false)}
                >
                  {en ? "Edit" : "Изменить"}
                </button>
                <button
                  type="button"
                  className={button}
                  disabled={disabled || !valid}
                  onClick={send}
                >
                  {en
                    ? `Run scan · use ${chosen.length} credits`
                    : `Запустить проверку · списать ${chosen.length}`}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={button}
                  disabled={disabled || !valid}
                  onClick={() => setReview(true)}
                >
                  {en ? "Review selection" : "Проверить выбор"}
                </button>
                <button
                  type="button"
                  className={button}
                  disabled={disabled || !chosen.length}
                  onClick={() => setPicked([])}
                >
                  {en ? "Clear selection" : "Снять выбор"}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
