import { ToolExample } from "../components/ToolExample";
import { Workshop } from "../components/Workshop";
import { useTabDraft } from "../context/caseOwner";
import { useAuditTransfer } from "../context/useAuditTransfer";
import { useContext, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ToolHeader } from "../components/ToolHeader";
import { Icon } from "../components/toolIcons";
import { CaseWorkspace } from "../context/caseWorkspace";
import { CASE_TOOL_PATH, recordCaseToolAction, type CaseToolAction } from "../services/acquisition";
import {
  buildCaseTitles, checkBrief, cleanTitle, isTitleSample, localizeBrief, titleFields, titleLength, titleSamples,
  type TitleBrief, type TitleLanguage, type TitleSelection, type TitleVariant,
} from "../utils/caseTitle";
import { readTitleDraft, storeTitleDraft } from "../utils/titleSession";
import { copyText } from "../utils/clipboard";
import { describeProject } from "../utils/describeProject";
import "../styles/title-generator.css";

const emptyBrief = (language: TitleLanguage): TitleBrief => ({ language, brand: "", work: "", subject: "", detail: "" });
const sampleLabels = { ru: ["Кофе", "Одежда", "Банк"], en: ["Coffee", "Fashion", "Banking"] };
const angles = {
  purpose:["Задача","Use case"],
  brand: ["Бренд", "Brand"], work: ["Работа", "Work"], subject: ["Сфера", "Field"],
  detail: ["Деталь", "Detail"], short: ["Коротко", "Short"],
};
const explanations = {
  purpose:["Покажите, что человек сможет сделать. Этот вариант подходит, если тип продукта виден на обложке.", "Lead with what someone can do. Use this when the cover already shows the product type."],
  brand: ["Знакомое имя видно первым. Дальше читатель видит, что вы сделали.", "Lead with a familiar name, then say what you designed."],
  work: ["Вид работы виден сразу, даже когда конец строки скрыт.", "Keep the deliverable in view even if the ending is clipped."],
  subject: ["Сфера в начале строки поможет читателю узнать свою задачу.", "Put the field first so a client can recognise a relevant project."],
  detail: ["Выделите эту деталь, если можете показать её в самом кейсе.", "Use this angle if your case study shows the detail you lead with."],
  short: ["Подходит, когда остальной контекст уже виден на обложке.", "Works when your cover supplies the remaining context."],
};
type Message = "copied" | "copyManually" | "saved" | "removed" | "unavailable" | "empty";
type Selection = {
  brief: TitleBrief; variants: TitleVariant[]; active: number; edits: Record<number, string>;
};
type EditorSnapshot = { inputs: TitleBrief | null; result: Selection | null };
function sameBrief(a: TitleBrief, b: TitleBrief) {
  return a.brand === b.brand && a.work === b.work && a.subject === b.subject &&
    a.detail === b.detail && a.language === b.language;
}
function selectionFor(brief: TitleBrief, text?: string, index?: number): Selection {
  const variants = buildCaseTitles(brief);
  const active = index !== undefined && variants[index] ? index : Math.max(0, variants.findIndex(v => v.text === text));
  return { brief, variants, active, edits: text ? { [active]: text } : {} };
}

export function TitleGeneratorPage() {
  const toAudit=useAuditTransfer();
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const lang = en ? "en" : "ru";
  const l = en ? 1 : 0;
  const navigate = useNavigate();
  const workspace = useContext(CaseWorkspace);
  const { key, state } = useLocation();
  const [undo, setUndo] = useState<EditorSnapshot[]>([]);
  const [inputs, setBrief] = useState<TitleBrief | null>(() => workspace.title?.brief ?? null);
  const brief = inputs ?? emptyBrief(lang);
  const [result, setResult] = useState<Selection | null>(() =>
    workspace.title ? selectionFor(workspace.title.brief, workspace.title.text, workspace.title.active) : null);
  const [stored, setStored, saveInTab] = useTabDraft(readTitleDraft, storeTitleDraft);
  const [issue, setIssue] = useState<ReturnType<typeof checkBrief>>();
  const [notice, setNotice] = useState<Message>();
  const output = useRef<HTMLElement>(null);
  const titleField = useRef<HTMLTextAreaElement>(null);
  const sequence = useRef(0);
  const current = result?.variants[result.active];
  const text = result && current ? result.edits[result.active] ?? current.text : "";
  const finalTitle = cleanTitle(text);
  const example = result ? isTitleSample(result.brief) : false;
  const stale = result && !sameBrief(localizeBrief(brief, brief.language), result.brief);
  const hints = finalTitle ? describeProject(finalTitle).tags.slice(0, 3) : [];
  const labels = {
    brand: en ? "Brand or project" : "Бренд или проект",
    work: en ? "What did you design?" : "Что вы сделали?",
    subject: en ? "Subject or industry" : "Продукт или сфера",
    detail: en ? "Distinctive detail" : "Особенность работы",
  };
  const errors = {
    work: en ? "Enter the type of work, for example packaging design." : "Укажите вид работы, например дизайн упаковки.",
    punctuation: en ? "Use words in each filled field." : "В каждом заполненном поле нужны слова.",
    link: en ? "Remove links and email addresses." : "Уберите ссылки и адреса почты.",
    specific: en ? "Add a brand, subject or detail that adds new information." : "Добавьте бренд, сферу или деталь, которая ещё не указана в виде работы.",
  };
  const messages = {
    copied: en ? "Title copied." : "Название скопировано.",
    copyManually: en ? "Select and copy the title manually." : "Выделите название и скопируйте вручную.",
    saved: en ? "Draft saved in this tab." : "Черновик сохранён в этой вкладке.",
    removed: en ? "Saved draft removed." : "Сохранённый черновик удалён.",
    unavailable: en ? "Storage unavailable. Copy your title before leaving." : "Хранилище недоступно. Скопируйте название до ухода со страницы.",
    empty: en ? "Enter your final title." : "Введите итоговое название.",
  };
  const langIndex = brief.language === "ru" ? 0 : 1;
  const clearNotice = () => { sequence.current++; setNotice(undefined); setIssue(undefined); };
  function observe(action: CaseToolAction, isExample = example) {
    void recordCaseToolAction(CASE_TOOL_PATH, action, isExample ? "example" : "custom").catch(() => undefined);
  }
  function update(next: TitleBrief) {
    clearNotice(); setBrief(next);
  }
  function showResult() {
    if (!window.matchMedia?.("(max-width: 820px)").matches) return;
    window.requestAnimationFrame(() => {
      output.current?.focus({ preventScroll: true });
      output.current?.scrollIntoView?.({ block: "start" });
    });
  }
  function rememberEditor() {
    if (result || brief.brand || brief.work || brief.subject || brief.detail) {
      setUndo(history => [...history.slice(-9), { inputs, result }]);
    }
  }
  function undoReplacement() {
    const saved = undo.at(-1);
    if (!saved) return;
    clearNotice();
    setBrief(saved.inputs);
    setResult(saved.result);
    setUndo(history => history.slice(0, -1));
    if (saved.result) showResult();
    else document.getElementById("ct-work")?.focus();
  }
  function generate(raw: TitleBrief, active?: number) {
    clearNotice();
    const b = localizeBrief(raw, raw.language);
    const error = checkBrief(b);
    if (error) {
      setIssue(error);
      if (error === "work") document.getElementById("ct-work")?.focus();
      return;
    }
    const replaceResult = !result || !sameBrief(result.brief, b);
    if ((result && replaceResult) || !sameBrief(localizeBrief(brief, brief.language), b)) rememberEditor();
    setBrief(b);
    if (replaceResult) setResult(selectionFor(b, undefined, active));
    observe("generate", isTitleSample(b));
    showResult();
  }
  function submit(e: FormEvent) { e.preventDefault(); generate(brief); }
  function restore(saved: TitleSelection) {
    rememberEditor();
    clearNotice(); setBrief(saved.brief); setResult(selectionFor(saved.brief, saved.text, saved.active)); showResult();
  }
  function selected(): TitleSelection | null {
    if (!result || stale) return null;
    if (!finalTitle || !/[\p{L}\p{N}]/u.test(finalTitle)) {
      setNotice("empty"); titleField.current?.focus(); return null;
    }
    return { brief: result.brief, text: finalTitle, example, active: result.active };
  }
  async function copy() {
    const item = selected();
    if (!item) return;
    const rev = ++sequence.current;
    const ok = await copyText(item.text);
    if (ok) observe("copy");
    if (rev !== sequence.current) return;
    setNotice(ok ? "copied" : "copyManually");
    if (!ok) titleField.current?.select();
  }
  function save() {
    const item = selected();
    if (!item) return;
    clearNotice();
    if (!saveInTab(item)) return setNotice("unavailable");
    workspace.keepTitle(item);
    setStored(item); setNotice("saved"); observe("save");
  }
  function transfer(toDescription = false) {
    const item = selected();
    if (!item) return;
    workspace.keepTitle(item); observe(toDescription ? "to_description" : "to_tags");
    const returnTo = toDescription && typeof state?.caseWritingKey === "string"
      && workspace.writing.read(state.caseWritingKey)
      ? { caseWritingKey: state.caseWritingKey } : {};
    navigate(toDescription ? "/behance-description-generator" : "/behance-tag-generator", {
      state: { caseTitleKey: key, ...returnTo },
    });
  }
  function clearForm() {
    clearNotice(); setBrief(null); setResult(null); setUndo([]); workspace.keepTitle(null);
    document.getElementById("ct-work")?.focus();
  }
  const firstExample = localizeBrief(titleSamples[0], brief.language);
  const sampleVariants = buildCaseTitles(firstExample);
  const mixedLanguage = brief.language === "en" && /[а-яё]/i.test([brief.work, brief.subject, brief.detail].join(" "));
  return <div className="tg-page ct-page" lang={lang}>
    <ToolHeader en={en} current="titles" />
    <main className="tg-width">
      <div className="tg-intro ct-intro">
        <div>
          <h1>{en ? <><span>Behance</span> project title generator</> : <>Генератор названий для <span>Behance</span></>}</h1>
          <p>{en ? "Compare title ideas, edit your favorite and find matching tags. Free, no sign-up."
            : "Сравните варианты, отредактируйте название и подберите теги. Бесплатно, без регистрации."}</p>
        </div>
        <div className="ct-art" aria-hidden="true"><i>Aa</i><b>T</b><em>✦</em></div>
      </div>
      <div id="tg-editor" className="tg-panels ct-grid ym-hide-content ym-disable-clickmap">
        <form className="tg-card ct-form ym-disable-submit" autoComplete="off" onSubmit={submit}>
          <div className="tg-row">
            <h2>{en ? "Your project" : "Ваш проект"}</h2>
            <div className="ct-lang" role="group" aria-label={en ? "Title language" : "Язык названия"}>
              {(["ru", "en"] as const).map(language => <button key={language} type="button"
                aria-pressed={brief.language === language} onClick={() => update(localizeBrief(brief, language))}>
                {language.toUpperCase()}</button>)}
            </div>
          </div>
          <p className="ct-caption">{en ? "Select a title language. Custom phrases keep their original spelling."
            : "Выберите язык названия. Свои фразы вводите на нужном языке."}</p>
          {(["work", "brand", "subject", "detail"] as const).map(field =>
            <div className="ct-field" key={field}>
              <label htmlFor={"ct-" + field}>{labels[field]}
                {field === "brand" && <span>{en ? "Optional" : "Необязательно"}</span>}
              </label>
              <input id={"ct-" + field} value={brief[field]} placeholder={firstExample[field]}
                list={field === "brand" ? undefined : "ct-list-" + field}
                className="ym-disable-keys" autoComplete="off" maxLength={90} spellCheck={false}
                aria-invalid={field === "work" && issue === "work"}
                aria-describedby={issue ? "ct-issue" : undefined}
                onChange={e => update({ ...brief, [field]: e.target.value })} />
              {field !== "brand" && <datalist id={"ct-list-" + field}>
                {titleFields[field].map(pair => <option value={pair[langIndex]} key={pair[0]}/>)}
              </datalist>}
            </div>)}
          <div className="tg-examples ct-samples">
            <span>{en ? "Examples" : "Примеры"}</span>
            {titleSamples.map((sample, index) => <button type="button" key={sample.brand}
              onClick={() => generate(localizeBrief(sample, brief.language))}>{sampleLabels[lang][index]}</button>)}
          </div>
          {issue && <p id="ct-issue" role="alert" tabIndex={-1} ref={node => {
            if (node && issue !== "work") node.focus();
          }}>{errors[issue]}</p>}
          {mixedLanguage && <p className="ct-caption">{en
            ? "Some terms are still in Russian. Translate them manually if needed."
            : "Часть фраз осталась на русском. При необходимости переведите их вручную."}</p>}
          <button type="submit" className="tg-primary"><Icon name="spark"/>{en ? "Generate titles" : "Предложить названия"}</button>
          <div className="ct-under"><Icon name="lock"/>{en ? "Cloud saving requires your confirmation." : "В облако сохраняем только с вашего подтверждения."}
            <button type="button" onClick={clearForm}>{en ? "Clear" : "Очистить"}</button></div>
        </form>

        <section className="tg-card ct-results tg-result" tabIndex={-1} ref={output} aria-label={en ? "Title ideas" : "Варианты названия"}>
          <div className="tg-row">
            <h2>{en ? "Title ideas" : "Варианты названия"}</h2>
            {(!result || example) && <span className="ct-badge">{en ? "Example" : "Пример"}</span>}
          </div>
          <p className="ct-caption" aria-live="polite">{!result
            ? en ? "An example for Tierra coffee. Fill in the form for your own project." : "Образец для кофе Tierra. Заполните форму для своего кейса."
            : stale ? en ? "Your brief changed. Generate titles again to use the new details." : "Данные изменились. Нажмите «Предложить названия», чтобы обновить варианты."
            : en ? "Choose an angle and adjust the wording below." : "Выберите акцент и отредактируйте формулировку ниже."}</p>
          {undo.length > 0 && <button className="ct-reset" type="button" onClick={undoReplacement}>
            <Icon name="undo"/>{en ? "Undo replacement" : "Вернуть предыдущую версию"}
          </button>}
          <div className="ct-options">
            {(result?.variants ?? sampleVariants).map((variant,i) =>
              <button type="button" className="ct-choice" key={variant.angle}
                aria-pressed={i === (result?.active ?? 0)} disabled={!!stale}
                onClick={() => {
                  clearNotice();
                  if (!result) generate(firstExample, i);
                  else setResult({ ...result, active: i });
                }}>
                <span className="ct-mark" aria-hidden="true"/>
                <span><small>{angles[variant.angle][l]}</small><b lang={result?.brief.language ?? brief.language}>{variant.text}</b></span>
              </button>)}
          </div>
          {current && result ? <>
            <p className="ct-note">{explanations[current.angle][l]}</p>
            <div className="ct-field ct-final">
              <label htmlFor="ct-final">{en ? "Final title" : "Итоговое название"}<span>{titleLength(text)} {en ? "characters" : "зн."}</span></label>
              <textarea ref={titleField} id="ct-final" value={text} rows={2} maxLength={400}
                className="ym-disable-keys" autoComplete="off" disabled={!!stale}
                onChange={event => {
                  clearNotice();
                  setResult({ ...result, edits: { ...result.edits, [result.active]:event.target.value } });
                }}/>
              {text !== current.text && <button className="ct-reset" type="button" disabled={!!stale} onClick={() => {
                clearNotice(); setResult({ ...result, edits: { ...result.edits, [result.active]:current.text } });
              }}>{en ? "Reset wording" : "Вернуть исходный текст"}</button>}
            </div>
            {finalTitle && <div className="ct-preview">
              <span>{en ? "Narrow card preview" : "Пример в узкой карточке"}</span>
              <b lang={result.brief.language}>{finalTitle}</b>
            </div>}
            {hints.length > 0 && <div className="ct-hints">
              <span>{en ? "Related tags" : "Близкие теги"}</span>
              {hints.map(item => <span lang="en" key={item.tag}>{item.tag}</span>)}
            </div>}
            <div className="ct-actions">
              <button type="button" disabled={!!stale} onClick={copy}><Icon name="copy"/>{en ? "Copy" : "Скопировать"}</button>
              <button type="button" disabled={!!stale} onClick={save}>{stored
                ? en ? "Replace draft" : "Обновить черновик" : en ? "Save in tab" : "Сохранить во вкладке"}</button>
            </div>
            <button type="button" className="ct-transfer" disabled={!!stale} onClick={() => {
              const item=selected();
              if(item){workspace.keepTitle(item);toAudit({title:item.text,example:item.example});}
            }}>{en?"Send title to audit":"Перенести название в аудит"} <Icon name="arrow"/></button>
            <button type="button" className="ct-transfer" disabled={!!stale} onClick={() => transfer(true)}>
              {en ? "Use this title in a description" : "Перенести название в описание"} <Icon name="arrow"/>
            </button>
            <button type="button" className="ct-transfer" disabled={!!stale} onClick={() => transfer()}>
              {en ? "Use this title to find tags" : "Перенести название в подбор тегов"} <Icon name="arrow"/>
            </button>
          </> : <div className="ct-start">
            <p>{en ? "A known brand can lead. For a new name, try putting the work first." : "Узнаваемый бренд можно поставить первым. Если он новый, начните с вида работы."}</p>
            <button type="button" onClick={() => generate(firstExample)}>{en ? "Try this example" : "Разобрать пример"} <Icon name="arrow"/></button>
          </div>}
          <div role="status" className="ct-status">{notice && messages[notice]}</div>
          {stored && <div className="ct-saved">
            <p>{en ? "Draft in this tab" : "Черновик во вкладке"}</p><strong>{stored.text}</strong>
            <button type="button" onClick={() => restore(stored)}>{en ? "Load draft" : "Открыть черновик"}</button>
            <button type="button" onClick={() => {
              clearNotice();
              if (!saveInTab(null)) return setNotice("unavailable");
              setStored(null); setNotice("removed");
            }}>{en ? "Delete draft" : "Удалить черновик"}</button>
          </div>}
        </section>
      </div>
      <Workshop en={en} tool="title" content={current && !example && !stale ? finalTitle : ""}/>
      <section id="ct-examples" className="tg-cases">
        <h2>{en ? "Examples of Behance project titles" : "Примеры названий проектов на Behance"}</h2>
        <div className="tg-case-grid">
          {titleSamples.map((sample,i) => {
            const b = localizeBrief(sample, lang);
            const variant = buildCaseTitles(b)[i];
            return <article key={b.brand}>
              <h3>{variant.text}</h3>
              <p>{[b.work,b.subject,b.detail].join(" · ")}</p>
              <p className="tg-case-reason">{explanations[variant.angle][l]}</p>
            </article>;
          })}
        </div>
      </section>
      <section className="tg-help">
        <ToolExample en={en} heading={en ? "How to refine “Fintech App”" : "Как уточнить название «Fintech App»"} to="/tags/ui-ux-design" label={en ? "Interface vocabulary" : "Примеры фраз для интерфейсов"}>
          {en ? "For a case about spending plans and category limits, try “Budget planner for freelancers — mobile app UI”. The first words identify the task and audience. Drop “for freelancers” if the product has no features specific to freelance work." : "Если в кейсе показаны планирование расходов и лимиты по категориям, попробуйте «Budget planner for freelancers — mobile app UI». До тире понятны задача и аудитория. Уберите «for freelancers», если в проекте нет функций специально для фрилансеров."}
        </ToolExample>
        <details><summary>{en ? "How should I name a Behance project?" : "Как назвать проект на Behance?"}<Icon name="down"/></summary>
          <p>{en ? "Name what you made and one detail that distinguishes it. Check the first words in the narrow preview. It is an illustration of clipping, not an exact Behance layout."
            : "Назовите вид работы и одну отличительную деталь. Проверьте, остались ли они понятны в начале строки. Узкая карточка условно показывает, как может обрезаться текст."}</p>
          <Link to="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">{en ? "Guide to presenting a project" : "Гайд по оформлению кейса"}</Link>
        </details>
        <details><summary>{en ? "How does the generator work?" : "Как работает генератор?"}<Icon name="down"/></summary>
          <p>{en ? "The tool combines your facts using local templates and a bilingual dictionary. Free text is kept as entered. No search volume or ranking predictions. The projects above are examples."
            : "Генератор комбинирует ваши данные по шаблонам и словарю в браузере. Незнакомые фразы остаются как введены. Популярность запросов и позиции не прогнозируются. Примеры выше учебные."}</p>
        </details>
        <details><summary>{en ? "Where is my draft?" : "Где хранится черновик?"}<Icon name="down"/></summary>
          <p>{en ? "Save one draft in this tab. It includes your inputs and final title. Delete it on a shared device or copy it before closing. Sending the title to the tag picker does not publish or edit a Behance project."
            : "Можно сохранить одну версию исходных полей и итогового названия в этой вкладке. На общем устройстве удалите черновик после работы. Перед закрытием скопируйте название. Перенос в подбор тегов ничего не публикует на Behance."}</p>
          <Link to="/behance-tag-generator">{en ? "Open tag generator" : "Открыть подбор тегов"}</Link>
        </details>
      </section>
    </main>
  </div>;
}
