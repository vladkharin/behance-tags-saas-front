import { ToolExample } from "../components/ToolExample";
import { archived, findReferences } from "../utils/referenceProjects";
import { Workshop } from "../components/Workshop";
import { useState, useEffect, useLayoutEffect, useContext, useMemo, useRef, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ToolHeader } from "../components/ToolHeader";
import { Icon } from "../components/toolIcons";
import { CompareMonitor } from "../components/CompareMonitor";
import { CaseWorkspace } from "../context/caseWorkspace";
import { useAuditTransfer } from "../context/useAuditTransfer";
import { COMPETITOR_TOOL_PATH, recordCaseToolAction, type CaseToolAction } from "../services/acquisition";
import { copyText } from "../utils/clipboard";
import { downloadDescription } from "../utils/descriptionSession";
import { inspectTags } from "../utils/projectAudit";
import { adjustTags, blank, compareSheet, comparisonText, initialSheet, labels, localDate, sampleSheet, searchGuide,
  validateSheet, type Entry, type Sheet, type Comparison } from "../utils/competitorAnalysis";
import "../styles/title-generator.css";
import "../styles/competitor-analysis.css";

const notes={
  copy:["Отчёт скопирован.","Report copied."],download:["Началось скачивание отчёта.","Report download started."],
  manual:["Скопируйте выделенный текст вручную.","Copy the selected text manually."],
  failure:["Скачивание не началось. Скопируйте отчёт.","Download failed. Copy the report."],
  changed:["Теги изменены в черновике. Повторите сравнение.","Draft tags changed. Run the comparison again."],
};
type ErrorInfo=ReturnType<typeof validateSheet>;
const types=["title","field","tags"] as const;
const publicSearch="https://www.behance.net/search/projects";
const keyOf=(s:string)=>s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu," ");
function scrollToInput(index:number,k:keyof Entry){
  const node=document.getElementById("bm-"+index+"-"+k);
  node?.focus({preventScroll:true});node?.scrollIntoView?.({block:"center"});
}

function EntryForm({entry,index,change,en,sample,error,remove}:{
  entry:Entry;index:number;change:(k:keyof Entry,v:string)=>void;en:boolean;
  sample:boolean;error:ErrorInfo;remove?:()=>void;
}){
  const l=en?1:0;
  const tags=inspectTags(entry.tags);
  const own=index===0;
  const field=(k:keyof Entry)=>{
    const id="bm-"+index+"-"+k;
    const invalid=error?.index===index && error.key===k;
    const shared={className:"ym-disable-keys",autoComplete:"off",id,"aria-invalid":invalid,
      "aria-describedby":invalid?"bm-error":undefined,spellCheck:false,value:entry[k]};
    return <div key={id} className={"ct-field bm-"+k}>
      <label htmlFor={id}>{labels[k][l]}
        <span>{k==="tags"?tags.overflow?en?"Too many":"Много тегов":tags.tags.length+" / 10"
          :k==="date"?en?"When checked":"Когда смотрели"
          :k==="url" && own?en?"Optional for a draft":"Если опубликован":""}</span>
      </label>
      {k==="tags" || k==="title" ? <textarea {...shared} rows={2}
        placeholder={k==="tags"?"coffee, packaging design":own?en?"My project title":"Название моего кейса":en?"Title from the project page":"Название со страницы работы"}
        onChange={e=>change(k,e.target.value)}/>:
        <input {...shared} type={k==="date"?"date":k==="url"?"url":"text"}
          max={k==="date"?localDate():undefined} placeholder={k==="field"?"Packaging, Illustration":k==="url"?"https://www.behance.net/gallery/…":undefined}
          onChange={e=>change(k,e.target.value)}/>}
      {invalid && <p className="bm-error" id="bm-error" role="alert">{error.message}</p>}
      {k==="tags" && !tags.overflow && !!tags.duplicates.length && <p className="ct-under">
        {en?"Counted once":"Учтём один раз"} · {tags.duplicates.slice(0,3).join(", ")}
      </p>}
    </div>;
  };
  return <fieldset className="tg-card bm-entry">
    <legend className="bm-sr">{own?en?"My project":"Мой кейс":(en?"Reference ":"Работа ")+index}</legend>
    <div className="tg-row">
      <h2>{own?en?"My project":"Мой кейс":(en?"Reference ":"Работа ")+index}</h2>
      {remove && <button className="tg-link" type="button" onClick={remove} aria-label={(en?"Remove reference ":"Удалить работу ")+index}>{en?"Remove":"Удалить"}</button>}
      {sample && <span className="ct-badge">{en?"Practice":"Пример"}</span>}
    </div>
    {!sample && <div className="bm-sources">{field("url")}{field("date")}</div>}
    {types.map(field)}
    {!sample && !own && <p className="ct-under">{en?"Use public facts from one project. The link is not fetched.":"Внесите публичные данные одной работы. Страница по ссылке не загружается."}</p>}
  </fieldset>;
}

function ComparisonGrid({view,sample,en}:{view:Comparison;sample:boolean;en:boolean}){
  return <div className="bm-grid" data-count={view.others.length+1}>
    {[view.own,...view.others].map((e,i)=>{
      const match=i?view.matches[i-1]:null;
      const terms=new Set((match?.overlap ?? view.rows.filter(r=>r.mine).map(r=>r.tag)).map(keyOf));
      return <article className="bm-ref" data-owner={!i} key={i}>
        <small>{!i?en?"My project":"Мой кейс":(en?"Reference ":"Работа ")+i}</small>
        <h3>{e.title}</h3>
        <p>{e.field||(en?"Field unknown":"Направление не указано")}</p>
        <div className="bm-pills">{e.tags.length?e.tags.map(tag=><span data-common={terms.has(keyOf(tag))} key={tag}>{tag}</span>):en?"Tag list unknown":"Нет данных о тегах"}</div>
        {match && <p className="bm-reason"><b>{match.related?en?"Included":"Учтено":en?"Excluded":"Исключено"}</b> · {match.reason}</p>}
        <div className="bm-source">
          {sample?en?"Fictional example":"Учебные данные":<>
            {e.url ? <a href={e.url} rel="noreferrer" target="_blank">{!i?en?"My project":"Мой проект":(en?"Source ":"Источник ")+"№"+i} ↗</a>:en?"My draft":"Свой черновик"}
            <p>{archived({...e,tags:e.tags.join(", ")})?en?"BeRanked collection":"Коллекция BeRanked":en?"Entered manually":"Внесено вручную"}{e.date && <> · <time dateTime={e.date}>{en?e.date:e.date.split("-").reverse().join(".")}</time></>}</p>
          </>}
        </div>
      </article>;
    })}
    <p className="bm-caption">{en?"Highlighted tags also appear in your project. Only included projects count towards frequency.":"Выделены совпадения с вашими тегами. Для частоты учитываем только сопоставимые работы."}</p>
  </div>;
}

function Frequency({view,en}:{view:Comparison;en:boolean}){
  if(!view.known.length)return <p className="ct-caption">{en?"No comparable tag lists.":"Нет сопоставимых списков тегов."}</p>;
  return <div className="bm-frequency">
    <h3>{en?"Tags in the selected projects":"Теги в выборке"}</h3>
    <p>{en?"Each project counts once per tag. Missing lists are excluded.":"Каждый тег учитываем один раз на работу. Пропущенные списки исключаем."}</p>
    {view.rows.map(row=><div key={row.tag} className="bm-frequency-row">
      <div><b>{row.tag}</b><small>{(en?"Works ":"Работы ")+row.indices.map(i=>"№"+(i+1)).join(", ")}{row.mine && (en?" · mine too":" · есть у меня")}</small></div>
      <span className="bm-bar"><i style={{width:row.count*100/view.known.length+"%"}}/></span>
      <strong>{row.count} / {view.known.length}</strong>
    </div>)}
  </div>;
}

export function CompetitorAnalysisPage(){
  const {i18n}=useTranslation();
  const en=i18n.language.startsWith("en"),l=en?1:0;
  const {comparison,setComparison,audit}=useContext(CaseWorkspace);
  const {draft,checked,previous,backup}=comparison;
  const current=checked===draft;
  const references=useMemo(()=>draft.sample?[]:findReferences(draft.own),[draft.own,draft.sample]);
  const hasReferences=draft.others.some(row=>Object.values(row).some(s=>s.trim()));
  const [note,setNote]=useState<keyof typeof notes>();
  const [error,setError]=useState<ErrorInfo>(null);
  const [swap,setSwap]=useState("");
  const ref=useRef<HTMLElement>(null),manual=useRef<HTMLTextAreaElement>(null),revision=useRef(0);
  const toAudit=useAuditTransfer();
  const view=useMemo(()=>checked?compareSheet(checked,en):null,[checked,en]);
  const output=checked && view?comparisonText(view,checked.sample,en):"";
  const idea=view?.suggestion.tag;
  const full=(view?.own.tags.length??0)>=10;
  const incoming=audit.checked===audit.data ? audit.checked : null;
  useEffect(()=>()=>{revision.current++;},[]);
  useLayoutEffect(()=>{ if(note==="manual"){manual.current?.focus();manual.current?.select();} },[note]);
  function reset(){
    revision.current++;setNote(undefined);setError(null);setSwap("");
  }
  function observe(action:CaseToolAction,sheet:Sheet){
    void recordCaseToolAction(COMPETITOR_TOOL_PATH,action,sheet.sample?"example":"custom").catch(()=>undefined);
  }
  function focusReport(){
    // A copy fallback or a newer edit must keep focus, even on a slow frame.
    const action = revision.current;
    window.requestAnimationFrame(()=>{
      if (revision.current !== action) return;
      ref.current?.focus({preventScroll:true});
      ref.current?.scrollIntoView?.({block:"start"});
    });
  }
  function edit(next:Sheet){
    reset();setComparison(s=>({...s,draft:next}));
  }
  function entry(index:number,item:Entry){
    return <EntryForm key={index} index={index} entry={item} en={en} error={error} sample={draft.sample}
      change={(k,v)=>{
        const adjusted={...item,[k]:v};
        edit(!index?{...draft,own:adjusted}:{...draft,others:draft.others.map((row,i)=>i===index-1?adjusted:row)});
      }}
      remove={index && draft.others.length>1 ? ()=>edit({...draft,others:draft.others.filter((_,i)=>i!==index-1)}) : undefined}/>;
  }
  function start(next:Sheet,checkExample=false){
    reset();
    const hasData=[draft.own,...draft.others].some(e=>Object.values(e).some(v=>v.trim()));
    setComparison({draft:next,checked:checkExample?next:undefined,backup:hasData&&!draft.sample?draft:backup});
    if(checkExample) {observe("check",next);focusReport();}
    else window.requestAnimationFrame(()=>scrollToInput(0,"title"));
  }
  function submit(e:FormEvent){
    e.preventDefault();reset();
    const issue=validateSheet(draft,en);
    if(issue){setError(issue);scrollToInput(issue.index,issue.key);return;}
    if(!current){
      setComparison({...comparison,checked:draft,previous:checked});
      observe(checked?"recheck":"check",draft);
    }
    focusReport();
  }
  async function copy(){
    if(!current)return;
    const id=++revision.current;
    const ok=await copyText(output);
    if(ok)observe("copy",draft);
    if(id===revision.current)setNote(ok?"copy":"manual");
  }
  function download(){
    if(!current)return;
    revision.current++;
    try{downloadDescription(output,"beranked-comparison.txt");observe("download",draft);setNote("download");}
    catch {setNote("failure");}
  }
  return <div className="tg-page ct-page bm-page" lang={en?"en":"ru"}>
    <ToolHeader en={en} current="competitors"/>
    <main className="tg-width">
      <div className="tg-intro ct-intro">
        <div>
          <h1>{en?<><span>Behance</span> competitor analysis</>:<>Анализ конкурентов на <span>Behance</span></>}</h1>
          <p>{en?"Compare your title, creative fields and tags with up to three similar projects. Pick one edit to test. No sign-up needed."
            :"Сравните название, направления и теги своего кейса с одной, двумя или тремя похожими работами. Выберите одну правку для проверки. Без регистрации."}</p>
        </div>
        <div className="bm-art" aria-hidden="true"><i/><b/><em/><div><Icon name="chart"/></div></div>
      </div>
      <section id="tg-editor" className="ym-hide-content ym-disable-clickmap">
        <div className="bm-toolbar">
          <div>
            <h2>{draft.sample?en?"Practice dataset":"Учебная выборка":en?"Select your references":"Выберите работы для сравнения"}</h2>
            <p>{draft.sample?en?"All projects are fictional. Edits stay in practice mode.":"Все проекты вымышлены. При редактировании сохранится учебный режим.":en?"Use the collection or enter similar projects yourself. Separate tags with commas. Verify each source link.":"Возьмите похожие работы из коллекции или добавьте свои. Разделяйте теги запятыми. Сверьте данные по ссылкам."}</p>
          </div>
          <div>
            {!draft.sample && <button className="bm-action" type="button" onClick={()=>start(sampleSheet(en),true)}>{en?"Compare example":"Сравнить пример"}<Icon name="arrow"/></button>}
            {!draft.sample && <a target="_blank" rel="noreferrer" href={publicSearch}>{en?"Search on Behance":"Поиск на Behance"} ↗</a>}
            {draft.sample && <button className="bm-action" type="button" onClick={()=>{reset();setComparison(backup?{draft:backup}:initialSheet);}}>
              {backup?en?"Back to my data":"К моим данным":en?"Use my projects":"Ввести свои данные"}</button>}
            {backup && !draft.sample && <button className="tg-link" type="button" onClick={()=>{reset();setComparison({draft:backup});}}>{en?"Restore previous entries":"Вернуть предыдущие данные"}</button>}
            <button type="button" className="tg-link" onClick={()=>{reset();setComparison(initialSheet);}}>{en?"Clear all":"Очистить всё"}</button>
          </div>
        </div>
        {incoming && !draft.sample && <div className="bm-import">
          <p>{en?"From the audit":"Из аудита"} · {incoming.title||incoming.field||incoming.tags} {incoming.example && (en?"(sample)":"(пример)")}</p>
          <button type="button" className="tg-link" onClick={()=>start({own:{...blank,title:incoming.title,field:incoming.field,tags:incoming.tags},others:[blank],sample:incoming.example})}>
            {en?"Start a new comparison with these details":"Начать новое сравнение с этими данными"}</button>
        </div>}
        <form onSubmit={submit} noValidate>
          <div className="bm-entries">
            {entry(0,draft.own)}
            {!draft.sample && <section className="case-note bm-selection" aria-labelledby="archive-title">
            <strong id="archive-title">{en?"Find references in the BeRanked collection":"Подобрать примеры из коллекции BeRanked"}</strong>
            <p>{en?"Six projects from 12 Dec 2026. Dashboards, apps and data visualization. No live search.":"Шесть работ от 12 декабря 2026 года. Дашборды, приложения и визуализация данных. Поиск по сохранённой выборке."}</p>
            {!draft.own.title.trim() && !draft.own.tags.trim() ?
              <p>{en?"Enter your title or tags to see suggestions.":"Заполните своё название или теги, чтобы увидеть совпадения."}</p> :
              !references.length ? <p>{en?"No specific matches. Add your own examples below.":"Подходящих работ в выборке нет. Добавьте свои примеры ниже."}</p> :
              <>
                {references.map(({entry,matches})=><p key={entry.url}>
                  <a className="tg-link" target="_blank" rel="noreferrer" href={entry.url}>{entry.title} ↗</a>
                  {" · "}{matches.join(", ")}
                </p>)}
                {hasReferences && <p>{en?"Replaces reference entries. You can restore them.":"Заменит работы для сравнения. Предыдущие данные можно вернуть."}</p>}
                <button className="ct-transfer" type="button" onClick={()=>start({own:draft.own,others:references.map(r=>({...r.entry})),sample:false})}>
                  {en?"Fill in titles, links and tags":"Подставить названия, ссылки и теги"} · {references.length}
                </button>
              </>}
          </section>}
            {draft.others.map((row,i)=>entry(i+1,row))}
          </div>
          {note==="changed" && <p className="ct-status" role="status">{notes.changed[l]}</p>}
          <div className="bm-actions">
            {draft.others.length<3 && <button type="button" className="bm-add" onClick={()=>{
              const index=draft.others.length+1;
              edit({...draft,others:[...draft.others,blank]});
              window.requestAnimationFrame(()=>scrollToInput(index,draft.sample?"title":"url"));
            }}><Icon name="plus"/>{en?"Add reference":"Добавить работу"}</button>}
            <button className="tg-primary" type="submit">{current?en?"Show comparison":"К результатам":checked?en?"Compare again":"Сравнить ещё раз":en?"Compare projects":"Сравнить проекты"}<Icon name="arrow"/></button>
          </div>
          <p className="ct-under"><Icon name="lock"/>{en?"Entries stay in this tab. The text report is sent to Workshop only after confirmation.":"Поля остаются во вкладке. Текст отчёта отправляется в Мастерскую только с вашего подтверждения."}</p>
        </form>
        <section ref={ref} tabIndex={-1} aria-labelledby="bm-heading" className="tg-card bm-report">
          <div className="tg-row">
            <h2 id="bm-heading">{en?"Project comparison":"Сравнение проектов"}</h2>
            {checked?.sample && <span className="ct-badge">{en?"Practice":"Пример"}</span>}
          </div>
          {view && checked ? <>
            {!current && <p className="bm-alert" role="status">{en?"Previous results. Run the comparison after editing.":"Это предыдущий результат. После изменений повторите сравнение."}</p>}
            <p role="status" className="ct-caption">{en?"Comparable projects":"Сопоставимых работ"} · {view.included.length} / {checked.others.length}
              {" · "}{en?"with tag data":"из них с тегами"} · {view.known.length}</p>
            {previous && <div className="bm-delta">
              <strong>{en?"Your tags before":"Ваши теги до правки"}</strong>
              <p>{previous.own.tags || "—"}</p>
              <strong>{en?"After":"После"}</strong><p>{view.own.tags.join(", ") || "—"}</p>
              <p>{en?"This compares drafts. No search positions were measured.":"Сравнение черновиков. Позиции в поиске здесь не измерялись."}</p>
            </div>}
            <ComparisonGrid view={view} sample={checked.sample} en={en}/>
            <div className="bm-bottom">
              <Frequency view={view} en={en}/>
              <div>
                <div className="bm-advice">
                  <h3>{en?"One change to consider":"Одна правка для проверки"}</h3>
                  <p>{view.suggestion.text}</p>
                  {view.evidence && <p>{en?"Seen in":"Встречается в работах"} {view.evidence.indices.map(i=>"№"+(i+1)).join(", ")}</p>}
                  {current && idea && <>
                    {full && <label>{en?"Replace a tag":"Какой тег заменить"}
                      <select value={swap} onChange={e=>setSwap(e.target.value)}>
                        <option value="">{en?"Choose a tag":"Выберите тег"}</option>
                        {view.own.tags.map((t,i)=><option value={i} key={t}>{t}</option>)}
                      </select>
                    </label>}
                    <button className="bm-action" type="button" disabled={full && swap===""} onClick={()=>{
                      edit(adjustTags(draft,idea,swap===""?undefined:Number(swap)));setNote("changed");
                      window.requestAnimationFrame(()=>scrollToInput(0,"tags"));
                    }}>{full?en?"Replace with ":"Заменить на ":en?"Add to draft · ":"В черновик · "}{idea}</button>
                  </>}
                  <p>{en?"Review the original case before editing. Frequency does not measure demand or predict ranking.":"Сверьте правку с содержанием кейса. Частота в выборке не измеряет спрос и не предсказывает позиции."}</p>
                </div>
                <div className="ct-actions">
                  <button type="button" disabled={!current} onClick={()=>void copy()}><Icon name="copy"/>{en?"Copy report":"Скопировать отчёт"}</button>
                  <button type="button" disabled={!current} onClick={download}><Icon name="download"/>{en?"Download TXT":"Скачать TXT"}</button>
                </div>
                {note && note!=="changed" && <p className="ct-status" role="status">{notes[note][l]}</p>}
                {note==="manual" && <textarea ref={manual} aria-label={en?"Report":"Отчёт"} className="ym-disable-keys" readOnly rows={6} value={output}/>}
                {current && <button className="ct-transfer" type="button" onClick={()=>toAudit({
                  title:view.own.title,...(view.own.field?{field:view.own.field}:{}),...(view.own.tags.length?{tags:view.own.tags.join(", ")}:{}),example:draft.sample
                })}>{en?"Send my title, fields and tags to audit":"В аудит с моим названием, направлением и тегами"}<Icon name="arrow"/></button>}
                {current && !checked.sample && <CompareMonitor url={view.own.url} title={view.own.title} en={en}/>}
              </div>
            </div>
          </>:<div className="bm-practice">
            <div><h3>{en?"Linea — coffee packaging":"Linea — упаковка кофе"}</h3>
              <p>{en?"Practice example. Out of three fictional packaging projects, two use coffee packaging. Linea has coffee and packaging design separately. Check whether the narrower phrase describes the work.":"Учебный пример. Вымышленные проекты Ocha, Koyu и Sabi относятся к упаковке. Тег coffee packaging есть у 2 из 3 работ. У Linea стоят отдельно coffee и packaging design. Стоит проверить, подходит ли более точная фраза."}</p>
              <button type="button" className="ct-transfer" onClick={()=>start(sampleSheet(en),true)}>{en?"Try the example":"Посмотреть разбор"}<Icon name="arrow"/></button>
            </div>
            <div className="bm-mock">
              <small>{en?"Practice projects":"Учебные работы"} · Packaging</small>
              <h3>coffee packaging</h3>
              {["Ocha","Koyu","Sabi"].map((name,i)=><div key={name}><span>{name}</span><b data-has={i<2}>{i<2?en?"Included":"Есть тег":en?"Missing":"Нет тега"}</b></div>)}
            </div>
          </div>}
        </section>
      </section>
      <section className="tg-next">
        <div className="tg-next-icon"><Icon name="chart"/></div>
        <div>
          <h2>{en?"Which searches put you ahead?":"По каким запросам вы обгоняете конкурентов?"}</h2>
          <p>{en?"Open the example in a new tab. Your draft stays here.":"Посмотрите пример и рассчитайте расход проверок в новой вкладке. Ваш черновик останется здесь."}</p>
        </div>
        <div className="tg-links"><a href="/#compare" target="_blank" rel="noopener">{en?"Try BeRanked":"Попробовать BeRanked"} ↗</a></div>
      </section>
      <Workshop en={en} tool="competitor" content={current && checked && !checked.sample ? output : ""}/>
      <section className="tg-help">
        <ToolExample en={en} heading={en ? "Choosing comparable packaging projects" : "Какие упаковки сравнивать между собой"} to="/tags/packaging-label" label={en ? "Choosing phrases for a packaging range" : "Подбор фраз для линейки упаковки"}>
          {en ? "For a tea range, choose two projects with several flavors and compare how the front panels distinguish each blend. A single box render is useful for studying presentation instead. If both references use tea packaging, that describes your two examples. It does not measure search volume." : "Для линейки чая возьмите два проекта с несколькими вкусами и сравните, как авторы различают сорта на лицевой стороне пачки. Сравнение с одиночным рендером коробки ответит на другой вопрос — о подаче продукта. Если фраза tea packaging встречается в двух примерах из двух, это наблюдение по вашей паре. По нему нельзя оценить частотность запроса."}
        </ToolExample>
        <details><summary>{en?"How do I choose references?":"Как выбрать похожие работы?"}<Icon name="down"/></summary>
          <p>{en?"Use the same subject and deliverable. For a dashboard, start with dashboards for a similar audience. Check the original links and dates. A shared software tool alone is weak evidence.":"Ищите совпадение задачи и типа работы. Для дашборда начните с дашбордов для похожей аудитории. Проверьте ссылки и даты. Общей программы для дизайна недостаточно."}</p>
          <Link to="/guides/analiz-konkurentov-na-behance-cherez-tegi">{en?"Competitor research guide":"Гайд по анализу конкурентов"}</Link>
        </details>
        <details><summary>{en?"What do the numbers mean?":"О чём говорят цифры?"}<Icon name="down"/></summary>
          <p>{en?"We compare entered titles, fields and phrases. Blank fields are unknown. Links and claims are not verified automatically. A tiny sample cannot prove that a tag affects ranking.":"Сопоставляем введённые названия, направления и фразы. Пропуски означают отсутствие данных. Ссылки и содержание автоматически не проверяются. По небольшой выборке нельзя установить, как тег влияет на выдачу."}</p>
          <a target="_blank" rel="noreferrer" href={searchGuide}>{en?"Behance search guide":"Справка о поиске Behance"}</a>
        </details>
        <details><summary>{en?"How can I test the edit?":"Как проверить эффект правки?"}<Icon name="down"/></summary>
          <p>{en?"Save an initial measurement. Change one thing, then repeat the same queries. Record dates and separate missed measurements from a result outside the range.":"Сохраните первый замер. Измените один элемент и повторите проверку по тем же запросам. Запишите даты. Отдельно отметьте пропущенные измерения и выход за глубину проверки."}</p>
          <Link to="/demo">{en?"Rank tracking demo":"Демо мониторинга"}</Link> · <Link to="/behance-tag-generator">{en?"Tag picker":"Подбор тегов"}</Link>
        </details>
      </section>
    </main>
  </div>;
}
