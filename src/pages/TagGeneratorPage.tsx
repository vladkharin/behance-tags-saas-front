import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { useTheme } from "../context/ThemeContextInstance";
import { directions, explainTag } from "../data/tagGenerator";
import { useAuth } from "../hooks/useAuth";
import {
  recordCtaClick, recordTagGeneratorAction, TAG_GENERATOR_PATH, TAG_HELPER_PATH,
  type TagGeneratorAction,
} from "../services/acquisition";
import { copyText } from "../utils/clipboard";
import { BEHANCE_PROJECT_TAG_LIMIT as LIMIT } from "../utils/projectTagHelper";
import { downloadTagJournal } from "../utils/tagGeneratorCsv";
import "../styles/tag-generator.css";

const paths = {
  "ui-ux-design": "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 5h4M11 19h2",
  "branding-identity": "M3 3l14 4 3 8-5 5-8-3L3 3Zm0 0 7.5 7.5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-1 10 9-9",
  "web-design-landing": "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm-2 5h20M6 6.5h.2M9 6.5h.2M8 9v11",
  "3d-motion-graphics": "m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10",
  "packaging-label": "M4 8h16v13H4zM3 4h18v4H3zM10 12h4",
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

function TagArt() {
  return (
    <svg className="tg-art" aria-hidden="true" viewBox="0 0 230 130" fill="none">
      <path d="M75 41c-14-26-52-43-56-20s39 19 16 53C27 86 13 77 3 91" stroke="currentColor" strokeDasharray="4 5" strokeWidth="2" strokeLinecap="round"/>
      <g transform="rotate(-13 135 66)">
        <path d="M48 54 84 23q4-3 10-3h87q11 0 11 11v56q0 11-11 11H94q-6 0-10-3L48 64q-6-5 0-10Z" fill="#a8c9ff"/>
      </g>
      <g transform="rotate(13 140 70)">
        <path fillRule="evenodd" d="M50 66 86 35q4-3 10-3h87q11 0 11 11v56q0 11-11 11H96q-6 0-10-3L50 76q-6-5 0-10ZM76 71a6 6 0 1 0 12 0 6 6 0 1 0-12 0" fill="#0057ff"/>
        <path d="M132 50l-9 42m30-42-9 42m-30-30h48m-52 18h48" stroke="white" strokeWidth="7" strokeLinecap="round"/>
      </g>
      <path d="M211 23v20m-10-10h20M39 104v12m-6-6h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
    </svg>
  );
}

const keyOf = (value: string) => value.normalize("NFC").toLowerCase();
function observe(action: TagGeneratorAction) {
  void recordTagGeneratorAction(TAG_GENERATOR_PATH, action).catch(() => undefined);
}
type Feedback = "duplicate" | "limit" | "empty" | "copied" | "manual" | "download" | "failed" | "pending";

export function TagGeneratorPage() {
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const lang = en ? "en" : "ru";
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const [slug, setSlug] = useState(params.get("niche"));
  const direction = directions.find(item => item.slug === slug) ?? directions[0];
  const [type, setType] = useState(0);
  const project = direction.projects[type];
  const id = direction.slug + ":" + type;
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});
  const tags = drafts[id] ?? [...project.base, ...project.details.slice(0, 3).map(([tag]) => tag)];
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Feedback>();
  const revision = useRef(0);
  const list = tags.join(", ");
  const has = (tag: string) => tags.some(value => keyOf(value) === keyOf(tag));

  function clearFeedback() {
    revision.current++;
    setStatus(undefined);
  }
  function change(newTags: string[]) {
    clearFeedback();
    setDrafts({ ...drafts, [id]: newTags });
    observe("edit");
  }
  function remove(tag: string) {
    change(tags.filter(value => keyOf(value) !== keyOf(tag)));
  }
  function add(raw: string, manual = false) {
    const next = new Map(tags.map(tag => [keyOf(tag), tag]));
    let duplicate = false;
    for (const piece of raw.split(/[,;\r\n]/)) {
      const phrase = piece.replace(/\s+/g, " ").trim().replace(/^#+\s*/, "");
      if (!phrase) continue;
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

  return (
    <div className="tg-page" lang={lang}>
      <header className="tg-header">
        <nav className="tg-width">
          <Link className="tg-brand" to="/"><span aria-hidden="true">B</span>BERANKED</Link>
          <Link className="tg-navlink" to="/tags">{en ? "Tag catalog" : "Каталог тегов"}</Link>
          <button onClick={() => void i18n.changeLanguage(en ? "ru" : "en")}>{en ? "RU" : "EN"}</button>
          <button onClick={toggleTheme} aria-label={en ? "Switch theme" : "Переключить тему"}>
            <Icon name={theme === "light" ? "moon" : "sun"} />
          </button>
        </nav>
      </header>
      <main className="tg-width">
        <div className="tg-intro">
          <div>
            <p className="tg-overline">{en ? "Free · No sign-up" : "Бесплатно · Без регистрации"}</p>
            <h1>{en ? <><span>Behance</span> tag generator</> : <>Подбор тегов для <span>Behance</span></>}</h1>
            <p>{en ? "Choose your project type, keep the details that fit and copy up to 10 tags."
              : "Выберите тип проекта, отметьте детали и скопируйте до 10 тегов для публикации."}</p>
          </div>
          <TagArt />
        </div>
        <div className="tg-panels">
          <section className="tg-card">
            <h2>{en ? "Your project" : "Ваш проект"}</h2>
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
            <label htmlFor="tg-type">{en ? "Project type" : "Тип проекта"}</label>
            <select id="tg-type" value={type} onChange={event => {
              const nextType = Number(event.target.value);
              if (nextType === type) return;
              setType(nextType); setInput(""); clearFeedback();
              observe("edit");
            }}>
              {direction.projects.map((p, index) => <option key={p.en} value={index}>{p[lang]}</option>)}
            </select>
            <h3 id="tg-what">{en ? "What's in your case study?" : "Что показано в кейсе?"}</h3>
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
            {tags.length === LIMIT && <p className="tg-hint">{en ? "All 10 slots are full. Remove a tag to add another." : "Выбрано 10 тегов. Уберите один, чтобы добавить другой."}</p>}
            <a className="tg-jump" href="#tg-result">{en ? "View tags" : "К списку тегов"} ({tags.length}) ↓</a>
          </section>
          <section className="tg-card tg-result" id="tg-result">
            <div className="tg-row">
              <h2>{en ? "Your tags" : "Ваши теги"}</h2>
              <span className="tg-count" aria-live="polite">{tags.length} / {LIMIT}</span>
            </div>
            <div className="tg-meter" aria-hidden="true">{Array.from({ length: LIMIT }, (_, i) => <i key={i} className={i < tags.length ? "filled" : ""} />)}</div>
            <div className="tg-wrap tg-tags">
              {tags.map(tag => <button key={tag} aria-label={(en ? "Remove " : "Удалить ") + tag} onClick={() => remove(tag)}><span>{tag}</span><Icon name="cross" /></button>)}
              {!tags.length && <p>{en ? "Select a detail or add a tag." : "Выберите деталь или добавьте свой тег."}</p>}
            </div>
            <form onSubmit={submit}>
              <input aria-label={en ? "Custom tag" : "Свой тег"} placeholder={en ? "Comma-separated tags" : "Теги через запятую"} autoComplete="off"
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
              <span role="status">{status ? feedback[status] : en ? "Click a tag to remove it." : "Нажмите на тег, чтобы убрать его."}</span>
              <button onClick={() => {
                const reset = { ...drafts }; delete reset[id]; setDrafts(reset); setInput(""); clearFeedback();
              }}>{en ? "Reset" : "Сбросить"}</button>
            </div>
            {status === "manual" && <textarea aria-label={en ? "Tag list" : "Список тегов"} readOnly value={list} onFocus={e => e.currentTarget.select()} />}
            <div className="tg-actions">
              <button className="tg-primary" disabled={!tags.length || status === "pending"} onClick={copy}>
                <Icon name={status === "copied" ? "check" : "copy"} />{en ? "Copy tags" : "Скопировать теги"}
              </button>
              <button disabled={!tags.length} onClick={() => {
                clearFeedback();
                const requested = downloadTagJournal(tags, en);
                setStatus(requested ? "download" : "failed");
                if (requested) observe("csv");
              }}><Icon name="download" />{en ? "Download CSV journal" : "Скачать журнал CSV"}</button>
            </div>
          </section>
        </div>
        <section className="tg-more">
          <details>
            <summary>{en ? "How are these tags chosen?" : "Как подобраны эти теги?"}</summary>
            <p>{en ? "These are hand-picked examples for each type of work. The tool does not measure popularity or predict rankings."
              : "Это примеры, которые мы подобрали вручную для каждого типа проекта. Подборщик не измеряет популярность и не прогнозирует позиции."}</p>
            {tags.map(tag => <p key={tag}><strong>{tag}</strong> · {explainTag(tag, en)}</p>)}
            <Link to={"/tags/" + direction.slug}>{en ? "More examples for " : "Другие примеры для направления «"}{direction[lang]}{!en && "»"} →</Link>
          </details>
          <details>
            <summary>{en ? "How do I use the list on Behance?" : "Куда вставить теги на Behance?"}</summary>
            <p>{en ? "Open your project settings. Enter up to 10 phrases in " : "Откройте настройки проекта. Добавьте до 10 фраз в поле "}
              <a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noreferrer">Project Tags</a>.
              {en ? " Check that each phrase is a separate tag before publishing." : " Перед публикацией проверьте, что каждая фраза стала отдельным тегом."}</p>
            <Link to={TAG_HELPER_PATH}>{en ? "Step-by-step guide" : "Пошаговая инструкция со скриншотами"} →</Link>
          </details>
          <div className="tg-next">
            <div>
              <h2>{en ? "Track your project after publication" : "Проверьте позиции после публикации"}</h2>
              <p>{en ? "Record results in the CSV journal or add your published project to your BeRanked account."
                : "Записывайте результаты в журнал CSV или добавьте опубликованный проект в кабинет BeRanked."}</p>
            </div>
            {isAuthenticated ? <Link to="/">{en ? "Open dashboard" : "В кабинет"} →</Link> :
              <Link to="/auth?mode=register" onClick={() => void recordCtaClick(TAG_GENERATOR_PATH, "generator_register").catch(() => undefined)}>
                {en ? "Sign up" : "Зарегистрироваться"}
              </Link>}
          </div>
        </section>
      </main>
    </div>
  );
}
