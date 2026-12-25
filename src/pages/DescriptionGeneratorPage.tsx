import { ToolExample } from "../components/ToolExample";
import { classifyAcquisition } from "../services/sourceAttribution";
import { notesToFacts } from "../utils/briefNotes";
import { Workshop } from "../components/Workshop";
import { useTabDraft } from "../context/caseOwner";
import { useAuditTransfer } from "../context/useAuditTransfer";
import { useContext, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ToolHeader } from "../components/ToolHeader";
import { Icon } from "../components/toolIcons";
import { CaseWorkspace } from "../context/caseWorkspace";
import type { DescriptionEntry as Entry } from "../context/caseWriting";
import { recordCaseToolAction, DESCRIPTION_TOOL_PATH, type CaseToolAction } from "../services/acquisition";
import {
  addedNumbers, descriptionLength, reviewDescription, baseParagraph, composeDescription, descriptionIssue, editLimit, emptyFacts, factLimits, hasText,
  isExample, outputText, paragraphs, sameFacts, samples, schedule, scheduleReason, tagTextLimit, textForTags, visibleParagraphs,
  type Description, type Facts, type Paragraph,
} from "../utils/caseDescription";
import { downloadDescription, readDescription, saveDescription } from "../utils/descriptionSession";
import { copyText } from "../utils/clipboard";
import "../styles/title-generator.css";
import "../styles/description-generator.css";

const labels = {
  title:["Название проекта","Project title"], task:["Задача","Task"], role:["Моя роль","My role"],
  process:["Процесс","Process"], result:["Результат","Outcome"],
};
const prompts = {
  task:["Кому и в чём нужно было помочь?", "Who needed what, and why?"],
  role:["За что отвечали именно вы?", "Which part did you own?"],
  process:["Какое решение вы приняли и почему?", "What decision did you make, and why?"],
  result:["Что можно показать или проверить?", "What can a reader see or verify?"],
};
const advice = {
  role: ["Уточните свой вклад. Какое решение в проекте приняли именно вы?", "Name a decision you personally made on this project."],
  process: ["Объясните выбор. Какое ограничение или наблюдение повлияло на решение?", "Explain your choice. Which observation or constraint shaped it?"],
  evidence: ["Проверьте вывод о результате. Назовите источник, период и основу сравнения. Если таких данных нет, опишите, что можно увидеть в проекте.", "Check the outcome claim. State the source, time frame and baseline, or describe the deliverable if the impact is unknown."],
  generic: ["Замените общую оценку на деталь. Например, укажите, где в интерфейсе теперь виден статус заказа.", "Replace a general claim with a visible detail, such as where the order status appears."],
};
const editLabels = {
  task:["Текст о задаче","Task text"], role:["Текст о роли","Role text"],
  process:["Текст о процессе","Process text"], result:["Текст о результате","Outcome text"],
};
const messages = {
  task:["Расскажите, какую задачу решал проект.", "Explain the problem you set out to solve."],
  detail:["Добавьте хотя бы один факт о своей роли, процессе или результате.", "Add at least one fact about your role, process or outcome."],
  invalid:["Опишите этот пункт словами.", "Use words to describe this point."],
  link:["Уберите адрес почты или ссылку из этого поля.", "Remove the email address or link from this field."],
  duplicate:["Этот факт уже есть. Уточните или уберите повтор.", "This repeats an earlier fact. Revise it or remove the repetition."],
  length:["Сократите этот ответ до указанного размера.", "Shorten this answer to fit the field."],
  saved:["Черновик сохранён в этой вкладке.", "Draft saved in this tab."],
  removed:["Сохранённая копия удалена.", "Saved copy deleted."],
  unavailable:["Браузер заблокировал хранилище. Скачайте текст или скопируйте его.", "Browser storage is unavailable. Download or copy your text."],
  copied:["Описание скопировано.", "Description copied."],
  manual:["Текст выделен ниже. Скопируйте его вручную.", "Copy the selected text below manually."],
  download:["Скачивание TXT запущено.", "TXT download started."],
  failed:["Скачать не удалось. Скопируйте описание.", "Download failed. Copy the text instead."],
  empty:["Добавьте текст хотя бы в один абзац.", "Add text to at least one paragraph."],
  replaced:["Можно вернуть предыдущую версию.", "You can undo this change."],
};
type Notice = keyof typeof messages;
const guide = "/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty";
const searchInfo = "https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not";

export function DescriptionGeneratorPage() {
  const toAudit=useAuditTransfer();
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const lang = en ? "en" : "ru";
  const l = en ? 1 : 0;
  const { state, key, pathname, search } = useLocation();
  const fromArticle = classifyAcquisition("https://beranked.domcraft.digital" + pathname + search, "") === "dsgners-schedule";
  const navigate = useNavigate();
  const workspace = useContext(CaseWorkspace);
  const title = state?.caseTitleKey ? workspace.title : null;
  const returning = typeof state?.caseWritingKey === "string";
  const source = workspace.writing.read(state?.caseWritingKey);
  const remembered = workspace.writing.read(key);
  const [entry, setCurrentEntry] = useState<Entry | null>(() => {
    if (remembered !== undefined) return remembered;
    const draft = workspace.description?.draft;
    if (draft) return { facts:draft.facts, draft, language:draft.language };
    if (returning) return source ?? null;
    if (title) return { facts:{ ...emptyFacts, title:title.text }, draft:null, language:title.brief.language };
    return null;
  });
  const [pendingTitle, setPendingTitle] = useState(() =>
    remembered === undefined && !workspace.description && source && title && title.text !== source.facts.title
      ? title.text : null);
  const titleOffer = useRef<HTMLDivElement>(null);
  const { facts, draft, language } = entry ?? { facts:emptyFacts, draft:null, language:lang };
  const hasWork = !!entry && (!!draft || Object.values(facts).some(Boolean));
  const [previous, setPrevious] = useState<Entry | null>(null);
  const [stored, setStored, saveInTab] = useTabDraft(readDescription, saveDescription);
  const [notes,setNotes] = useState("");
  const [notesError,setNotesError]=useState<ReturnType<typeof descriptionIssue>>();
  const [issue, setIssue] = useState<ReturnType<typeof descriptionIssue>>();
  const [notice, setNotice] = useState<Notice>();
  const sequence = useRef(0);
  const editor = useRef<HTMLElement>(null);
  const manual = useRef<HTMLTextAreaElement>(null);
  const stale = !!draft && (language !== draft.language || !sameFacts(facts, draft.facts));
  const example = draft && (draft.sample || isExample(draft.facts));
  const output = draft ? outputText(draft) : "";
  const transferred = draft ? textForTags(draft) : "";
  const suggestions = draft ? reviewDescription(draft) : [];
  const numbers = draft ? addedNumbers(draft) : [];
  const preview = fromArticle ? schedule[lang] : samples[lang][0];
  const walkthrough = draft && sameFacts(draft.facts, schedule[draft.language]);
  const hints = samples[language][0];
  const languageMix = language === "en" && paragraphs.some(k => /[а-яё]/i.test(facts[k]));
  const instruction = en ? "Cloud saving requires your confirmation." : "В облако сохраняем только с вашего подтверждения.";
  useEffect(() => {
    if (!title) return;
    (titleOffer.current ?? document.getElementById("cd-task"))?.focus({ preventScroll:true });
    document.getElementById("tg-editor")?.scrollIntoView?.({ block:"start" });
  }, [title]);
  useEffect(() => {
    if (notice === "manual") { manual.current?.focus(); manual.current?.select(); }
  }, [notice]);

  function resetNotice() { sequence.current++; setIssue(undefined); setNotice(undefined); }
  function setEntry(next: Entry | null) {
    setCurrentEntry(next);
    if (returning || remembered !== undefined) workspace.writing.remember(key, next);
  }
  function resolveTitle(apply: boolean) {
    if (!pendingTitle || !entry) return;
    setPendingTitle(null);
    if (apply) {
      // The title is used for tag suggestions. It does not change any paragraph.
      replace({
        ...entry,
        facts: { ...facts, title: pendingTitle },
        draft: draft && { ...draft, facts: { ...draft.facts, title: pendingTitle } },
      });
    } else {
      resetNotice();
      workspace.writing.remember(key, entry);
    }
    document.getElementById("cd-title")?.focus();
  }
  function draftNotes() {
    const next=notesToFacts(notes,language);
    if(!next.title && !draft && !paragraphs.some(k=>facts[k])) next.title=facts.title;
    const error=descriptionIssue(next);
    if(error && error.reason!=="task" && error.reason!=="detail"){
      setNotesError(error);
      return;
    }
    const ready=error?null:composeDescription(next,language);
    replace({facts:next,language,draft:ready});
    setNotes("");setNotesError(undefined);
    if(error){
      setIssue(error);
      document.getElementById("cd-"+error.field)?.focus();
    }else{
      observe("generate",isExample(next));
      scrollResult();
    }
  }
  function clearForm() {
    setNotes("");setNotesError(undefined);
    resetNotice();
    setCurrentEntry(null);
    setPrevious(null);
    setPendingTitle(null);
    workspace.writing.clear(key);
    workspace.keepDescription(null);
    document.getElementById("cd-task")?.focus();
  }
  function observe(action:CaseToolAction, sample = example) {
    void recordCaseToolAction(DESCRIPTION_TOOL_PATH,action,sample ? "example" : "custom").catch(() => undefined);
  }
  function replace(next:Entry | null) {
    resetNotice();
    setPendingTitle(null);
    if (hasWork) { setPrevious(entry); setNotice("replaced"); }
    setEntry(next);
  }
  function scrollResult() {
    const top = editor.current?.getBoundingClientRect().top ?? 0;
    if (top < -10 || top > window.innerHeight * 0.6 || window.matchMedia?.("(max-width: 820px)").matches) {
      window.requestAnimationFrame(() => {
        editor.current?.focus({ preventScroll:true });
        editor.current?.scrollIntoView?.({ block:"start" });
      });
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault(); resetNotice();
    const error = descriptionIssue(facts);
    if (error) {
      setIssue(error);
      document.getElementById("cd-"+error.field)?.focus();
      return;
    }
    const next = composeDescription(facts,language,draft ?? undefined);
    setEntry({facts:next.facts,language,draft:next});
    observe("generate",!!next.sample);
    scrollResult();
  }
  function loadSample(f:Facts) {
    const next = composeDescription(f,lang);
    replace({facts:f,language:lang,draft:next});
    observe("generate",true);
    scrollResult();
  }
  function updateDraft(next:Description) {
    resetNotice(); setEntry({ facts, draft:next, language });
  }
  function changeBlock(k:Paragraph, value?:string) {
    if (!draft) return;
    const edited = { ...draft.edited };
    if (value === undefined || value === baseParagraph(draft,k)) delete edited[k];
    else edited[k] = value;
    updateDraft({...draft,edited});
  }
  function restore(d:Description) {
    replace({facts:d.facts,language:d.language,draft:d});
    scrollResult();
  }
  async function act(action:"copy"|"download"|"save"|"to_tags") {
    if (!draft || stale) return;
    resetNotice();
    if (!hasText(draft)) return setNotice("empty");
    const id = sequence.current;
    if (action === "copy") {
      const ok = await copyText(output);
      if (id === sequence.current) setNotice(ok ? "copied" : "manual");
      if (!ok) return;
    } else if (action === "save") {
      if (!saveInTab(draft)) return setNotice("unavailable");
      workspace.keepDescription({ draft, text: transferred.length <= tagTextLimit ? transferred : "", example: !!example });
      setStored(draft); setNotice("saved");
    } else if (action === "download") {
      try { downloadDescription(output); setNotice("download"); }
      catch { setNotice("failed"); return; }
    } else {
      if (transferred.length > tagTextLimit) return;
      workspace.keepDescription({draft,text:transferred,example:!!example});
      navigate("/behance-tag-generator", { state: { caseDescriptionKey:key } });
    }
    observe(action);
  }
  const swap = previous && <button className="cd-link" type="button" onClick={()=>{
    resetNotice(); setEntry(previous); setPrevious(hasWork ? entry : null);
  }}><Icon name="undo"/>{en ? "Undo replacement" : "Вернуть предыдущую версию"}</button>;
  return <div className="tg-page ct-page cd-page" lang={lang}>
    <ToolHeader en={en} current="description" />
    <main className="tg-width">
      <div className="tg-intro ct-intro">
        <div>
          <h1>{en ? <><span>Behance</span> project description</> : <>Описание проекта на <span>Behance</span></>}</h1>
          <p>{en ? "Turn project facts into an introduction or a full case study. Edit each paragraph and take the text with you. Free, no sign-up."
            : "Расскажите, что вы сделали и почему. Соберите короткое вступление или полный текст кейса. Бесплатно, без регистрации."}</p>
        </div>
        <div className="cd-art" aria-hidden="true"><div><b>¶</b><i/><i/><i/><i/></div><em>“</em></div>
      </div>
      <div id="tg-editor" className="tg-panels ct-grid ym-hide-content ym-disable-clickmap">
        <form className="tg-card ct-form ym-disable-submit" autoComplete="off" onSubmit={submit}>
          <div className="tg-row">
            <h2>{en ? "Project facts" : "Факты о проекте"}</h2>
            <div className="ct-lang" role="group" aria-label={en ? "Writing language" : "Язык описания"}>
              {(["ru","en"] as const).map(item=><button type="button" key={item} aria-pressed={language===item}
                onClick={()=>{ resetNotice(); setEntry({facts,draft,language:item}); }}>{item.toUpperCase()}</button>)}
            </div>
          </div>
          {fromArticle && !hasWork && !notes && !pendingTitle && <div className="cd-example">
            <strong>{en ? "The lesson moved from room 204 to 312" : "Урок перенесли из 204-го в 312-й"}</strong>
            <p>{en ? "Why keep the old number? Try explaining the redesign without inventing metrics." : "Зачем оставлять старый номер? Попробуйте объяснить редизайн без выдуманных метрик."}</p>
            <button type="button" className="cd-link" onClick={()=>loadSample(schedule[lang])}>
              {en ? "Try the article example" : "Разобрать пример из статьи"} <Icon name="arrow"/>
            </button>
          </div>}
          {!pendingTitle && <div className="case-note">
            <div className="ct-field">
              <label htmlFor="cd-notes">{en?"Draft from notes":"Черновик из заметок"}</label>
              <textarea rows={4} id="cd-notes" className="ym-disable-keys" autoComplete="off"
                value={notes} onChange={event=>{setNotes(event.target.value);setNotesError(undefined);}}
                placeholder={en?"Simplify shift swaps for nurses. I merged two screens. In the prototype, three screens replaced seven.":"Упростить обмен сменами между медсёстрами. Объединил выбор даты и поиск коллеги. В прототипе осталось три экрана вместо семи."}/>
            </div>
            <p>{en?"Paste sentences or a list. We sort the facts locally. Check each section before copying.":"Вставьте текст или список. Разложим факты по разделам в браузере. Проверьте их перед копированием."}</p>
            {notes.trim() && <>
              {(draft||paragraphs.some(k=>facts[k])) && <p>{en?"Replaces the form. You can undo this.":"Данные в форме заменятся. Можно отменить."}</p>}
              {notesError && <p role="alert">{messages[notesError.reason][l]}</p>}
              <button type="button" className="ct-transfer" onClick={draftNotes}>{en?"Organize notes":"Разобрать заметки"}<Icon name="arrow"/></button>
              <button type="button" className="ct-reset" onClick={()=>{setNotes("");setNotesError(undefined);}}>{en?"Discard notes":"Удалить заметки"}</button>
            </>}
          </div>}
          <p className="ct-caption">{en ? "Start with the task and one more detail. Use the language you want to publish in. Your answers are not translated."
            : "Начните с задачи и ещё одного факта. Пишите на языке публикации. Автоматического перевода нет."}</p>
          <div className="tg-examples ct-samples">
            <span>{en ? "Examples" : "Примеры"}</span>
            {samples[lang].map((s,i)=><button type="button" key={s.title} onClick={()=>loadSample(s)}>
              <Icon name={i ? "ui-ux-design" : "cup"}/>{(en ? ["Coffee","Banking"] : ["Кофе","Банк"])[i]}
            </button>)}
            {!hasWork && !notes && !pendingTitle && !fromArticle &&
              <button type="button" onClick={()=>loadSample(schedule[lang])}>
                <Icon name="ui-ux-design"/>{en ? "Timetable" : "Расписание"}
              </button>}
          </div>
          {previous && <div className="cd-undo">{swap}</div>}
          {pendingTitle && <div className="cd-warning" role="group" ref={titleOffer} tabIndex={-1}
            aria-label={en ? "Proposed title" : "Предложенное название"}>
            <strong className="wrap-anywhere">{pendingTitle}</strong>
            <p>{en ? "Use this title? Your project facts and edits will stay as they are."
              : "Использовать это название? Остальные факты и ваши правки сохранятся."}</p>
            <div className="ct-actions">
              <button type="button" onClick={()=>resolveTitle(true)}>{en ? "Apply title only" : "Применить только название"}</button>
              <button type="button" onClick={()=>resolveTitle(false)}>{en ? "Keep current details" : "Оставить как есть"}</button>
            </div>
          </div>}
          <div className="ct-field cd-title">
            <label htmlFor="cd-title">{labels.title[l]} <span>{en ? "Optional" : "Необязательно"}</span></label>
            <textarea rows={1} id="cd-title" className="ym-disable-keys" autoComplete="off" value={facts.title} maxLength={factLimits.title}
              aria-invalid={issue?.field==="title"} aria-describedby={issue?.field==="title" ? "cd-issue" : "cd-title-help"}
              placeholder={hints.title} onChange={event=>{resetNotice();setEntry({facts:{...facts,title:event.target.value},draft,language});}} />
            <small id="cd-title-help">{en ? "Sent with your text only when you choose tags. " : "Для подбора тегов. В текст описания не входит. "}
              <Link to="/behance-title-generator"
                state={hasWork ? { caseWritingKey: key } : null}
                onClick={() => { if (hasWork) workspace.writing.remember(key, entry); }}>
                {en ? "Find a title" : "Подобрать название"}
              </Link></small>
          </div>
          {paragraphs.map(k=><div key={k} className="ct-field">
            <label htmlFor={"cd-"+k}>{labels[k][l]}</label>
            <small id={"cd-hint-"+k}>{prompts[k][l]}</small>
            <textarea id={"cd-"+k} className="ym-disable-keys" autoComplete="off"
              rows={k==="role"?1:k==="process"?3:2} value={facts[k]} maxLength={factLimits[k]}
              placeholder={hints[k]} aria-invalid={issue?.field===k}
              aria-describedby={issue?.field===k?"cd-issue":"cd-hint-"+k}
              onChange={event=>{ resetNotice();setEntry({facts:{...facts,[k]:event.target.value},draft,language}); }}/>
            {facts[k].length > factLimits[k]*.8 && <small>{facts[k].length} / {factLimits[k]}</small>}
          </div>)}
          {issue && <p id="cd-issue" role="alert">{messages[issue.reason][l]}</p>}
          {languageMix && <p className="ct-caption">{en ? "Some answers are still in Russian." : "В ответах есть русский текст. Проверьте язык перед публикацией."}</p>}
          <button type="submit" className="tg-primary"><Icon name="spark"/>{en ? "Write description" : "Составить описание"}</button>
          <div className="ct-under"><Icon name="lock"/>{instruction}
            <button type="button" onClick={clearForm}>
              {en ? "Clear" : "Очистить"}</button>
          </div>
        </form>
        <section className="tg-card ct-results cd-result" tabIndex={-1} ref={editor} aria-labelledby="cd-editor-heading">
          <div className="tg-row">
            <h2 id="cd-editor-heading">{en ? "Your description" : "Ваше описание"}</h2>
            {(!draft || example) && <span className="ct-badge">{en ? "Example" : "Пример"}</span>}
          </div>
          {draft ? <>
            <div className="cd-switch" role="group" aria-label={en ? "Length" : "Длина текста"}>
              {[false,true].map(short=><button type="button" key={String(short)}
                aria-pressed={draft.compact===short} onClick={()=>updateDraft({...draft,compact:short})}>
                {short ? en ? "Brief" : "Кратко" : en ? "Full" : "Подробно"}
              </button>)}
            </div>
            <p className="ct-caption">{draft.compact
              ? en ? "An introduction with the task and one more fact. Edits apply to both versions." : "Вступление из задачи и ещё одного факта. Правки общие для обеих версий."
              : en ? "Edit paragraphs below. Your wording takes priority when you update the facts." : "Правьте абзацы ниже. При обновлении фактов ваши формулировки сохранятся."}</p>
            {stale && <div className="cd-warning" role="status">
              {en ? "The facts or language changed. Update the description or undo your input changes." : "Вы изменили факты или язык. Составьте описание заново или отмените изменения в форме."}
              <button type="button" className="cd-link" onClick={()=>{resetNotice();setEntry({facts:draft.facts,draft,language:draft.language});}}>
                <Icon name="undo"/>{en ? "Revert input" : "Вернуть исходные факты"}
              </button>
            </div>}
            {visibleParagraphs(draft).map(k=>{
              const edited = draft.edited[k] !== undefined;
              const value = draft.edited[k] ?? baseParagraph(draft,k);
              return <div key={k} className="cd-block">
                <div className="tg-row"><label htmlFor={"cd-edit-"+k}>{labels[k][l]}</label>
                  {edited && <button className="ct-reset" type="button" disabled={stale} onClick={()=>changeBlock(k)}>
                    {en ? "Reset paragraph" : "Вернуть абзац"}</button>}</div>
                <textarea id={"cd-edit-"+k} className="ym-disable-keys" autoComplete="off" disabled={stale}
                  aria-label={editLabels[k][l]} lang={draft.language} maxLength={editLimit}
                  rows={Math.min(10,Math.max(1,Math.ceil(value.length/50)))} value={value}
                  onChange={event=>changeBlock(k,event.target.value)}/>
                {k === "process" && walkthrough && !stale && !edited && <button className="cd-link" type="button"
                  onClick={()=>changeBlock(k, scheduleReason[draft.language])}>
                  {en ? "Explain why room 204 stayed" : "Объяснить, зачем оставили 204-й"}
                </button>}
                {edited && <small>{en ? "Edited by you. Check against the original facts." : "Ваша редакция. Сверьте с исходными фактами."}</small>}
              </div>;
            })}
            {!stale && !draft.compact && paragraphs.filter(k=>!draft.facts[k] && !draft.edited[k]).map(k=>
              <button type="button" key={k} className="cd-missing" onClick={()=>document.getElementById("cd-"+k)?.focus()}>
                <Icon name="plus"/><span><b>{labels[k][l]}</b> {prompts[k][l]}</span>
              </button>)}
            {numbers.length > 0 && <p className="cd-warning">{en ? "These numbers only appear in your edits. Verify them before publishing." : "Эти числа есть только в ваших правках. Проверьте их перед публикацией."} {numbers.join(", ")}</p>}
            {!stale && suggestions.length>0 && <aside className="cd-tips">
              <strong>{en ? "Before you publish" : "Перед публикацией"}</strong>
              <ul>{suggestions.map(topic=><li key={topic}>{advice[topic][l]}</li>)}</ul>
            </aside>}
            {example && <div className="cd-example">
              <p>{en ? "This stays a practice draft when edited. You can export it for free." : "После правок это всё ещё учебный черновик. Его можно скачать бесплатно."}</p>
              {!previous && <button className="cd-link" type="button" onClick={()=>{
                replace(null);
                workspace.keepDescription(null);
                document.getElementById("cd-task")?.focus();
              }}>{en ? "Set example aside and start my project" : "Отложить пример и начать свой проект"}</button>}
            </div>}
            <details className="cd-summary">
              <summary>{en ? "Final text" : "Итоговый текст"} · {descriptionLength(output)} {en ? "characters" : "зн."}<Icon name="down"/></summary>
              <p lang={draft.language}>{output}</p>
            </details>
            <div className="ct-actions">
              <button type="button" disabled={stale} onClick={()=>void act("copy")}><Icon name="copy"/>{en ? "Copy" : "Скопировать"}</button>
              <button type="button" disabled={stale} onClick={()=>void act("download")}><Icon name="download"/>{en ? "Download TXT" : "Скачать TXT"}</button>
            </div>
            <div className="cd-last">
              <button className="cd-link" type="button" disabled={stale} onClick={()=>void act("save")}>
                {stored ? en ? "Replace draft" : "Обновить черновик" : en ? "Save in tab" : "Сохранить во вкладке"}
              </button>
              <button className="cd-link" type="button" disabled={stale} onClick={()=>{
                if(!hasText(draft))return setNotice("empty");
                workspace.keepDescription({draft,text:transferred,example:!!example});
                toAudit({...(draft.facts.title?{title:draft.facts.title}:{}),description:output,example:!!example});
              }}>{draft.facts.title ? en?"Send title and description to audit":"В аудит с названием и описанием" : en?"Send description to audit":"Перенести описание в аудит"}<Icon name="arrow"/></button>
              <button className="cd-link" type="button" disabled={stale || transferred.length>tagTextLimit} onClick={()=>void act("to_tags")}>
                {en ? "Use this description to find tags" : "Перенести описание в подбор тегов"}<Icon name="arrow"/>
              </button>
            </div>
            {transferred.length>tagTextLimit && <p className="cd-warning">{en
              ? "The tag picker takes up to 1,500 characters including the title. Choose Brief or shorten the text."
              : "Подборщик принимает до 1 500 символов вместе с названием. Выберите «Кратко» или сократите текст."}</p>}
            {notice==="manual" && <textarea ref={manual} className="cd-manual ym-disable-keys" readOnly rows={5}
              aria-label={en ? "Text to copy" : "Текст для копирования"} value={output}/>}
          </> : <>
            <div className="cd-example">
              <div className="cd-masthead"><span>{en ? "Sample project" : "Учебный проект"}</span><b>{fromArticle ? "204 → 312" : "Tierra"}</b></div>
              <h3>{preview.title}</h3>
              {paragraphs.map(k=><p key={k}>{baseParagraph(composeDescription(preview,lang),k)}</p>)}
              <button className="cd-link" type="button" disabled={fromArticle && (hasWork || !!notes || !!pendingTitle)} onClick={()=>loadSample(preview)}>
                {en ? "Try this example" : "Разобрать пример"} <Icon name="arrow"/>
              </button>
            </div>
            <p className="ct-note">{fromArticle
              ? en ? "The card shows a room change. Proving fewer late arrivals would require attendance records." : "На экране видно смену кабинета. Чтобы говорить о снижении числа опозданий, нужны данные о посещаемости."
              : en
              ? "Show a design decision and its reason. Here the label changed because the names were hard to read at a distance."
              : "Свяжите решение с причиной. В этом примере этикетка изменилась, потому что названия плохо читались с расстояния."}</p>
          </>}
          <div role="status" className="ct-status">{notice && messages[notice][l]}</div>
          {stored && <div className="ct-saved">
            <p>{en ? "Draft in this tab" : "Черновик во вкладке"}</p><strong>{stored.facts.title||stored.facts.task}</strong>
            <button type="button" onClick={()=>restore(stored)}>{en ? "Load draft" : "Открыть черновик"}</button>
            <button type="button" onClick={()=>{
              resetNotice(); if (!saveInTab(null)) return setNotice("unavailable");
              setStored(null); setNotice("removed");
            }}>{en ? "Delete draft" : "Удалить черновик"}</button>
          </div>}
        </section>
      </div>
      <Workshop en={en} tool="description" content={draft && !example && !stale ? output : ""}/>
      <section id="cd-examples" className="tg-cases">
        <h2>{en ? "Behance description examples" : "Примеры описаний для Behance"}</h2>
        <div className="tg-case-grid">
          {samples[lang].map((s,i)=><article key={s.title}>
            <h3>{s.title}</h3>
            <p>{outputText({...composeDescription(s,lang),compact:true})}</p>
            <p className="tg-case-reason">{i===0
              ? en ? "The packaging brief ends with the actual files delivered to the roaster." : "Вместо догадки о росте продаж автор называет конкретные файлы, переданные обжарщику."
              : en ? "A prototype can be checked without claiming the app went live." : "Прототип можно проверить. Автор описывает путь пользователя и не приписывает приложению запуск."}</p>
            <button className="cd-link" type="button" onClick={()=>loadSample(s)}>
              {en ? "Open the full example" : "Открыть подробный пример"} <Icon name="arrow"/>
            </button>
          </article>)}
        </div>
      </section>
      <section className="tg-help">
        <ToolExample en={en} heading={en ? "How to describe a redesign without sales data" : "Как описать редизайн без цифр продаж"} to="/tags/web-design-landing" label={en ? "Tag examples for service websites" : "Теги для сайта с описанием услуги"}>
          {en ? "Describe a change the reader can check in your layouts. For example, “Start dates used to be buried in each course description. I put them in a calendar with a month filter. On mobile, the next date now appears above the enrollment button.” Show the same course before and after the change." : "Вместо «повысили конверсию» опишите изменение, которое можно проверить по макетам. Например, «Раньше даты старта были в описании каждого курса. Я собрала их в расписание с фильтром по месяцу. На мобильном экране ближайшая дата теперь видна над кнопкой записи». Для такого описания приложите старый и новый экран одного курса."}
        </ToolExample>
        <details><summary>{en ? "What if there are no metrics?" : "Что писать, если нет метрик?"}<Icon name="down"/></summary>
          <p>{en ? "Describe what was delivered, what the prototype lets someone do or what you tested. For personal projects state that it was a concept. Leave the outcome blank if it is unknown."
            : "Перечислите переданные материалы, доступные в прототипе действия или результаты проверки. Для учебного проекта укажите, что это концепция. Неизвестный результат можно пропустить."}</p>
          <Link to={guide}>{en ? "How to present your case study" : "Как оформить кейс"}</Link>
        </details>
        <details><summary>{en ? "Does description text affect Behance search?" : "Учитывает ли поиск Behance описание?"}<Icon name="down"/></summary>
          <p>{en ? "Behance searches titles, project tags and creative fields. Use the description to explain your work to a client. " : "Behance ищет по названиям, тегам и творческим направлениям. Описание помогает заказчику понять вашу работу. "}
            <a href={searchInfo} target="_blank" rel="noreferrer">{en ? "Behance search help" : "Справка Behance"}</a></p>
          <Link to="/behance-tag-generator">{en ? "Find relevant tags" : "Подобрать теги"}</Link>
        </details>
        <details><summary>{en ? "How does this work?" : "Как устроен помощник и где хранится текст?"}<Icon name="down"/></summary>
          <p>{en ? "Local rules arrange your facts and add sentence openings. Check the wording and any claims before publishing. Examples are fictional. Use Save in tab to store one draft in this browser session. Delete it on a shared device or take a TXT copy before closing."
            : "Помощник собирает факты в браузере и подбирает начало предложений по правилам. Проверьте формулировки и цифры перед публикацией. Все примеры учебные. По кнопке сохранения во вкладке останется один черновик. На общем устройстве удалите его после работы. Для долгого хранения скачайте TXT."}</p>
        </details>
      </section>
    </main>
  </div>;
}
