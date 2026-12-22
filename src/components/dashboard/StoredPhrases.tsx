import { useState } from "react";
import { readList, storeList } from "../../utils/searchList";
import { isBehanceProjectUrl } from "../../utils/behanceUrl";
export type ListRecipient = {
  owner: string;
  account: string;
  paid: boolean;
  en: boolean;
  plans: () => void;
  current: () => boolean;
};
export function StoredPhrases({
  recipient: r,
  url,
  apply,
  disabled,
}: {
  recipient?: ListRecipient;
  url: string;
  apply: (tags: string[]) => void;
  disabled: boolean;
}) {
  const [draft, setDraft] = useState(() => r && readList(r.owner));
  const [error, setError] = useState(false);
  if (!r || (draft?.owner && draft.owner !== r.owner)) return null;
  if (!draft)
    return (
      <a
        className="inline-flex items-center min-h-11 text-sm font-bold text-blue-700 dark:text-blue-300 underline underline-offset-4"
        href="/#compare"
        target="_blank"
        rel="noopener"
      >
        {r.en
          ? "Plan searches and costs in a new tab"
          : "Собрать список и рассчитать расход в новой вкладке"}{" "}
        ↗
      </a>
    );
  const t = (ru: string, en: string) => (r.en ? en : ru);
  const valid = isBehanceProjectUrl(url);
  return (
    <div className="ym-hide-content rounded-xl bg-blue-50 text-blue-950 dark:bg-blue-950 dark:text-blue-100 p-4 text-left text-sm space-y-2 break-words">
      <strong>
        {t("Список с главной", "Saved list")} · {draft.phrases.length}
      </strong>
      {r.paid ? (
        <>
          <p>
            {r.account} ·{" "}
            {valid
              ? url.trim()
              : t(
                  "Сначала укажите ссылку на кейс.",
                  "Enter a project link first.",
                )}
          </p>
          <p>
            {t(
              "Список останется в этой вкладке для этого аккаунта. Добавьте его к черновику, проверьте фразы и стоимость перед запуском.",
              "This list will stay in this tab for this account. Add it to the draft and review phrases and cost before scanning.",
            )}
          </p>
          <button
            type="button"
            className="min-h-11 font-bold underline disabled:opacity-50"
            disabled={disabled || !valid}
            onClick={() => {
              const active = readList(r.owner);
              if (
                !r.current() ||
                !active ||
                JSON.stringify(active) !== JSON.stringify(draft) ||
                !storeList({ ...active, owner: r.owner }, r.owner)
              ) {
                setError(true);
                return;
              }
              setDraft({ ...active, owner: r.owner });
              setError(false);
              apply(active.phrases);
            }}
          >
            {t("Добавить фразы в черновик", "Add phrases to draft")}
          </button>
        </>
      ) : (
        <>
          <p>
            {t(
              "Свой список доступен на платных тарифах. Бесплатно проверьте опубликованные теги проекта. Пополнение баланса не меняет тариф.",
              "Custom phrases need a paid plan. Check the project's published tags for free. Top-ups do not change your plan.",
            )}
          </p>
          <button
            type="button"
            className="min-h-11 underline font-bold"
            disabled={disabled}
            onClick={r.plans}
          >
            {t("Посмотреть тарифы", "View plans")}
          </button>
        </>
      )}
      <button
        type="button"
        className="min-h-11 underline ml-3"
        disabled={disabled}
        onClick={() => {
          if (r.current() && storeList(undefined, r.owner)) setDraft(undefined);
          else setError(true);
        }}
      >
        {t("Удалить сохранённую копию", "Remove saved copy")}
      </button>
      {error && (
        <p role="alert">
          {t(
            "Черновик недоступен. Вставьте список вручную.",
            "Draft unavailable. Paste your list manually.",
          )}
        </p>
      )}
    </div>
  );
}
