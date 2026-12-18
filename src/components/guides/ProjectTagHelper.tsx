import { useEffect, useId, useRef, useState } from "react";
import type { GuideTagDraft } from "../../context/caseWorkspace";
import { inspectTags } from "../../utils/projectAudit";
import { copyText } from "../../utils/clipboard";
import {
  BEHANCE_PROJECT_TAG_LIMIT,
  PROJECT_TAG_HELPER_MAX_CHARACTERS,
  PROJECT_TAG_HELPER_MAX_ITEMS,
  prepareProjectTags,
  type PreparedProjectTags,
  type ProjectTagDelimiter,
  type ProjectTagHelperError,
} from "../../utils/projectTagHelper";

export interface ProjectTagHelperProps {
  language: string;
  initialDraft?: GuideTagDraft | null;
  onEdit?: () => void;
  onAudit?: (draft: GuideTagDraft, example: boolean) => void;
  onAction?: (action: "prepare" | "copy") => void;
}

type Feedback = { kind: "ready" | "copying" | "copied" | "copy-failed" } | { kind: ProjectTagHelperError } | null;

export function ProjectTagHelper({ language, onAction, initialDraft, onEdit, onAudit }: ProjectTagHelperProps) {
  const en = language.toLowerCase().startsWith("en");
  const id = useId();
  const [input, setInput] = useState(initialDraft?.input ?? "");
  const [delimiter, setDelimiter] = useState<ProjectTagDelimiter>(initialDraft?.delimiter ?? "lines");
  const [result, setResult] = useState<PreparedProjectTags | null>(() => {
    const restored = initialDraft && prepareProjectTags(input, delimiter);
    return restored?.ok ? restored : null;
  });
  const [selected, setSelected] = useState<string[]>(initialDraft?.selected ?? []);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const revision = useRef(0);
  const mounted = useRef(true);
  const copyTask = useRef<symbol | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; copyTask.current = null; };
  }, []);

  const invalidate = () => {
    onEdit?.();
    setSelected([]);
    revision.current++;
    copyTask.current = null;
    setResult(null);
    setFeedback(null);
  };
  const example = input.trim().toLowerCase().replace(/\s*[,;\n]\s*/g, ",").replace(/\s+/g, " ") === "web design,landing page,web design";
  const notify = (action: "prepare" | "copy") => {
    if (example) return;
    try { void Promise.resolve(onAction?.(action)).catch(() => undefined); } catch { /* Optional reporting must not affect local actions. */ }
  };
  const prepare = () => {
    invalidate();
    const prepared = prepareProjectTags(input, delimiter);
    if (!prepared.ok) { setFeedback({ kind: prepared.error }); return; }
    setResult(prepared);
    if (prepared.tags.length <= BEHANCE_PROJECT_TAG_LIMIT) setSelected(prepared.tags);
    setFeedback({ kind: "ready" });
    notify("prepare");
  };
  const copy = async () => {
    if (!result || copyTask.current) return;
    const currentRevision = revision.current;
    const task = Symbol();
    copyTask.current = task;
    setFeedback({ kind: "copying" });
    let copied = false;
    try { copied = await copyText(result.tags.join("\n")); } catch { /* Keep the editable result available for manual copying. */ }
    if (!mounted.current || revision.current !== currentRevision || copyTask.current !== task) return;
    copyTask.current = null;
    setFeedback({ kind: copied ? "copied" : "copy-failed" });
    if (copied) notify("copy");
  };

  const messages = en ? {
    ready: `Prepared ${result?.tags.length ?? 0} tags. Review the result and changes below.`,
    copying: "Copying…",
    copied: "Copied. Each tag is on a separate line.",
    "copy-failed": "Could not copy. Select the result and copy it manually using your device's Copy command.",
    "too-long": `This helper accepts up to ${PROJECT_TAG_HELPER_MAX_CHARACTERS.toLocaleString("en-US")} characters at a time. Nothing was shortened. Prepare a smaller list.`,
    "too-many-items": `This helper accepts up to ${PROJECT_TAG_HELPER_MAX_ITEMS} items before cleanup, including empty ones. Nothing was shortened. Prepare a smaller list.`,
    empty: "Enter at least one non-empty tag using the selected separator.",
    "invalid-delimiter": "Choose one of the listed separators.",
  } : {
    ready: `Подготовлено тегов: ${result?.tags.length ?? 0}. Проверьте результат и список изменений ниже.`,
    copying: "Копирование…",
    copied: "Скопировано. Каждый тег — на отдельной строке.",
    "copy-failed": "Не удалось скопировать. Выделите результат и скопируйте его вручную командой «Копировать» на своём устройстве.",
    "too-long": `Технический предел помощника — ${PROJECT_TAG_HELPER_MAX_CHARACTERS.toLocaleString("ru-RU")} знаков за раз. Ничего не сокращено. Подготовьте список меньшего размера.`,
    "too-many-items": `Технический предел помощника — ${PROJECT_TAG_HELPER_MAX_ITEMS} элементов до очистки, включая пустые. Ничего не сокращено. Подготовьте список меньшего размера.`,
    empty: "Введите хотя бы один непустой тег с выбранным разделителем.",
    "invalid-delimiter": "Выберите один из предложенных разделителей.",
  };
  const fieldClass = "ym-disable-keys w-full min-w-0 rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900 dark:border-white/15 dark:bg-black/30 dark:text-zinc-100 focus:border-behance-blue focus:outline-none focus:ring-2 focus:ring-behance-blue/30";

  return <section id="tag-list-helper" aria-labelledby={`${id}-title`} className="ym-hide-content ym-disable-clickmap not-prose my-8 min-w-0 scroll-mt-24 space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-zinc-900 [overflow-wrap:anywhere] dark:border-white/10 dark:bg-white/5 dark:text-zinc-100 sm:p-6">
    <h2 id={`${id}-title`} className="text-xl font-black">{en ? "Prepare your tag list" : "Подготовить свой список тегов"}</h2>
    <p className="text-sm leading-relaxed">{en ? "Prepare tags you have already chosen: tidy whitespace, remove empty items and exact duplicates. Phrases and letter case are preserved. The list is processed in this page, without sending its contents to a server or saving them." : "Подготовьте уже выбранные теги: уберите лишние пробелы, пустые элементы и точные дубликаты. Фразы и регистр сохраняются. Список обрабатывается на этой странице, его содержимое не отправляется на сервер и не сохраняется."}</p>
    <div className="space-y-2">
      <label htmlFor={`${id}-input`} className="block text-sm font-bold">{en ? "Your original list" : "Исходный список"}</label>
      <textarea id={`${id}-input`} rows={5} value={input} onChange={event => { invalidate(); setInput(event.target.value); }} aria-describedby={`${id}-separator-hint ${id}-limits`} className={fieldClass} spellCheck={false} />
    </div>
    <div className="space-y-2">
      <label htmlFor={`${id}-delimiter`} className="block text-sm font-bold">{en ? "Items are separated by" : "Чем разделены теги"}</label>
      <select id={`${id}-delimiter`} value={delimiter} onChange={event => { invalidate(); setDelimiter(event.target.value as ProjectTagDelimiter); }} className={fieldClass} aria-describedby={`${id}-separator-hint`}>
        <option value="lines">{en ? "Line breaks only" : "Только переносы строк"}</option>
        <option value="commas">{en ? "Commas and line breaks" : "Запятые и переносы строк"}</option>
        <option value="semicolons">{en ? "Semicolons and line breaks" : "Точки с запятой и переносы строк"}</option>
      </select>
      <p id={`${id}-separator-hint`} className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{en ? "Spaces never separate tags: “brand identity” remains one phrase. With commas or semicolons selected, line breaks also separate items. If that punctuation is part of a phrase, choose line breaks only." : "Пробелы не разделяют теги: «brand identity» остаётся одной фразой. В режимах с запятой или точкой с запятой перенос строки тоже разделяет элементы. Если этот знак входит в саму фразу, выберите только переносы строк."}</p>
    </div>
    {onAudit && !input && <button type="button" className="text-sm underline underline-offset-2" onClick={() => {
      invalidate();
      setDelimiter("commas");
      setInput("web design, landing page, web design");
    }}>{en ? "Try a landing page example" : "Вставить пример для лендинга"}</button>}
    {example && <p className="text-sm">{en ? "Sample list. Replace it with your own to audit your project." : "Учебный список. Для аудита своего кейса замените его своими тегами."}</p>}
    <p id={`${id}-limits`} className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{en ? `Technical limits of this local helper: ${PROJECT_TAG_HELPER_MAX_CHARACTERS.toLocaleString("en-US")} characters and ${PROJECT_TAG_HELPER_MAX_ITEMS} items before cleanup. These are not Behance field limits. Larger input is rejected without shortening it.` : `Технические пределы этого помощника: ${PROJECT_TAG_HELPER_MAX_CHARACTERS.toLocaleString("ru-RU")} знаков и ${PROJECT_TAG_HELPER_MAX_ITEMS} элементов до очистки. Это не лимиты поля Behance. Большой список отклоняется целиком без сокращения.`}</p>
    <button type="button" onClick={prepare} className="w-full rounded-xl bg-behance-blue px-4 py-3 text-sm font-bold text-white hover:bg-behance-darkBlue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-behance-blue sm:w-auto">{en ? "Prepare list" : "Подготовить список"}</button>
    <p role="status" aria-live="polite" aria-atomic="true" className={`min-h-5 text-sm ${feedback?.kind === "copy-failed" || feedback?.kind === "too-long" || feedback?.kind === "too-many-items" || feedback?.kind === "empty" ? "text-amber-800 dark:text-amber-300" : "text-zinc-700 dark:text-zinc-200"}`}>{feedback ? messages[feedback.kind] : ""}</p>
    {result && <div className="space-y-4 border-t border-zinc-200 pt-4 dark:border-white/10">
      <p className="text-sm font-bold">{en ? `Items before cleanup: ${result.inputCount} → tags after cleanup: ${result.tags.length}.` : `Элементов до очистки: ${result.inputCount} → тегов после очистки: ${result.tags.length}.`}</p>
      <p className="text-xs leading-relaxed">{en ? `Empty items removed: ${result.emptyCount}. Exact duplicates removed: ${result.duplicateCount}. Kept tags with tidied whitespace: ${result.normalizedCount}.` : `Удалено пустых элементов: ${result.emptyCount}. Удалено точных дубликатов: ${result.duplicateCount}. Исправлены пробелы у оставленных тегов: ${result.normalizedCount}.`}</p>
      {result.caseVariants.length > 0 && <p className="text-sm text-amber-800 dark:text-amber-300">{en ? "Different letter case was preserved. Review these variants yourself: " : "Варианты с разным регистром сохранены отдельно. Проверьте их самостоятельно: "}{result.caseVariants.map(group => group.map(tag => JSON.stringify(tag)).join(" / ")).join("; ")}</p>}
      {result.tags.length > BEHANCE_PROJECT_TAG_LIMIT && <p className="text-sm text-amber-800 dark:text-amber-300">{en ? `The result contains ${result.tags.length} tags. Behance accepts up to ${BEHANCE_PROJECT_TAG_LIMIT} Project Tags: choose which to keep yourself. Nothing was removed to meet that limit.` : `В результате ${result.tags.length} тегов. В Behance можно добавить до ${BEHANCE_PROJECT_TAG_LIMIT} Project Tags: выберите подходящие самостоятельно. Ради этого лимита ничего не удалено.`}</p>}
      {result.changes.length > 0 ? <details className="text-sm" open>
        <summary className="cursor-pointer font-bold">{en ? "What changed" : "Что изменилось"}</summary>
        <ul className="mt-2 max-h-48 space-y-2 overflow-auto rounded-lg bg-white p-3 dark:bg-black/20" tabIndex={0} aria-label={en ? "Changes to individual items" : "Изменения отдельных элементов"}>
          {result.changes.map((change, index) => <li key={index} className="break-words text-xs leading-relaxed">
            <span>{en ? `Item ${change.item}: ` : `Элемент ${change.item}: `}</span><code className="whitespace-pre-wrap">{JSON.stringify(change.before)}</code><span> → </span>
            {change.kind === "whitespace" ? <code>{JSON.stringify(change.after)}</code> : change.kind === "empty" ? <span>{en ? "empty item removed" : "пустой элемент удалён"}</span> : <span>{en ? "exact duplicate removed; matches " : "точный дубликат удалён; совпадает с "}<code>{JSON.stringify(change.duplicateOf)}</code></span>}
          </li>)}
        </ul>
      </details> : <p className="text-sm">{en ? "No formatting changes or removals were needed." : "Исправлять форматирование и удалять элементы не потребовалось."}</p>}
      <label htmlFor={`${id}-result`} className="block text-sm font-bold">{en ? "Prepared tags, one per line" : "Результат: один тег на строке"}</label>
      <textarea id={`${id}-result`} readOnly rows={5} value={result.tags.join("\n")} className={fieldClass} spellCheck={false} />
      <button type="button" onClick={() => { void copy(); }} disabled={feedback?.kind === "copying"} className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm font-bold hover:bg-zinc-100 disabled:opacity-50 dark:border-white/20 dark:bg-white/10 dark:hover:bg-white/15 sm:w-auto">{feedback?.kind === "copying" ? messages.copying : en ? "Copy result" : "Скопировать результат"}</button>
      {onAudit && <AuditSelection tags={result.tags} selected={selected} en={en}
        change={next => { onEdit?.(); setSelected(next); }}
        transfer={() => onAudit({ input, delimiter, selected }, example)} />}
    </div>}
    <p className="text-sm leading-relaxed">{en ? "You can check the selected phrases on your own project in BeRanked. Cleaning the list does not assess relevance or positions. " : "Подборку можно проверить на своём проекте в BeRanked. Очистка не оценивает релевантность или позиции. "}<a href="/demo" className="text-behance-blue underline underline-offset-2 dark:text-blue-300">{en ? "View the educational demo" : "Посмотреть учебное демо"}</a></p>
    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300"><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer" className="text-behance-blue underline underline-offset-2 dark:text-blue-300">{en ? "Behance allows up to 10 Project Tags." : "Behance позволяет добавить до 10 Project Tags."}</a>{en ? " Search phrases monitored in BeRanked are a separate set with their own plan rules. This helper formats your list; it does not choose relevant tags, translate phrases, check search positions or edit a Behance project." : " Наблюдаемые поисковые фразы в BeRanked — отдельный набор со своими условиями тарифа. Помощник только форматирует список: он не выбирает релевантные теги, не переводит фразы, не проверяет позиции и не редактирует проект Behance."}</p>
  </section>;
}

function AuditSelection({ tags, selected, en, change, transfer }: {
  tags: string[];
  selected: string[];
  en: boolean;
  change: (next: string[]) => void;
  transfer: () => void;
}) {
  const hint = useId();
  const limit = BEHANCE_PROJECT_TAG_LIMIT;
  // The audit also interprets commas, semicolons and leading hashes.
  // Never send a different set of phrases than the reader approved.
  const parsed = inspectTags(selected.join("\n"));
  const conflict = parsed.overflow || parsed.tags.length !== selected.length ||
    parsed.duplicates.length > 0 || parsed.tags.some((tag, i) => tag !== selected[i]?.normalize("NFC"));
  const warning = parsed.duplicates.length
    ? en ? "Uncheck repeated tags. The audit ignores letter case." : "Снимите отметки с повторов. Аудит не различает регистр."
    : en ? "The audit would change these tags. Check commas, semicolons and leading # in the original list, then prepare it again."
      : "Аудит изменит эти теги. Проверьте запятые, точки с запятой и # в начале фраз в исходном списке. Подготовьте его заново.";
  return <fieldset className="min-w-0 space-y-3 border-t border-zinc-200 pt-3 dark:border-white/10">
    <legend className="pr-3 text-base font-bold">{en ? "Tags for the case audit" : "Теги для аудита кейса"}</legend>
    <p className="text-sm">{en
      ? "Select up to 10 tags. Add your title and description in the audit and compare two checks for free. The list stays in this tab until you reload or leave the site."
      : "Выберите до 10 тегов. В аудите добавьте название и описание, затем бесплатно сравните две проверки. Список останется в этой вкладке до перезагрузки или ухода с сайта."}</p>
    <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto p-1">
      {tags.map(tag => {
        const checked = selected.includes(tag);
        return <label key={tag} className={`inline-flex min-w-0 min-h-11 items-center gap-2 rounded-lg border px-3 text-sm focus-within:ring-2 focus-within:ring-blue-500 ${checked ? "bg-blue-50 border-blue-500 dark:bg-blue-950" : "border-zinc-300 dark:border-zinc-600"}`}>
          <input type="checkbox" className="shrink-0" checked={checked} disabled={!checked && selected.length >= limit}
            onChange={() => change(tags.filter(t => t === tag ? !checked : selected.includes(t)))} />
          <span className="min-w-0 whitespace-pre-wrap">{tag}</span>
        </label>;
      })}
    </div>
    <p id={hint} aria-live="polite" className="text-sm">
      {en ? "Selected" : "Выбрано"} {selected.length} / {limit}.{" "}
      {conflict ? warning : selected.length === limit && tags.length > limit
        ? en ? "Uncheck one to switch tags." : "Чтобы заменить тег, снимите с него отметку."
        : en ? "Copy result still copies the full list." : "Кнопка «Скопировать результат» копирует весь список."}
    </p>
    <button type="button" onClick={transfer} aria-describedby={hint}
      disabled={!selected.length || selected.length > limit || conflict}
      className="w-full rounded-xl bg-behance-blue px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">
      {en ? "Send tags to audit" : "Перенести теги в аудит"}
    </button>
  </fieldset>;
}
