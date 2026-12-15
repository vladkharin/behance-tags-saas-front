import { memo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { useTheme } from "../context/ThemeContextInstance";
import { directions, explainTag } from "../data/tagGenerator";
import { useAuth } from "../hooks/useAuth";
import {
  recordCtaClick, recordTagGeneratorAction, TAG_GENERATOR_PATH, TAG_HELPER_PATH,
  type TagGeneratorAction, type GeneratorMode,
} from "../services/acquisition";
import { copyText } from "../utils/clipboard";
import { BEHANCE_PROJECT_TAG_LIMIT as LIMIT } from "../utils/projectTagHelper";
import { downloadTagJournal } from "../utils/tagGeneratorCsv";
import { describeProject } from "../utils/describeProject";
import { TagIllustration, EmptyTagsIllustration } from "../components/TagIllustrations";
import "../styles/tag-generator.css";

const paths = {
  "ui-ux-design": "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 5h4M11 19h2",
  "branding-identity": "M3 3l14 4 3 8-5 5-8-3L3 3Zm0 0 7.5 7.5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-1 10 9-9",
  "web-design-landing": "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm-2 5h20M6 6.5h.2M9 6.5h.2M8 9v11",
  "3d-motion-graphics": "m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10",
  "packaging-label": "M4 8h16v13H4zM3 4h18v4H3zM10 12h4",
  spark: "M10 3c1.2 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8Zm9-2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  up: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  sliders: "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  undo: "M4 5v6h6M4 11a8 8 0 1 1 2 8",
  chart: "M3 3v18h18M7 15l4-5 4 2 6-7m-5 0h5v5",
  menu: "M3 6h18M3 12h18M3 18h18",
  hash: "M10 3 6 21M18 3l-4 18M4 9h17M3 15h17",
  cup: "M4 9h14v6a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6zM18 9a4 4 0 1 1 0 8M8 3v2m4-2v2",
  plus: "M5 12h14M12 5v14",
  cross: "M6 6l12 12M6 18 18 6",
  check: "m4 12 5 5L20 6",
  copy: "M10 9h9q2 0 2 2v8q0 2-2 2h-9q-2 0-2-2v-8q0-2 2-2ZM4 15H3V4q0-1 1-1h11v2",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

const keyOf = (value: string) => value.normalize("NFC").toLowerCase();
type Feedback = "duplicate" | "limit" | "empty" | "copied" | "manual" | "download" | "failed" | "pending";


const MAX_TEXT = 1500;
const examples = [
  { icon: "ui-ux-design", ru: "Приложение", en: "Banking app",
    focus: ["mobile banking", "data visualization"],
    why: { ru: "Первый тег описывает мобильный банк, второй выделяет графики расходов как пример визуализации данных.",
      en: "The first tag identifies the type of app. The second highlights how the charts show spending." },
    text: { ru: "Мобильное приложение для банка на iOS. Тёмная тема, графики расходов и переводы. Дизайн в Figma.",
      en: "A mobile banking app for iOS. Dark mode, spending charts and money transfers. Designed in Figma." } },
  { icon: "cup", ru: "Кофейня", en: "Café",
    focus: ["cafe branding", "coffee packaging"],
    why: { ru: "Меню и вывеска раскрывают фирменный стиль кофейни. Для дизайна пачки кофе подходит отдельный тег.",
      en: "The menu and signage show the café’s visual identity. The coffee bag design deserves its own tag." },
    text: { ru: "Айдентика кофейни. Логотип, меню, вывеска и упаковка кофе.",
      en: "Brand identity for a coffee shop. A logo, menu, signage and coffee packaging." } },
  { icon: "web-design-landing", ru: "Магазин", en: "Online store",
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
              <p className="tg-case-reason">{item.why[lang]}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
});

type Result = ReturnType<typeof describeProject> & { description: string; selected: string[]; mode: "description" | "example" };

function ToolHeader({ en }: { en: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="tg-header" onKeyDown={e => {
      if (e.key === "Escape" && open) { setOpen(false); menuToggle.current?.focus(); }
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="tg-width tg-topbar">
        <Link className="tg-brand" to="/"><span aria-hidden="true">B</span>BeRanked</Link>
        <nav id="tg-nav" data-open={open} aria-label={en ? "Tools" : "Инструменты"}>
          <a aria-current="page" href="#tg-editor" onClick={() => setOpen(false)}>
            {en ? "Tag generator" : "Подбор тегов"}
          </a>
          <Link to="/tags">{en ? "Tag catalog" : "Каталог тегов"}</Link>
          <Link to="/guides">{en ? "Guides" : "Гайды"}</Link>
          <Link to="/demo">{en ? "Rank tracking demo" : "Демо мониторинга"}</Link>
        </nav>
        <div className="tg-tools">
          <button onClick={() => void i18n.changeLanguage(en ? "ru" : "en")}>{en ? "RU" : "EN"}</button>
          <button onClick={toggleTheme} aria-label={en ? "Switch theme" : "Переключить тему"}>
            <Icon name={theme === "light" ? "moon" : "sun"} />
          </button>
          <Link className="tg-login" to={isAuthenticated ? "/" : "/auth"}>
            {isAuthenticated ? (en ? "Dashboard" : "В кабинет") : (en ? "Log in" : "Войти")} <Icon name="up" />
          </Link>
          <button className="tg-menu" ref={menuToggle} aria-expanded={open} aria-controls="tg-nav"
            aria-label={en ? "Menu" : "Меню"} onClick={() => setOpen(!open)}>
            <Icon name={open ? "cross" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function TagGeneratorPage() {
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const lang = en ? "en" : "ru";
  const { isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const [manualMode, setManualMode] = useState(params.has("niche") || params.get("mode") === "manual");
  const [slug, setSlug] = useState(params.get("niche"));
  const direction = directions.find(item => item.slug === slug) ?? directions[0];
  const [type, setType] = useState(0);
  const project = direction.projects[type];
  const id = direction.slug + ":" + type;
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<Result>();
  const [previous, setPrevious] = useState<Result>();
  const [error, setError] = useState<"empty" | "unknown">();
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Feedback>();
  const output = useRef<HTMLElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const revision = useRef(0);
  const stale = !manualMode && result && result.description !== description.trim();
  const tags = manualMode
    ? drafts[id] ?? [...project.base, ...project.details.slice(0, 3).map(([tag]) => tag)]
    : result?.selected ?? [];
  const list = tags.join(", ");
  const has = (tag: string) => tags.some(value => keyOf(value) === keyOf(tag));
  const alternatives = manualMode
    ? project.base.filter(tag => !has(tag))
    : result?.tags.map(item => item.tag).filter(tag => !has(tag)) ?? [];
  const niche = manualMode ? direction : directions.find(item => item.slug === result?.niche);
  const suggested = !manualMode && result?.type !== undefined ? niche?.projects[result.type] : undefined;
  const hasResult = manualMode || !!result;
  const changedSelection = manualMode ? !!drafts[id] : result && list !== result.tags.slice(0, LIMIT).map(item => item.tag).join(", ");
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
    const version = ++revision.current;
    setStatus("pending");
    const ok = await copyText(list);
    if (ok) observe("copy");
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

  function generate(raw: string) {
    const text = raw.trim();
    clearFeedback();
    const matches = describeProject(text);
    if (!matches.tags.length) {
      setError(text ? "unknown" : "empty");
      editor.current?.focus();
      return;
    }
    const selected = matches.tags.slice(0, LIMIT).map(item => item.tag);
    if (result && (result.description !== text || list !== selected.join(", "))) setPrevious(result);
    const mode = examples.some(e => e.text.ru === text || e.text.en === text) ? "example" : "description";
    setResult({ ...matches, description: text, selected, mode });
    setInput("");
    setError(undefined);
    if (!result || result.description !== text || list !== selected.join(", ")) observe("edit", mode);
    if (window.matchMedia?.("(max-width: 820px)").matches) {
      editor.current?.blur();
      window.requestAnimationFrame(() => {
        output.current?.focus({ preventScroll: true });
        output.current?.scrollIntoView?.({ block: "start" });
      });
    }
  }

  function reset() {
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
                <button key={item.slug} aria-pressed={item === direction} onClick={() => {
                  if (item === direction) return;
                  setSlug(item.slug); setType(0); setInput(""); clearFeedback();
                  observe("edit");
                }}>
                  <Icon name={item.slug as keyof typeof paths} />{item[lang]}
                </button>
              ))}
            </div>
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

              <a className="tg-jump" href="#tg-result">{en ? "View tags" : "К списку тегов"} ({tags.length}) ↓</a>
            </div> : <form className="tg-description ym-disable-submit" onSubmit={e => {
              e.preventDefault(); generate(description);
            }}>
              <div className="tg-row">
                <label htmlFor="tg-description">{en ? "Project description" : "Описание проекта"}</label>
                {description && <button type="button" className="tg-link" onClick={() => {
                  setDescription(""); setError(undefined); clearFeedback(); editor.current?.focus();
                }}>{en ? "Clear" : "Очистить"}</button>}
              </div>
              <div className="tg-textbox" data-invalid={!!error}>
                <textarea id="tg-description" ref={editor} className="ym-disable-keys" autoComplete="off" spellCheck={false}
                  rows={4} maxLength={MAX_TEXT} placeholder={en
                    ? "For example, a mobile banking app for iOS with dark mode and spending charts. Designed in Figma."
                    : "Например, мобильное приложение для банка на iOS с тёмной темой и графиками расходов. Дизайн в Figma."}
                  aria-invalid={!!error} aria-describedby={error ? "tg-error" : "tg-privacy"}
                  value={description} onChange={e => {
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
              {error && <p id="tg-error" className="tg-error" role="alert">{error === "empty"
                ? en ? "Describe your project or choose an example below." : "Опишите проект или выберите пример ниже."
                : en ? "No matches yet. Name the type of work, the subject or the tools, or switch to manual mode."
                     : "Не удалось подобрать теги. Уточните тип работы, тематику или инструменты либо перейдите в ручной режим."}</p>}
              <div className="tg-examples">
                <span>{en ? "Examples" : "Примеры"}</span>
                {examples.map(item => <button key={item.en} type="button" onClick={() => {
                  setDescription(item.text[lang]); generate(item.text[lang]);
                }}><Icon name={item.icon}/>{item[lang]}</button>)}
              </div>
              <button className="tg-primary" type="submit">
                <Icon name="spark"/>{en ? "Generate tags" : "Подобрать теги"}
              </button>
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
              {stale && <p role="status" className="tg-stale">{en
                ? "These tags are from the previous description. Generate again to update them."
                : "Это теги из прошлого описания. Нажмите «Подобрать теги», чтобы обновить их."}</p>}
              <div className="tg-wrap tg-tags">
                {tags.map(tag => <button key={tag} aria-label={(en ? "Remove " : "Удалить ") + tag} onClick={() => remove(tag)}>
                  <span>{tag}</span><Icon name="cross" /></button>)}
                {!tags.length && <p>{en ? "Add a tag or reset your selection." : "Добавьте тег или верните исходный набор."}</p>}
              </div>
              <form className="tg-add ym-disable-submit" onSubmit={submit}>
                <input aria-label={en ? "Custom tag" : "Свой тег"} placeholder={en ? "Add your tags, separated by commas" : "Свои теги через запятую"}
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
              <button className="tg-copy" disabled={!tags.length || status === "pending"} onClick={copy}>
                <Icon name={status === "copied" ? "check" : "copy"} />{en ? "Copy tags" : "Скопировать теги"}
              </button>
              <button className="tg-csv" disabled={!tags.length} aria-label={en ? "Download CSV journal" : "Скачать журнал CSV"}
                title={en ? "Download CSV journal" : "Скачать журнал CSV"}
                onClick={() => {
                  clearFeedback();
                  const requested = downloadTagJournal(tags, en);
                  setStatus(requested ? "download" : "failed");
                  if (requested) observe("csv");
                }}><Icon name="download" />CSV</button>
            </div>
            {tags.length > 0 && <details className="tg-why" key={manualMode ? id : "generated"}>
                <summary>{en ? "Why these tags?" : "Почему эти теги?"}<Icon name="down"/></summary>
                <p>{manualMode ? en ? "These examples follow your choices." : "Эти примеры зависят от выбранных параметров."
                  : en ? "The selection uses phrases in your description." : "Подбор основан на фразах из вашего описания."}</p>
                <dl>{tags.map(tag => {
                  const evidence = !manualMode && result?.tags.find(m => keyOf(m.tag) === keyOf(tag))?.evidence;
                  const custom = !evidence && (!manualMode || ![...project.base, ...project.details.map(([detail]) => detail)].some(t => keyOf(t) === keyOf(tag)));
                  return <div key={tag}><dt>{tag}</dt><dd>{evidence ? (en ? "“" + evidence + "”" : "«" + evidence + "»") : custom
                    ? (en ? "Added by you" : "Добавлен вручную") : explainTag(tag, en)}</dd></div>;
                })}</dl>
              </details>}
          </section>
        </div>
        <section className="tg-next">
          <div className="tg-next-icon"><Icon name="chart"/></div>
          <div>
            <h2>{en ? "Already published on Behance?" : "Уже опубликовали проект на Behance?"}</h2>
            <p>{en ? "Track your positions in search and see how they change." : "Проверьте позиции по тегам и следите за изменениями в поиске."}</p>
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
