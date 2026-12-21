import { useEffect, useRef, useState } from "react";
import type { ImportQuote } from "../../services/analyticsService";
import { copyText } from "../../utils/clipboard";

type Props = {
  en: boolean;
  account: string;
  url: string;
  quote?: ImportQuote;
  error?: string;
  accountConflict?: boolean;
  onEdit: () => void;
  onRetry: () => void;
  onConfirm: (quote: ImportQuote) => void;
};
export function ImportReview({
  en,
  account,
  url,
  quote,
  error,
  accountConflict,
  onEdit,
  onRetry,
  onConfirm,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [now, setNow] = useState(Date.now);
  const [copy, setCopy] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    const el = ref.current!;
    const previous = document.activeElement;
    if (el.showModal) el.showModal();
    else el.setAttribute("open", "");
    el.querySelector("h2")?.focus();
    return () => {
      el.close?.();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  useEffect(() => {
    if (!quote) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [quote]);
  const remaining = quote
    ? Math.max(0, Math.min(600, Math.ceil((quote.expiresAt - now) / 1000)))
    : 0;
  const allowed =
    quote && quote.cost > 0 && quote.cost <= quote.balance && remaining > 0;
  const btn =
    "min-h-11 rounded-xl border border-zinc-400/50 px-4 py-2 text-sm font-bold focus-visible:outline-blue-500";
  return (
    <dialog
      ref={ref}
      aria-labelledby="review-title"
      aria-describedby="review-project"
      onCancel={(e) => {
        e.preventDefault();
        onEdit();
      }}
      className="ym-hide-content m-auto max-h-[92dvh] w-[min(94vw,34rem)] overflow-y-auto rounded-3xl bg-white text-zinc-900 shadow-xl backdrop:bg-black/50 dark:bg-zinc-900 dark:text-zinc-100 [overflow-wrap:anywhere]"
    >
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <h2
            tabIndex={-1}
            id="review-title"
            className="text-xl font-bold outline-none"
          >
            {accountConflict
              ? en
                ? "Refresh the project list"
                : "Обновите список проектов"
              : en
                ? "Review scan cost"
                : "Стоимость проверки"}
          </h2>
          <button
            type="button"
            onClick={onEdit}
            aria-label={en ? "Close" : "Закрыть"}
            className="size-9 shrink-0 rounded-full bg-zinc-100 text-lg dark:bg-zinc-800"
          >
            ×
          </button>
        </div>
        <div id="review-project" className="text-sm space-y-1">
          {quote && <p className="font-bold">{quote.title}</p>}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-xs underline"
          >
            {url}
          </a>
          {quote && <p className="font-semibold">
            {quote.isCompetitor ? (en ? "Competitor" : "Конкурент") : (en ? "My project" : "Мой кейс")}
            {quote.existing && (en ? " · Already tracked. This will update your project and keep its label and schedule." : " · Уже отслеживается. Обновим этот кейс, сохранив метку и расписание.")}
          </p>}
          <p>
            {accountConflict
              ? en
                ? "Your current account"
                : "Ваш текущий аккаунт"
              : en
                ? "Account"
                : "Аккаунт"}{" "}
            · {account}
          </p>
        </div>
        {accountConflict ? (
          <div className="space-y-2 text-sm">
            <p role="alert" className="font-bold">
              {en ? "No checks were deducted." : "Проверки не списаны."}
            </p>
            <p>
              {en
                ? "Check the link and try again. If this keeps happening, "
                : "Проверьте ссылку и повторите расчёт. Если проблема осталась, "}
              <a
                className="font-bold underline underline-offset-2"
                href="mailto:dom.craft.digital@gmail.com"
              >
                {en ? "contact support" : "напишите в поддержку"}
              </a>
              .
            </p>
          </div>
        ) : error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : !quote ? (
          <p role="status" className="text-sm">
            {en
              ? "Loading project tags. No credits used. You may cancel."
              : "Загружаем теги проекта. Проверки не списываются. Можно отменить."}
          </p>
        ) : (
          <>
            <section
              role="status"
              className="space-y-1 rounded-2xl bg-blue-50 p-4 text-sm text-blue-950 dark:bg-blue-950 dark:text-blue-100"
            >
              <div className="text-2xl font-black">
                {en ? "Cost in checks" : "К списанию"} · {quote.cost}
              </div>
              <p>
                {en ? "Available" : "Доступно"} · {quote.balance}
              </p>
              {quote.cost > quote.balance ? (
                <p className="font-bold">
                  {en ? "Short by" : "Не хватает проверок"} ·{" "}
                  {quote.cost - quote.balance}.{" "}
                  {en
                    ? "Edit your list or top up."
                    : "Сократите список или пополните баланс."}
                </p>
              ) : (
                <p>
                  {en ? "After this scan" : "Останется после проверки"} ·{" "}
                  {quote.balance - quote.cost}
                </p>
              )}
            </section>
            {!quote.cost ? (
              <p role="alert">
                {en
                  ? "No active phrases found. Check the project or add a search phrase."
                  : "Нет активных фраз. Проверьте проект или добавьте свои фразы."}
              </p>
            ) : (
              <>
                <p className="text-sm">
                  {en
                    ? "One check per unique phrase. You pay only after a successful scan. If the set changes, we stop without charging."
                    : "Одна проверка за уникальную фразу. Спишем только после успешной проверки. Если состав изменится, остановимся без списания."}
                </p>
                <details>
                  <summary className="cursor-pointer text-sm font-bold">
                    {en ? "All phrases" : "Все фразы"} · {quote.phrases.length}
                  </summary>
                  <ol
                    tabIndex={0}
                    className="mt-2 max-h-40 list-decimal space-y-1 overflow-y-auto rounded-xl bg-zinc-100 p-3 pl-10 text-sm dark:bg-zinc-800"
                  >
                    {quote.phrases.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="mt-2 text-xs underline"
                    onClick={async () =>
                      setCopy(
                        (await copyText(quote.phrases.join("\n")))
                          ? en
                            ? "Copied"
                            : "Скопировано"
                          : en
                            ? "Select the list and copy manually"
                            : "Выделите список и скопируйте вручную",
                      )
                    }
                  >
                    {en ? "Copy column" : "Скопировать столбцом"}
                  </button>
                  <span className="ml-2 text-xs" role="status">
                    {copy}
                  </span>
                </details>
              </>
            )}
            {!quote.scheduled && <p className="text-xs">{en ? "Automatic checks are off." : "Автопроверка выключена."}</p>}
            {quote.scheduled && (
              <p className="text-xs leading-relaxed">
                {en
                  ? "Automatic checks are on. Each scheduled scan also uses credits. You can turn them off in the project."
                  : "Автопроверка включена. Каждый запуск по расписанию тоже расходует проверки. Отключить её можно в проекте."}
              </p>
            )}
            {remaining ? (
              <p className="text-xs">
                {en ? "Quote valid for" : "Расчёт действует ещё"}{" "}
                {Math.floor(remaining / 60)}:
                {String(remaining % 60).padStart(2, "0")}
              </p>
            ) : (
              <p role="alert">
                {en
                  ? "Quote expired. Refresh the cost."
                  : "Расчёт устарел. Обновите стоимость."}
              </p>
            )}
          </>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={btn} onClick={onEdit}>
            {accountConflict
              ? en
                ? "Change link"
                : "Изменить ссылку"
              : en
                ? "Back to editing"
                : "Вернуться к редактированию"}
          </button>
          {!accountConflict && (error || (quote && !remaining)) && (
            <button type="button" className={btn} onClick={onRetry}>
              {en ? "Recalculate" : "Пересчитать"}
            </button>
          )}
          {!accountConflict && quote && allowed && (
            <button
              type="button"
              className={btn + " bg-blue-700 text-white hover:bg-blue-800"}
              onClick={() => {
                if (!lock.current && Date.now() < quote.expiresAt) {
                  lock.current = true;
                  onConfirm(quote);
                }
              }}
            >
              {en ? "Confirm and use" : "Подтвердить списание"} · {quote.cost}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
