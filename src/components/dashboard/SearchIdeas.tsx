import { useMemo, useState } from "react";
import { searchIdeas, type IdeaKind } from "../../utils/searchIdeas";
import { copyText } from "../../utils/clipboard";

export type IdeaActions = {
  publicTags?: string[];
  savedIdeas?: string[];
  updateIdeas?: (
    action: "save" | "remove",
    phrases: string[],
  ) => Promise<boolean>;
};
type Props = IdeaActions & {
  title: string;
  active: string[];
  en: boolean;
  busy: boolean;
  onDraft: (phrases: string[]) => void;
  onDirty: (dirty: boolean) => void;
};
const controls =
  "w-full min-w-0 rounded-lg border border-zinc-400/50 bg-white p-2 text-sm text-zinc-900 focus-visible:outline-blue-500 dark:bg-zinc-900 dark:text-white";
const button =
  "rounded-lg border border-current px-3 py-2 text-xs font-semibold disabled:opacity-50";
export function SearchIdeas({
  title,
  active,
  en,
  busy,
  onDraft,
  publicTags = [],
  savedIdeas = [],
  updateIdeas,
  onDirty,
}: Props) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [evidence, setEvidence] = useState("");
  const [supportedOnly, setSupportedOnly] = useState(false);
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const fields = new Set(words([title, ...publicTags].join(" ")));
  const known = new Set([...fields, ...words(evidence)]);
  function supported(phrase: string, source = known) {
    const tokens = words(phrase);
    return tokens.length > 0 && tokens.every((token) => source.has(token));
  }
  async function persist(action: "save" | "remove", phrases: string[]) {
    if (!updateIdeas || busy || saving || !phrases.length) return;
    setSaving(true);
    const ok = await updateIdeas(action, phrases).catch(() => false);
    setSaving(false);
    setNotice(
      ok
        ? en
          ? "Saved list updated. No checks used."
          : "Список обновлён. Проверки не списаны."
        : en
          ? "Could not save. Check the 500 phrase limit and retry."
          : "Не удалось сохранить. Проверьте лимит в 500 фраз и попробуйте снова.",
    );
  }
  const [services, setServices] = useState("");
  const [niches, setNiches] = useState("");
  const [choice, setChoice] = useState<string[]>([]);
  const [group, setGroup] = useState<IdeaKind | "all">("all");
  const [copied, setCopied] = useState("");
  const [fallback, setFallback] = useState("");
  const { ideas, bases, qualifiers, problem, skipped } = useMemo(
    () => searchIdeas(title, services, niches, active),
    [title, services, niches, active],
  );
  const labels = {
    base: en ? "Main" : "Основные",
    combined: en ? "Combined" : "Комбинированные",
    candidate: en ? "From the title" : "Перспективные из названия",
  };
  const reasons = {
    base: en ? "Your service" : "Ваша услуга",
    combined: en ? "Service and niche" : "Услуга и ниша",
    candidate: en ? "Title contains" : "В названии",
  };
  const eligible = ideas.filter((i) => !supportedOnly || supported(i.phrase));
  const visible = eligible.filter((i) => group === "all" || i.kind === group);
  const picked = eligible
    .filter((i) => choice.includes(i.phrase))
    .map((i) => i.phrase);
  function edit(a: string, b: string) {
    setServices(a);
    setNiches(b);
    setGroup("all");
    const remain = searchIdeas(title, a, b, active)
      .ideas.filter((i) => choice.includes(i.phrase))
      .map((i) => i.phrase);
    select(remain, a, b);
  }
  function select(list: string[], a = services, b = niches) {
    setChoice(list);
    setCopied("");
    setFallback("");
    onDirty(Boolean(a.trim() || b.trim() || list.length || evidence.trim()));
  }
  async function copy() {
    const text = picked.join("\n");
    const ok = await copyText(text);
    setFallback(ok ? "" : text);
    setCopied(
      ok
        ? en
          ? "Copied"
          : "Скопировано"
        : en
          ? "Copy the list manually"
          : "Скопируйте список вручную",
    );
  }
  return (
    <details className="ym-hide-content min-w-0 rounded-2xl border border-blue-500/25 bg-blue-500/5 p-4 text-sm [overflow-wrap:anywhere]">
      <summary className="cursor-pointer font-bold">
        {en ? "Explore search phrases" : "Подобрать поисковые фразы"}
      </summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs leading-relaxed">
          {en
            ? "Use only services and niches shown in this project. Separate phrases with commas or new lines. Up to 200 combinations. Demand and rankings are unknown."
            : "Укажите только то, что есть в кейсе. Разделяйте фразы запятыми или переносами строк. Получится до 200 сочетаний. Спрос и позиции пока неизвестны."}
        </p>
        {updateIdeas && (
          <section className="space-y-2 rounded-xl border border-zinc-400/30 p-3">
            <h4 className="font-semibold">
              {en ? "Saved for this project" : "Отложено для кейса"} ·{" "}
              {savedIdeas.length}/500
            </h4>
            <p className="text-xs [overflow-wrap:anywhere]">
              {title} ·{" "}
              {en
                ? "Only in your account. Saving a phrase does not start tracking it."
                : "Только в вашем аккаунте. Отложенные фразы не запускают проверку."}
            </p>
            {savedIdeas.length > 0 && (
              <ul className="max-h-52 overflow-auto">
                {savedIdeas.map((phrase) => (
                  <li
                    className="flex flex-wrap items-center gap-2 border-t border-zinc-400/20 py-2 [overflow-wrap:anywhere]"
                    key={phrase}
                  >
                    <span className="min-w-0 flex-1">{phrase}</span>
                    {active.includes(phrase) ? (
                      <small>{en ? "Tracked" : "На проверке"}</small>
                    ) : (
                      <button
                        type="button"
                        className={button}
                        disabled={busy || saving}
                        onClick={() => onDraft([phrase])}
                      >
                        {en ? "To editor" : "В редактор"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={saving || busy}
                      className={button}
                      aria-label={
                        (en ? "Remove from saved" : "Убрать из отложенных") +
                        " " +
                        phrase
                      }
                      onClick={() => persist("remove", [phrase])}
                    >
                      {en ? "Remove" : "Убрать"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <span role="status" className="block text-xs">
              {notice}
            </span>
          </section>
        )}
        <label className="block text-xs font-semibold">
          {en
            ? "What the project shows (optional)"
            : "Что показано в кейсе (необязательно)"}
          <textarea
            className={controls + " mt-1 ym-disable-keys"}
            maxLength={2000}
            rows={2}
            placeholder={
              en
                ? "Coffee shop logo and packaging"
                : "Логотип и упаковка для кафе"
            }
            value={evidence}
            onChange={(e) => {
              setEvidence(e.target.value);
              if (supportedOnly) {
                const next = new Set([...fields, ...words(e.target.value)]);
                select(choice.filter((phrase) => supported(phrase, next)));
              }
              onDirty(
                Boolean(
                  e.target.value.trim() ||
                  services.trim() ||
                  niches.trim() ||
                  choice.length,
                ),
              );
            }}
          />
        </label>
        <p className="text-xs">
          {en
            ? "Use the description to judge relevance. Behance does not use it to match search terms."
            : "Описание помогает оценить смысл фразы. Behance не использует описание для поиска по словам."}
        </p>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={supportedOnly}
            onChange={(e) => {
              setSupportedOnly(e.target.checked);
              select([]);
            }}
          />
          {en
            ? "Only phrases whose words occur in the title, public tags or your description. Changing this filter clears the selection."
            : "Только фразы, все слова которых есть в названии, публичных тегах или вашем описании. Смена фильтра снимает выбор."}
        </label>
        {(services || niches || choice.length > 0) && (
          <button
            type="button"
            className="text-xs underline"
            onClick={() => {
              setServices("");
              setNiches("");
              setGroup("all");
              select([], "", "");
            }}
          >
            {en
              ? "Clear services, niches and selection"
              : "Очистить услуги, ниши и выбор"}
          </button>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <label className="min-w-0 text-xs font-semibold">
            {en ? "Services" : "Услуги"} · {bases.length}/10
            <textarea
              className={controls + " mt-1 ym-disable-keys"}
              rows={2}
              value={services}
              onChange={(e) => edit(e.target.value, niches)}
              placeholder={en ? "logo design, branding" : "логотип, айдентика"}
            />
          </label>
          <label className="min-w-0 text-xs font-semibold">
            {en ? "Niches" : "Ниши в родительном падеже"} · {qualifiers.length}
            /20
            <textarea
              className={controls + " mt-1 ym-disable-keys"}
              rows={2}
              value={niches}
              onChange={(e) => edit(services, e.target.value)}
              placeholder={en ? "cafe, restaurant" : "кафе, ресторана"}
            />
          </label>
        </div>
        {active.length > 0 && (
          <details>
            <summary className="cursor-pointer text-xs font-semibold">
              {en
                ? "Use tracked phrases as services"
                : "Взять за основу отслеживаемые фразы"}
            </summary>
            <div className="mt-2 flex max-h-40 flex-wrap gap-2 overflow-auto">
              {active.map((t) => (
                <button
                  type="button"
                  className={button + " [overflow-wrap:anywhere]"}
                  key={t}
                  disabled={bases.length >= 10 || bases.includes(t)}
                  onClick={() =>
                    edit(
                      [services.trim(), t].filter(Boolean).join("\n"),
                      niches,
                    )
                  }
                >
                  + {t}
                </button>
              ))}
            </div>
          </details>
        )}
        {problem ? (
          <p role="alert">
            {problem === "count"
              ? en
                ? "Use up to 10 services and 20 niches."
                : "Оставьте до 10 услуг и 20 ниш."
              : en
                ? "Start with a letter or digit. Use up to 120 characters, include letters and omit links."
                : "Начните с буквы или цифры. Нужны слова без ссылок, до 120 символов на фразу."}
          </p>
        ) : (
          <>
            <p className="text-xs">
              {en
                ? "Tracked phrases and duplicates excluded. Check every suggestion before use."
                : "Повторы и уже отслеживаемые фразы исключены. Оцените каждое предложение перед добавлением."}
              {skipped > 0 &&
                " " +
                  (en
                    ? `Skipped ${skipped} combinations due to length, repeated words or mixed scripts.`
                    : `Пропущено сочетаний — ${skipped}. Причины — разная письменность, повтор слов или длина.`)}
            </p>
            <div className="flex flex-wrap gap-2">
              {(["all", "base", "combined", "candidate"] as const).map((g) => (
                <button
                  type="button"
                  key={g}
                  aria-pressed={group === g}
                  onClick={() => setGroup(g)}
                  className={
                    button + (group === g ? " bg-blue-700 text-white" : "")
                  }
                >
                  {g === "all" ? (en ? "All" : "Все") : labels[g]} ·{" "}
                  {g === "all"
                    ? eligible.length
                    : eligible.filter((i) => i.kind === g).length}
                </button>
              ))}
            </div>
            {visible.length === 0 ? (
              <p className="text-xs">
                {en
                  ? "No new phrases here. Try a different group or enter a service and niche."
                  : "В этой группе нет новых фраз. Попробуйте другую группу или укажите услугу и нишу."}
              </p>
            ) : (
              <>
                <div className="max-h-72 overflow-y-auto rounded-xl bg-white dark:bg-zinc-900">
                  {visible.map(({ phrase, kind, source }) => (
                    <label
                      key={phrase}
                      className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-zinc-400/20 p-2"
                    >
                      <input
                        type="checkbox"
                        className="size-4 shrink-0"
                        aria-label={phrase}
                        checked={picked.includes(phrase)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...picked, phrase]
                              : picked.filter((t) => t !== phrase),
                          )
                        }
                      />
                      <span className="min-w-0">
                        <b>{phrase}</b>
                        <small className="block opacity-80">
                          {reasons[kind]} · {source} ·{" "}
                          {supported(phrase, fields)
                            ? en
                              ? "All words in the title or public tags"
                              : "Все слова есть в названии или публичных тегах"
                            : supported(phrase)
                              ? en
                                ? "Some words found only in your description"
                                : "Есть слова только из вашего описания"
                              : en
                                ? "Check relevance"
                                : "Проверьте соответствие"}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() =>
                    select([
                      ...new Set([...picked, ...visible.map((i) => i.phrase)]),
                    ])
                  }
                >
                  {en ? "Select visible group" : "Выбрать текущую группу"}
                </button>
              </>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {updateIdeas && (
                <button
                  type="button"
                  className={button}
                  disabled={busy || saving || !picked.length}
                  onClick={() => persist("save", picked)}
                >
                  {en ? "Save for later" : "Отложить"} · {picked.length}
                </button>
              )}
              <button
                type="button"
                className={button + " bg-blue-700 text-white"}
                disabled={!picked.length || busy}
                onClick={() => onDraft(picked)}
              >
                {en ? "Review in editor" : "В редактор"} · {picked.length}
              </button>
              <button
                type="button"
                className={button}
                disabled={!picked.length}
                onClick={copy}
              >
                {en ? "Copy for Excel" : "Скопировать столбцом"}
              </button>
              <button
                type="button"
                className={button}
                disabled={!picked.length}
                onClick={() => select([])}
              >
                {en ? "Clear selection" : "Снять выбор"}
              </button>
            </div>
            <p role="status" className="text-xs">
              {copied}
            </p>
            {fallback && (
              <textarea
                readOnly
                aria-label={en ? "Copy manually" : "Для копирования"}
                className={controls}
                value={fallback}
                onFocus={(e) => e.target.select()}
              />
            )}
          </>
        )}
        <p className="text-xs">
          {en
            ? "Editing is free. Copy your draft before leaving this project."
            : "Редактирование бесплатное. Перед выходом из проекта скопируйте черновик."}
        </p>
      </div>
    </details>
  );
}
