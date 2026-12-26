import { AnalyticsConsent } from "../components/AnalyticsConsent";
import { outputText } from "../utils/caseDescription";
import { useAuditTransfer } from "../context/useAuditTransfer";
import { memo, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { useContext } from "react";
import { useLocation } from "react-router-dom";
import { ToolHeader } from "../components/ToolHeader";
import { Icon, type ToolIconName } from "../components/toolIcons";
import { tagTextLimit as MAX_TEXT } from "../utils/caseDescription";
import { CaseWorkspace } from "../context/caseWorkspace";
import type { TagResult as Result } from "../context/caseReview";
import { directions, explainTag } from "../data/tagGenerator";
import { useAuth } from "../hooks/useAuth";
import {
  recordCtaClick, recordTagGeneratorAction, TAG_GENERATOR_PATH, TAG_HELPER_PATH,
  type TagGeneratorAction, type GeneratorMode,
} from "../services/acquisition";
import { recordPickerStep } from "../services/pickerSteps";
import { copyText } from "../utils/clipboard";
import { BEHANCE_PROJECT_TAG_LIMIT as LIMIT } from "../utils/projectTagHelper";
import { downloadTagJournal } from "../utils/tagGeneratorCsv";
import { describeProject } from "../utils/describeProject";
import { TagIllustration, EmptyTagsIllustration } from "../components/TagIllustrations";
import "../styles/tag-generator.css";

const keyOf = (value: string) => value.normalize("NFC").toLowerCase();
type Feedback = "duplicate" | "limit" | "empty" | "copied" | "manual" | "download" | "failed" | "pending";



const workTypes = [
  ["Сайт", "Website"], ["Логотип", "Logo"], ["Упаковка", "Packaging"],
  ["Мобильное приложение", "Mobile app"], ["Айдентика", "Brand identity"],
  ["Иллюстрация", "Illustration"], ["Плакат", "Poster"], ["Интерьер", "Interior"],
] as const;

const examples = [
  { icon: "ui-ux-design", ru: "Приложение", en: "Banking app",
    guide: { slug: "ui-ux-design", ru: "Теги для UI/UX", en: "UI/UX tags" },
    focus: ["mobile banking", "data visualization"],
    why: { ru: "Первый тег описывает мобильный банк, второй выделяет графики расходов как пример визуализации данных.",
      en: "The first tag identifies the type of app. The second highlights how the charts show spending." },
    text: { ru: "Мобильное приложение для банка на iOS. Тёмная тема, графики расходов и переводы. Дизайн в Figma.",
      en: "A mobile banking app for iOS. Dark mode, spending charts and money transfers. Designed in Figma." } },
  { icon: "cup", ru: "Кофейня", en: "Café",
    guide: { slug: "branding-identity", ru: "Теги для айдентики", en: "Brand identity tags" },
    focus: ["cafe branding", "coffee packaging"],
    why: { ru: "Меню и вывеска раскрывают фирменный стиль кофейни. Для дизайна пачки кофе подходит отдельный тег.",
      en: "The menu and signage show the café’s visual identity. The coffee bag design deserves its own tag." },
    text: { ru: "Айдентика кофейни. Логотип, меню, вывеска и упаковка кофе.",
      en: "Brand identity for a coffee shop. A logo, menu, signage and coffee packaging." } },
  { icon: "web-design-landing", ru: "Магазин", en: "Online store",
    guide: { slug: "web-design-landing", ru: "Теги для веб-дизайна", en: "Web design tags" },
    focus: ["product page", "checkout design"],
    why: { ru: "В работе видны два этапа покупки. На карточке покупатель выбирает товар, а затем оформляет заказ.",
      en: "These tags cover two steps in the shopping journey, from choosing an item on its product page to placing the order." },
    text: { ru: "Интернет-магазин одежды с адаптивной вёрсткой, карточками товаров и оформлением заказа.",
      en: "Responsive fashion e-commerce website with product pages and checkout." } },
] as const;

const TagExamples = memo(function TagExamples({ lang }: { lang: "ru" | "en" }) {
  const en = lang === "en";
  return (
    <section id="tg-case-examples" className="tg-cases" aria-labelledby="tg-case-heading">
      <h2 id="tg-case-heading">{en ? "Behance tag examples" : "Примеры подбора тегов для Behance"}</h2>
      <div className="tg-case-grid">
        {examples.map(item => {
          const text = item.text[lang];
          const matches = describeProject(text).tags.slice(0, LIMIT)
            .filter(({ tag }) => item.focus.some(phrase => phrase === tag));
          return (
            <article key={item.en}>
              <h3><Icon name={item.icon} />{item[lang]}</h3>
              <p>{text}</p>
              <ul aria-label={en ? "Two suggested tags" : "Два тега из подборки"}>
                {matches.map(({ tag }) => <li key={tag} lang="en">{tag}</li>)}
              </ul>
              <div>
                <p className="tg-case-reason">{item.why[lang]}</p>
                <Link to={"/tags/" + item.guide.slug} target="_blank" rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center font-semibold text-blue-700 underline underline-offset-4 dark:text-blue-300">
                  {item.guide[lang]} ↗
                  <span className="sr-only">{en ? " (opens in a new tab)" : " (в новой вкладке)"}</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
});

export function TagGeneratorPage() {
  const toAudit=useAuditTransfer();
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const lang = en ? "en" : "ru";
  const { isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const workspace = useContext(CaseWorkspace);
  const { tagDraft, keepTagDraft } = workspace.review;
  const [manualMode, setManualMode] = useState(tagDraft?.manual ?? (params.has("niche") || params.get("mode") === "manual"));
  const [slug, setSlug] = useState(tagDraft?.manual ? tagDraft.slug : params.get("niche"));
  const direction = directions.find(item => item.slug === slug) ?? directions[0];
  const [type, setType] = useState(tagDraft?.manual ? tagDraft.type : 0);
  const project = direction.projects[type];
  const blank = manualMode && slug === "custom";
  const id = blank ? "custom" : direction.slug + ":" + type;
  const [drafts, setDrafts] = useState<Record<string, string[]>>(() =>
    tagDraft?.manual && tagDraft.selected ? { [id]: tagDraft.selected } : {});
  const { state } = useLocation();
  const incoming = typeof state?.caseDescriptionKey === "string" ? workspace.description
    : typeof state?.caseTitleKey === "string" ? workspace.title : null;
  const [description, setDescription] = useState(() => tagDraft && !tagDraft.manual ? tagDraft.description : incoming?.text ?? "");
  const [result, setResult] = useState<Result | undefined>(() => tagDraft && !tagDraft.manual ? tagDraft.result : undefined);
  const [previous, setPrevious] = useState<Result>();
  const [error, setError] = useState<"empty" | "unknown" | "link" | "failed">();
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Feedback>();
  const customInput = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!incoming || tagDraft) return;
    editor.current?.focus({ preventScroll: true });
    editor.current?.scrollIntoView?.({ block: "center" });
  }, [incoming, tagDraft]);
  const revision = useRef(0);
  const stale = !manualMode && result && result.description !== description.trim();
  const tags = manualMode
    ? drafts[id] ?? (blank ? [] : [...project.base, ...project.details.slice(0, 3).map(([tag]) => tag)])
    : result?.selected ?? [];
  const list = tags.join(", ");
  const has = (tag: string) => tags.some(value => keyOf(value) === keyOf(tag));
  const alternatives = manualMode
    ? blank ? [] : project.base.filter(tag => !has(tag))
    : result?.tags.map(item => item.tag).filter(tag => !has(tag)) ?? [];
  const niche = manualMode ? (blank ? undefined : direction) : directions.find(item => item.slug === result?.niche);
  const suggested = !manualMode && result?.type !== undefined ? niche?.projects[result.type] : undefined;
  const hasResult = manualMode || !!result;
  const changedSelection = manualMode ? !!drafts[id] : result && list !== result.tags.slice(0, LIMIT).map(item => item.tag).join(", ");
  const tagsOnly = en ? "Send tags to audit" : "Перенести теги в аудит";
  const source = !manualMode && incoming?.text === result?.description ? incoming : null;

  function sendToAudit(includeText: boolean) {
    if (!tags.length || stale || (!manualMode && !result)) return;
    if (manualMode) keepTagDraft({ manual: true, slug: blank ? "custom" : direction.slug, type, selected: drafts[id] });
    else if (result) keepTagDraft({ manual: false, description, result });

    const offer = {
      tags: list,
      example: manualMode ? !changedSelection : !!source?.example || result?.mode === "example",
    };
    if (!includeText || manualMode || !result) return toAudit(offer);
    if (source && "draft" in source) {
      const title = source.draft.facts.title;
      return toAudit({ ...offer, ...(title ? { title } : {}), description: outputText(source.draft) });
    }
    if (source) return toAudit({ ...offer, title: source.text });
    toAudit({ ...offer, description: result.description });
  }

  function observe(action: TagGeneratorAction, mode: GeneratorMode = manualMode ? "manual" : result?.mode ?? "description") {
    void recordTagGeneratorAction(TAG_GENERATOR_PATH, action, mode).catch(() => undefined);
  }

  function clearFeedback() {
    revision.current++;
    setStatus(undefined);
  }
  function change(newTags: string[]) {
    clearFeedback();
    if (manualMode) setDrafts({ ...drafts, [id]: newTags });
    else if (result) setResult({ ...result, selected: newTags });
    observe("edit");
  }
  function remove(tag: string) {
    change(tags.filter(value => keyOf(value) !== keyOf(tag)));
  }
  function add(raw: string, manual = false) {
    const next = new Map(tags.map(tag => [keyOf(tag), tag]));
    let duplicate = false;
    for (const piece of raw.split(/[,;\r\n]/)) {
      const phrase = piece.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim().replace(/^#+\s*/, "");
      if (!phrase || !phrase.replace(/[\p{Cf}\p{Cc}\p{Default_Ignorable_Code_Point}\s]/gu, "")) continue;
      if (next.has(keyOf(phrase))) duplicate = true;
      else next.set(keyOf(phrase), phrase);
    }
    clearFeedback();
    if (next.size > LIMIT) return setStatus("limit");
    if (next.size === tags.length) return setStatus(duplicate ? "duplicate" : "empty");
    change([...next.values()]);
    if (manual) setInput("");
    if (duplicate) setStatus("duplicate");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    add(input, true);
  }
  async function copy() {
    if (stale || !tags.length) return;
    const version = ++revision.current;
    const mode = manualMode ? "manual" : result?.mode ?? "description";
    recordPickerStep("copy_request", mode);
    setStatus("pending");
    const ok = await copyText(list);
    if (ok) observe("copy", mode);
    else recordPickerStep("copy_failed", mode);
    if (revision.current === version) setStatus(ok ? "copied" : "manual");
  }
  const feedback = {
    duplicate: en ? "Repeated tags were skipped." : "Повторяющиеся теги пропущены.",
    limit: en ? "Up to 10 tags. Remove a tag or add fewer at once." : "Можно выбрать до 10 тегов. Уберите лишние или добавьте меньше за раз.",
    empty: en ? "Type a tag first." : "Сначала введите тег.",
    copied: en ? "Tags copied" : "Теги скопированы",
    manual: en ? "Select and copy the list manually." : "Выделите список и скопируйте вручную.",
    download: en ? "CSV download requested." : "Запрошено скачивание CSV.",
    failed: en ? "Could not download. Try copying the tags instead." : "Скачать не удалось. Попробуйте скопировать теги.",
    pending: en ? "Copying…" : "Копирование…",
  };


  function switchMode(manual: boolean) {
    if (manualMode === manual) return;
    clearFeedback();
    setInput("");
    setManualMode(manual);
  }

  function reveal(target: "list" | "custom") {
    const mobile = window.matchMedia?.("(max-width: 820px)").matches;
    if (mobile) editor.current?.blur();
    window.requestAnimationFrame(() => {
      const field = target === "custom" ? customInput.current : output.current;
      field?.focus({ preventScroll: true });
      if (mobile || target === "custom") {
        field?.scrollIntoView?.({ block: target === "custom" ? "center" : "start" });
      }
    });
  }

  function startBlank() {
    recordPickerStep("blank", "manual");
    if (manualMode && !blank) { clearFeedback(); setInput(""); }
    switchMode(true);
    setSlug("custom");
    setType(0);
    reveal("custom");
  }

  function exampleText(text: string) {
    return (incoming?.example && incoming.text === text) ||
      examples.some(e => e.text.ru === text || e.text.en === text);
  }

  function generate(raw: string) {
    const text = raw.trim();
    const mode = exampleText(text) ? "example" : "description";
    clearFeedback();
    recordPickerStep("submit", mode);
    function reject(reason: "empty" | "unmatched" | "link" | "failed") {
      recordPickerStep(reason, mode);
      setError(reason === "unmatched" ? "unknown" : reason);
      if (window.matchMedia?.("(max-width: 820px)").matches) {
        editor.current?.blur();
        window.requestAnimationFrame(() => {
          const message = document.getElementById("tg-error");
          message?.focus({ preventScroll: true });
          message?.scrollIntoView?.({ block: "center" });
        });
      } else editor.current?.focus();
    }
    if (!text) return reject("empty");
    if (text.split(/\s+/).every(word => /^(?:https?:\/\/|www\.|behance\.net\/)\S+/i.test(word))) return reject("link");
    let matches;
    try {
      matches = describeProject(text);
    } catch {
      return reject("failed");
    }
    if (!matches.tags.length) return reject("unmatched");
    const selected = matches.tags.slice(0, LIMIT).map(item => item.tag);
    if (result && (result.description !== text || list !== selected.join(", "))) setPrevious(result);
    setResult({ ...matches, description: text, selected, mode });
    setInput("");
    setError(undefined);
    recordPickerStep("result", mode);
    reveal("list");
  }

  const showChoices = (!description.trim() || !!error) && error !== "failed";
  const prompt = {
    empty: en ? "Describe your project or choose a type of work." : "Опишите проект или выберите вид работы.",
    unknown: en ? "No matches yet. Choose what you made to refine your description." : "Не удалось подобрать теги. Уточните, что вы сделали, одним нажатием.",
    link: en ? "Links are not opened. Describe what you designed or choose a type of work." : "Подборщик не открывает ссылки. Опишите работу или выберите её вид.",
    failed: en ? "Matching failed. Try again or build your own list." : "Произошла ошибка подбора. Повторите попытку или соберите список вручную.",
  };

  function reset() {
    if (tagDraft?.manual ? manualMode && tagDraft.slug === (blank ? "custom" : direction.slug) && tagDraft.type === type : !manualMode) {
      keepTagDraft();
    }
    clearFeedback();
    setInput("");
    if (manualMode) {
      const resetDrafts = { ...drafts };
      delete resetDrafts[id];
      setDrafts(resetDrafts);
    } else if (result) {
      setResult({ ...result, selected: result.tags.slice(0, LIMIT).map(item => item.tag) });
    }
  }
  function restore() {
    if (!previous) return;
    clearFeedback();
    setResult(previous);
    setDescription(previous.description);
    setPrevious(result);
    setError(undefined);
    setInput("");
  }

  return (
    <div className="tg-page" lang={lang}>
      <ToolHeader en={en} />
      <main className="tg-width">
        <div className="tg-intro">
          <div>
            <h1>{en ? <><span>Behance</span> tag generator</> : <>Подбор тегов для <span>Behance</span></>}</h1>
            <p>{en ? "Get up to 10 English tags for your project. Free, no sign-up."
              : "Соберите до 10 тегов на английском. Бесплатно и без регистрации."}</p>
          </div>
          <TagIllustration />
        </div>
        <div id="tg-editor" className="tg-panels ym-hide-content ym-disable-clickmap">
          <section className="tg-card tg-editor" aria-label={en ? "Your project" : "Ваш проект"}>
            <div className="tg-switch" role="group" aria-label={en ? "Selection method" : "Способ подбора"}>
              <button aria-pressed={!manualMode} onClick={() => switchMode(false)}>
                <Icon name="spark" />{en ? "From description" : "По описанию"}
              </button>
              <button aria-pressed={manualMode} onClick={() => switchMode(true)}>
                <Icon name="sliders" />{en ? "Manual" : "Вручную"}
              </button>
            </div>
            {manualMode ? <div className="tg-manual">
            <div className="tg-directions" role="group" aria-label={en ? "Discipline" : "Направление"}>
              {directions.map(item => (
                <button key={item.slug} aria-pressed={!blank && item === direction} onClick={() => {
                  if (!blank && item === direction) return;
                  setSlug(item.slug); setType(0); setInput(""); clearFeedback();
                  observe("edit");
                }}>
                  <Icon name={item.slug as ToolIconName} />{item[lang]}
                </button>
              ))}
              <button type="button" aria-pressed={blank} onClick={startBlank}>
                <Icon name="plus"/>{en ? "Own list" : "Свой список"}
              </button>
            </div>
            {blank ? <p className="tg-hint">{en ? "Enter your tags in the list, separated by commas." : "Впишите свои теги через запятую в поле под списком."}</p> : <>
            <label className="tg-field-label" htmlFor="tg-type">{en ? "Project type" : "Тип проекта"}</label>
            <div className="tg-select"><select id="tg-type" value={type} onChange={event => {
              const nextType = Number(event.target.value);
              if (nextType === type) return;
              setType(nextType); setInput(""); clearFeedback();
              observe("edit");
            }}>
              {direction.projects.map((p, index) => <option key={p.en} value={index}>{p[lang]}</option>)}
            </select><Icon name="down" /></div>
            <h3 className="tg-field-label" id="tg-what">{en ? "What's in your case study?" : "Что показано в кейсе?"}</h3>
            <p className="tg-hint">
              {!drafts[id] && (en ? "Three examples are selected. " : "Для примера выбраны три детали. ")}
              {en ? "Keep only what you show." : "Оставьте только то, что видно в работе."}
            </p>
            <div className="tg-wrap tg-details" role="group" aria-labelledby="tg-what">
              {project.details.map(([tag, ruLabel, enLabel]) => (
                <button key={tag} aria-pressed={has(tag)} onClick={() => has(tag) ? remove(tag) : add(tag)}>
                  <Icon name={has(tag) ? "check" : "plus"} />{en ? enLabel : ruLabel}
                </button>
              ))}
            </div>
            </>}
              <a className="tg-jump" href="#tg-result">{en ? "View tags" : "К списку тегов"} ({tags.length}) ↓</a>
            </div> : <form className="tg-description ym-disable-submit" onSubmit={e => {
              e.preventDefault(); generate(description);
            }}>
              {incoming && state?.caseDescriptionKey && <p className="tg-hint">{en ? "Check your description before generating tags." : "Описание перенесено. Проверьте текст перед подбором тегов."}</p>}
              {incoming && state?.caseTitleKey && <p className="tg-hint">{en
                ? "Your title is here. Add any details that appear in the case before generating tags."
                : "Название перенесено. Допишите детали кейса перед подбором тегов."}</p>}
              <div className="tg-row">
                <label htmlFor="tg-description">{en ? "Project description" : "Описание проекта"}</label>
                {description && <button type="button" className="tg-link" onClick={() => {
                  if (!tagDraft?.manual) keepTagDraft();
                  setDescription(""); setError(undefined); clearFeedback(); editor.current?.focus();
                }}>{en ? "Clear" : "Очистить"}</button>}
              </div>
              <div className="tg-textbox" data-invalid={!!error}>
                <textarea id="tg-description" ref={editor} className="ym-disable-keys" autoComplete="off" spellCheck={false}
                  rows={3} maxLength={MAX_TEXT} placeholder={en
                    ? "Try “café website” or “coffee packaging”. Describe your work in a few words."
                    : "Например, «сайт кофейни» или «упаковка кофе». Хватит пары слов."}
                  aria-invalid={!!error && error !== "failed"} aria-describedby={error ? "tg-error" : "tg-privacy"}
                  value={description} onChange={e => {
                    if ((!description.trim() || exampleText(description.trim())) && e.target.value.trim()) recordPickerStep("started", "description");
                    setDescription(e.target.value.slice(0, MAX_TEXT)); setError(undefined); clearFeedback();
                  }} onKeyDown={e => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault(); generate(description);
                    }
                  }} />
                <div className="tg-row">
                  <span>{en ? "English or Russian" : "На русском или английском"}</span>
                  <span>{description.length} / {MAX_TEXT}</span>
                </div>
              </div>
              {error && <p id="tg-error" tabIndex={-1} className="tg-error" role="alert">{prompt[error]}</p>}
              <button className="tg-primary" type="submit">
                <Icon name="spark"/>{en ? "Generate tags" : "Подобрать теги"}
              </button>
              {showChoices && <div className="tg-choices">
                <p id="tg-kind">{en ? "Or choose what you designed" : "Или выберите, что вы сделали"}</p>
                <div className="tg-wrap" role="group" aria-labelledby="tg-kind">
                  {workTypes.map(([ru, english]) => {
                    const kind = en ? english : ru;
                    const next = description.trim() ? kind + ". " + description.trim() : kind;
                    return <button type="button" key={english} disabled={next.length > MAX_TEXT} onClick={() => {
                      recordPickerStep("quick", "description");
                      setDescription(next);
                      generate(next);
                    }}>{kind}</button>;
                  })}
                </div>
                {description.trim().length > MAX_TEXT - 22 && <p>{en ? "Shorten the text to add a work type." : "Сократите текст, чтобы добавить вид работы."}</p>}
              </div>}
              {error && <button className="tg-link tg-own" type="button" onClick={startBlank}>
                {en ? "Enter my own tags" : "Ввести свои теги"} <Icon name="arrow"/>
              </button>}
              {(!description.trim() || exampleText(description.trim())) && <div className="tg-examples">
                <span>{en ? "Examples" : "Примеры"}</span>
                {examples.map(item => <button key={item.en} type="button" onClick={() => {
                  setDescription(item.text[lang]); generate(item.text[lang]);
                }}><Icon name={item.icon}/>{item[lang]}</button>)}
              </div>}
              <p id="tg-privacy"><Icon name={previous ? "undo" : "lock"}/>{previous
                ? en ? "Your previous set is available until you reload or leave." : "Прошлый набор доступен до обновления или закрытия страницы."
                : en ? "Your description stays in this browser" : "Описание остаётся в вашем браузере"}</p>
            </form>}
            {suggested && !stale && <details className="tg-refine">
              <summary>{en ? "Refine the selection" : "Уточнить детали проекта"}<Icon name="down" /></summary>
              <p>{suggested[lang]}. {en ? "Select only the details you show in your project." : "Отметьте только то, что видно в кейсе."}</p>
              <div className="tg-wrap tg-details">
                {suggested.details.map(([tag, ruLabel, enLabel]) => (
                  <button key={tag} aria-pressed={has(tag)} disabled={!has(tag) && tags.length >= LIMIT}
                    onClick={() => has(tag) ? remove(tag) : add(tag)}>
                    <Icon name={has(tag) ? "check" : "plus"} />{en ? enLabel : ruLabel}
                  </button>
                ))}
              </div>
              {tags.length >= LIMIT && <p>{en ? "Remove a tag to add another." : "Уберите один тег, чтобы добавить другой."}</p>}
              <a className="tg-jump" href="#tg-result">{en ? "View tags" : "К списку тегов"} ({tags.length}) ↓</a>
            </details>}
          </section>
          <section className="tg-card tg-result" id="tg-result" ref={output} tabIndex={-1} aria-labelledby="tg-result-title">
            <div className="tg-row">
              <h2 id="tg-result-title">{en ? "Your tags" : "Ваши теги"}</h2>
              <div className="tg-score">
                {previous && !manualMode && <button className="tg-link" onClick={restore}><Icon name="undo"/>{en ? "Previous set" : "Прошлый набор"}</button>}
                <span className="tg-count" aria-live="polite"><b>{tags.length}</b> / {LIMIT}</span>
              </div>
            </div>
            <div className="tg-meter" aria-hidden="true">{Array.from({ length: LIMIT }, (_, i) =>
              <i key={i} className={i < tags.length ? "filled" : ""} />)}</div>
            {!hasResult ? <div className="tg-empty">
              <EmptyTagsIllustration />
              <h3>{en ? "Your tags will appear here" : "Здесь появятся теги"}</h3>
              <p>{en ? "Describe your project or pick an example to try it out." : "Опишите проект или выберите пример, чтобы увидеть подборку."}</p>
            </div> : <>
              {!manualMode && !stale && result?.mode === "example" && <p className="tg-hint">
                {en ? "Sample tags. Change the description to match your own project." : "Это пример. Замените описание на своё и повторите подбор."}
              </p>}
              {stale && <p role="status" className="tg-stale">{en
                ? "These tags are from the previous description. Generate again to update them."
                : "Это теги из прошлого описания. Нажмите «Подобрать теги», чтобы обновить их."}</p>}
              <div className="tg-wrap tg-tags">
                {tags.map(tag => <button key={tag} aria-label={(en ? "Remove " : "Удалить ") + tag} onClick={() => remove(tag)}>
                  <span>{tag}</span><Icon name="cross" /></button>)}
                {!tags.length && !blank && <p>{en ? "Add a tag or reset your selection." : "Добавьте тег или верните исходный набор."}</p>}
              </div>
              <form className="tg-add ym-disable-submit" onSubmit={submit}>
                <input ref={customInput} aria-label={en ? "Custom tag" : "Свой тег"} placeholder={en ? "Add your tags, separated by commas" : "Свои теги через запятую"}
                  autoComplete="off" className="ym-disable-keys" spellCheck={false}
                  onPaste={event => {
                    const text = event.clipboardData.getData("text");
                    if (!/[\r\n]/.test(text)) return;
                    event.preventDefault();
                    const { selectionStart, selectionEnd } = event.currentTarget;
                    setInput(input.slice(0, selectionStart ?? input.length) + text.replace(/[\r\n]+/g, ", ") + input.slice(selectionEnd ?? input.length));
                    clearFeedback();
                  }}
                  value={input} onChange={event => { setInput(event.target.value); clearFeedback(); }} />
                <button aria-label={en ? "Add" : "Добавить"}><Icon name="plus" /></button>
              </form>
              <div className="tg-row tg-note">
                <span role="status">{status ? feedback[status] : tags.length === LIMIT
                  ? en ? "Remove a tag to add another." : "Уберите один тег, чтобы добавить другой."
                  : en ? "Click a tag to remove it." : "Нажмите на тег, чтобы убрать его."}</span>
                <button className="tg-link" disabled={!changedSelection && !input} onClick={reset}>
                  {en ? "Reset" : "Сбросить"}</button>
              </div>
              {alternatives.length > 0 && <div className="tg-extra tg-wrap">
                <span>{en ? "More options" : "Ещё варианты"}</span>
                {alternatives.map(tag => <button key={tag} onClick={() => add(tag)}><Icon name="plus"/>{tag}</button>)}
              </div>}
              {status === "manual" && <textarea aria-label={en ? "Tag list" : "Список тегов"} className="tg-fallback ym-disable-keys"
                spellCheck={false} readOnly value={list} onFocus={e => e.currentTarget.select()} />}
            </>}
            <div className="tg-actions">
              <button className="tg-copy" disabled={!!stale || !tags.length || status === "pending"} onClick={copy}>
                <Icon name={status === "copied" ? "check" : "copy"} />{en ? "Copy tags" : "Скопировать теги"}
              </button>
              <button className="tg-csv" disabled={!!stale || !tags.length} aria-label={en ? "Download CSV journal" : "Скачать журнал CSV"}
                title={en ? "Download CSV journal" : "Скачать журнал CSV"}
                onClick={() => {
                  clearFeedback();
                  const requested = downloadTagJournal(tags, en);
                  setStatus(requested ? "download" : "failed");
                  if (requested) observe("csv");
                }}><Icon name="download" />CSV</button>
            </div>
            {tags.length>0 && input.trim() && <p className="tg-stale" role="status">
              {en ? "Your unadded tag will be left out. Select Add before leaving to include it."
                : "Текст в поле «Свой тег» не перенесётся. Нажмите «Добавить», если хотите его включить."}
            </p>}
            {tags.length>0 && (manualMode ? (
              <button className="tg-link pa-transfer" type="button" onClick={()=>sendToAudit(false)}>
                {tagsOnly}<Icon name="arrow"/>
              </button>
            ) : (
              <section className="tg-audit" aria-labelledby="tg-audit-heading">
                <h3 id="tg-audit-heading">{en ? "Check your case before publishing" : "Проверьте кейс перед публикацией"}</h3>
                <p>{en ? "Add a title in the audit and see if it fits the description. You can compare two checks free in this tab."
                  : "В аудите добавьте название и проверьте, совпадает ли оно по теме с описанием. Две проверки можно сравнить бесплатно в этой вкладке."}</p>
                <div>
                  <button type="button" disabled={!!stale} onClick={()=>sendToAudit(true)}>
                    {source ? en ? "Send tags and project text to audit" : "В аудит с тегами и текстом проекта"
                      : en ? "Send tags and description to audit" : "Перенести теги и описание в аудит"}
                    <Icon name="arrow"/>
                  </button>
                  <button type="button" disabled={!!stale} onClick={()=>sendToAudit(false)}>{tagsOnly}</button>
                </div>
              </section>
            ))}
            {tags.length > 0 && <details className="tg-why" key={manualMode ? id : "generated"}>
                <summary>{en ? "Why these tags?" : "Почему эти теги?"}<Icon name="down"/></summary>
                <p>{manualMode ? blank ? (en ? "You entered these tags." : "Вы добавили эти теги вручную.") : en ? "These examples follow your choices." : "Эти примеры зависят от выбранных параметров."
                  : en ? "The selection uses phrases in your description." : "Подбор основан на фразах из вашего описания."}</p>
                <dl>{tags.map(tag => {
                  const evidence = !manualMode && result?.tags.find(m => keyOf(m.tag) === keyOf(tag))?.evidence;
                  const custom = !evidence && (!manualMode || blank || ![...project.base, ...project.details.map(([detail]) => detail)].some(t => keyOf(t) === keyOf(tag)));
                  return <div key={tag}><dt>{tag}</dt><dd>{evidence ? (en ? "“" + evidence + "”" : "«" + evidence + "»") : custom
                    ? (en ? "Added by you" : "Добавлен вручную") : explainTag(tag, en)}</dd></div>;
                })}</dl>
              </details>}
          </section>
        </div>
        <AnalyticsConsent inline />
        <section className="tg-next">
          <div className="tg-next-icon"><Icon name="chart"/></div>
          <div>
            <h2>{en ? "Already published on Behance?" : "Уже опубликовали проект на Behance?"}</h2>
            <p>{en ? "Track your positions in search and see how they change." : "Проверьте позиции по тегам и следите за изменениями в поиске."}</p>
            <a href="/#compare" target="_blank" rel="noopener" className="underline underline-offset-4">{en?"Estimate checks for your list in a new tab":"Рассчитать проверки по списку в новой вкладке"} ↗</a>
          </div>
          <div className="tg-links">
            <Link to="/demo">{en ? "See demo" : "Посмотреть демо"}</Link>
            {isAuthenticated ? <Link to="/">{en ? "Open dashboard" : "В кабинет"} <Icon name="arrow"/></Link> :
              <Link to="/auth?mode=register" onClick={() => void recordCtaClick(TAG_GENERATOR_PATH, "generator_register").catch(() => undefined)}>
                {en ? "Sign up" : "Зарегистрироваться"} <Icon name="arrow"/>
              </Link>}
          </div>
        </section>
        <TagExamples lang={lang} />
        <section className="tg-help">
          <details>
            <summary>{en ? "How are these tags chosen?" : "Как подобраны эти теги?"}<Icon name="down"/></summary>
            <p>{en ? "The generator matches words and phrases in English and Russian to a curated dictionary of English tags. In manual mode, choose a project type and refine the example. Both methods let you edit the list. Your description stays in this browser. Sets are kept until you reload or leave this page. The tool does not measure popularity or predict rankings."
              : "Подборщик сверяет слова и фразы на русском и английском со словарём тегов. В ручном режиме можно начать с примера для вашего типа проекта. Оба списка можно редактировать. Описание обрабатывается в этом браузере. Наборы доступны до обновления страницы или перехода с неё. Подборщик не измеряет популярность и не прогнозирует позиции."}</p>
            <Link to={niche ? "/tags/" + niche.slug : "/tags"}>{niche ? (en ? "Examples for " : "Примеры для направления «") + niche[lang] + (en ? "" : "»") : en ? "Tag catalog" : "Каталог тегов"} →</Link>
          </details>
          <details>
            <summary>{en ? "How do I use the list on Behance?" : "Куда вставить теги на Behance?"}<Icon name="down"/></summary>
            <p>{en ? "Open your project settings. Enter up to 10 phrases in " : "Откройте настройки проекта. Добавьте до 10 фраз в поле "}
              <a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noreferrer">Project Tags</a>.
              {en ? " Check that each phrase is a separate tag before publishing." : " Перед публикацией проверьте, что каждая фраза стала отдельным тегом."}</p>
            <Link to={TAG_HELPER_PATH}>{en ? "Step-by-step guide" : "Пошаговая инструкция со скриншотами"} →</Link>
          </details>
        </section>
      </main>
    </div>
  );
}
