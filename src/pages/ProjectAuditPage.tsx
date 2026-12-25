import { ToolExample } from "../components/ToolExample";
import { MonitoredCase } from "../components/MonitoredCase";
import { Workshop } from "../components/Workshop";
import { useMemo, useState, useRef, useContext, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ToolHeader } from "../components/ToolHeader";
import { Icon } from "../components/toolIcons";
import { CaseWorkspace } from "../context/caseWorkspace";
import { AUDIT_TOOL_PATH, recordCaseToolAction, type CaseToolAction } from "../services/acquisition";
import { decodeCover } from "../utils/coverImage";
import { errorText, isKnown, type ErrorKey } from "../utils/coverErrors";
import { previewCover } from "../utils/coverCanvas";
import { center, formatSize } from "../utils/coverAnalysis";
import { copyText } from "../utils/clipboard";
import { downloadDescription } from "../utils/descriptionSession";
import { acceptAudit, auditExample, auditSources, auditText, topicSummary, changesSince, emptySession, filled, inspectTags, labels, levels, runAudit,
  type AuditData, type AuditKey, type AuditSession, type Finding } from "../utils/projectAudit";
import "../styles/title-generator.css";
import "../styles/project-audit.css";

const notes={
  empty:["Добавьте хотя бы одно поле или обложку. Можно начать с примера.","Enter at least one field or choose an image. You can try the example."],
  copied:["Отчёт и данные проекта скопированы.","Report and project details copied."],
  manual:["Выделенный отчёт можно скопировать вручную.","Copy the selected report manually."],
  downloaded:["Началось скачивание отчёта.","Report download started."],
  failed:["Скачивание не началось. Скопируйте отчёт.","Download failed. Copy the report instead."],
  merged:["Данные перенесены. Проверьте, что всё относится к одному кейсу.","Details transferred. Check that the fields describe one project."],
  trimmed:["Повторы удалены. Проверьте список и повторите аудит.","Repeated tags removed. Review the list and run the audit again."],
};
const hints={
  title:["Например, Linea — упаковка кофе","E.g. Linea — coffee packaging"],
  description:["Что за задача, что именно сделали вы, что получилось","The brief, your contribution and the outcome"],
  field:["Как в Creative Fields, например Packaging","As listed in Creative Fields, e.g. Packaging"],
  tags:["coffee packaging, packaging design, label design","coffee packaging, packaging design, label design"],
  caption:["Пакет кофе с оранжевой этикеткой","Coffee bag with an orange label"],
};
const paths={
  title:"/behance-title-generator",description:"/behance-description-generator",
  tags:"/behance-tag-generator",cover:"/behance-cover-checker",
};
function Proof({data,en}:{data:AuditData;en:boolean}) {
  const c=data.cover;
  if(!c) return null;
  return <div className="pa-proof">
    {c.thumbnail && <img src={c.thumbnail} alt={en?"Selected thumbnail":"Выбранная миниатюра"} width={202} height={158}/>}
    <div><b>{formatSize(c.report.source)} px</b>
      <p>{c.fixture?en?"Sample dimensions only":"Только учебные размеры":c.report.frame.fit?en?"Full image":"Целиком":(en?"Crop ":"Кадр ")+formatSize(c.report.crop)+" px"}</p>
    </div>
  </div>;
}
function Delta({items,old,en}:{items:Finding[];old:Finding[];en:boolean}) {
  const {cleared,added}=changesSince(items,old);
  return <div className="pa-delta">
    <strong>{en?"Before":"Было"} {old.length} → {en?"now":"стало"} {items.length}</strong>
    <p>{en?"No longer flagged":"Снято"} {cleared.length} · {en?"new":"новых"} {added.length}</p>
    {cleared.length>0 && <details>
      <summary>{en?"What changed":"Какие замечания сняты"}<Icon name="down"/></summary>
      <ul>{cleared.map(x=><li key={x.id}>{x.text}</li>)}</ul>
    </details>}
  </div>;
}
function inspectFocus(key:AuditKey){
  const node=document.getElementById("pa-"+key);
  node?.focus({preventScroll:true});node?.scrollIntoView?.({block:"center"});
}

export function ProjectAuditPage() {
  const {i18n}=useTranslation();
  const en=i18n.language.startsWith("en"),l=en?1:0;
  const {audit,setAudit,review:{backup,setBackup}}=useContext(CaseWorkspace);
  const {data,checked,previous,offer}=audit;
  const [issue,setIssue]=useState<ErrorKey>();
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState<keyof typeof notes>();
  const epoch=useRef(0),revision=useRef(0);
  const result=useRef<HTMLElement>(null),manual=useRef<HTMLTextAreaElement>(null);
  const current=checked && checked===data;
  const findings=useMemo(()=>checked?runAudit(checked,en):[],[checked,en]);
  const previousItems=useMemo(()=>previous?runAudit(previous,en):undefined,[previous,en]);
  const report=checked?auditText(checked,findings,en,previousItems):"";
  const tags=inspectTags(data.tags);
  useEffect(()=>()=>{epoch.current++;revision.current++;},[]);
  useEffect(()=>{
    if(note==="manual"){manual.current?.focus();manual.current?.select();}
  },[note]);
  function track(action:CaseToolAction,item:AuditData){
    void recordCaseToolAction(AUDIT_TOOL_PATH,action,item.example?"example":"custom").catch(()=>undefined);
  }
  function change(update:Partial<AuditData>){
    revision.current++;setNote(undefined);
    setAudit(s=>({...s,data:{...s.data,...update}}));
  }
  function replace(next:AuditSession,undo=true){
    if(undo && (filled(audit.data)||audit.checked))setBackup({...audit,offer:undefined});else setBackup(undefined);
    epoch.current++;revision.current++;setBusy(false);setIssue(undefined);setNote(undefined);
    setAudit(next);
  }
  function reveal(){
    // A copy fallback or a newer edit must keep focus, even on a slow frame.
    const action = revision.current;
    window.requestAnimationFrame(()=>{
      if (revision.current !== action) return;
      result.current?.focus({preventScroll:true});
      result.current?.scrollIntoView?.({block:"start"});
    });
  }
  async function pick(file?:File) {
    if(!file)return;
    const id=++epoch.current;
    revision.current++;setIssue(undefined);setNote(undefined);setBusy(true);
    try {
      const bitmap=await decodeCover(file);
      try {
        if(id!==epoch.current)return;
        const cover=previewCover(bitmap,center,false,false);
        revision.current++;setNote(undefined);
        setAudit(s=>({...s,data:{...s.data,cover,
          caption:data.cover && data.caption===s.data.caption ? "" : s.data.caption}}));
      } finally {bitmap.close();}
    } catch(err) {
      if(id===epoch.current)setIssue(err instanceof Error && isKnown(err.message)?err.message:"decode");
    } finally {if(id===epoch.current)setBusy(false);}
  }
  function check(e:FormEvent){
    e.preventDefault();
    if(busy||offer)return;
    if(!filled(data)){setNote("empty");inspectFocus("title");return;}
    if(!current){
      revision.current++;setNote(undefined);
      const comparable=checked && checked.example===data.example;
      setAudit({data,checked:data,previous:comparable?checked:undefined});
      track(comparable?"recheck":"check",data);
    }
    reveal();
  }
  function example(after=false){
    const sample=auditExample(en,after);
    if(after){
      revision.current++;setNote(undefined);setIssue(undefined);
      setAudit({data:sample,checked:sample,previous:auditExample(en)});
    }else replace({data:sample,checked:sample});
    track(after?"recheck":"check",sample);
    reveal();
  }
  async function copy(){
    if(!current || busy || offer)return;
    const id=++revision.current;
    const ok=await copyText(report);
    if(ok)track("copy",data);
    if(id===revision.current)setNote(ok?"copied":"manual");
  }
  function download(){
    if(!current || busy || offer)return;
    revision.current++;
    try{downloadDescription(report,"beranked-audit.txt");track("download",data);setNote("downloaded");}
    catch {setNote("failed");}
  }
  function input(k:keyof typeof hints,rows=0) {
    const props={id:"pa-"+k,value:data[k],placeholder:hints[k][l],className:"ym-disable-keys",autoComplete:"off",spellCheck:false};
    return <div className="ct-field">
      <label htmlFor={props.id}>{labels[k][l]}
        <span>{k==="tags"?tags.overflow ? en?"Long list":"Длинный список" : tags.count+" / 10":k==="field" || k==="title"?en?"Required on Behance":"Нужно на Behance":k==="caption"?en?"In your words":"Вашими словами":en?"For readers":"Для читателя"}</span>
      </label>
      {rows?<textarea {...props} rows={rows} onChange={e=>change({[k]:e.target.value})}/>:
        <input {...props} onChange={e=>change({[k]:e.target.value})}/>}
      {k==="tags" && <p className="ct-under">{en?"Use commas, semicolons or new lines.":"Разделяйте запятыми, точкой с запятой или переносом строки."}
        {!!tags.duplicates.length && !tags.overflow && <button type="button" onClick={()=>{change({tags:tags.tags.join(", ")});setNote("trimmed");}}>
          {en?"Remove repeats":"Убрать повторы"} ({tags.duplicates.length})</button>}</p>}
    </div>;
  }
  return <div className="tg-page ct-page pa-page" lang={en?"en":"ru"}>
    <ToolHeader current="audit" en={en}/>
    <main className="tg-width">
      <div className="tg-intro ct-intro">
        <div><h1>{en?<><span>Behance</span> project audit</>:<>Аудит кейса <span>Behance</span></>}</h1>
          <p>{en?"Check the title, creative field, description, tags and cover before publishing. Edit the project here and compare your checks."
            :"Сверьте название, направление, описание, теги и обложку перед публикацией. Исправьте замечания здесь же и сравните две проверки."}</p>
        </div>
        <div aria-hidden="true" className="pa-art"><i/><b><i/><i/><i/></b><em><Icon name="check"/></em></div>
      </div>
      <div id="tg-editor" className="ym-hide-content ym-disable-clickmap">
        {offer && <section className="tg-card pa-offer">
          <h2>{en?"Add to the current project?":"Добавить к текущему кейсу?"}</h2>
          <p>{en?"These fields will be replaced. Check the project before adding.":"Эти поля будут заменены. Сверьте проект перед переносом."}
            {offer.example && (en?" This includes sample data.":" Среди данных есть учебный пример.")}
            {offer.cover && (en?" The previous subject will be cleared.":" Старую подпись обложки уберём.")}</p>
          {(["title","field","description","tags"] as const).map(k=>offer[k] && <p key={k}><strong>{labels[k][l]}</strong> · {offer[k]}</p>)}
          {offer.cover && <Proof data={{...data,cover:offer.cover}} en={en}/>}
          <div className="ct-actions">
            <button type="button" onClick={()=>{replace(acceptAudit(audit));setNote("merged");}}>{en?"Add to this project":"Добавить к кейсу"}</button>
            <button type="button" onClick={()=>replace(acceptAudit(audit,true))}>{en?"Start a new project":"Начать новый кейс"}</button>
            <button type="button" onClick={()=>setAudit({...audit,offer:undefined})}>{en?"Cancel":"Отмена"}</button>
          </div>
        </section>}
        <div className="tg-panels ct-grid pa-grid">
          <form className="tg-card" onSubmit={check}>
            <div className="tg-row">
              <h2>{en?"Your project":"Данные кейса"}</h2>
              {(filled(data) || backup || checked) && <button className="tg-link" type="button" onClick={()=>{replace(emptySession,false);inspectFocus("title");}}>
                {en?"Clear all":"Очистить всё"}</button>}
            </div>
            <MonitoredCase en={en} disabled={busy||!!offer} replacing={filled(data)} onSelectCase={next=>{replace({data:next});inspectFocus("title");}}/>
            {backup && <button type="button" className="ct-transfer" onClick={()=>replace(backup,false)}><Icon name="undo"/>
              {en?"Restore previous entries":"Вернуть предыдущие данные"}</button>}
            {data.example && <p className="pa-example-note">{en?"Contains sample data. Clear the form before starting your project.":"Есть учебные данные. Для своего кейса очистите форму."}</p>}
            {note && ["merged","trimmed"].includes(note) && <p className="ct-status" role="status">{notes[note][l]}</p>}
            {input("title",2)}{input("field")}{input("description",4)}{input("tags",2)}
            <div className="ct-field pa-file">
              <label htmlFor="pa-cover">{labels.cover[l]} <span>{en?"JPG, PNG, WebP · up to 20 MiB":"JPG, PNG, WebP · до 20 МиБ"}</span></label>
              <input id="pa-cover" className="ym-disable-keys" type="file" accept="image/jpeg,image/png,image/webp"
                onChange={event=>{void pick(event.target.files?.[0]);event.target.value="";}}/>
              <label htmlFor="pa-cover"><Icon name="up"/>
                {busy?en?"Reading…":"Читаю файл…":data.cover?en?"Replace cover":"Заменить обложку":en?"Check a cover":"Выбрать обложку"}</label>
              {data.cover && <button type="button" className="ct-reset" onClick={()=>{epoch.current++;setBusy(false);setIssue(undefined);change({cover:null,caption:""});}}>
                {en?"Remove cover and subject":"Удалить обложку и подпись"}</button>}
            </div>
            {issue && <p role="alert" className="pa-error">{errorText[issue][l]} {data.cover && (en?"Previous cover kept.":"Осталась предыдущая обложка.")}</p>}
            <Proof data={data} en={en}/>
            {input("caption",2)}
            <p className="ct-caption">{en?"This text helps compare topics. The checker reads pixels and sizes only.":"Эта строка нужна, чтобы сверить тему кейса. По изображению проверяем только размер и пиксели миниатюры."}</p>
            {note==="empty" && <p role="alert" className="pa-error">{notes[note][l]}</p>}
            <button className="tg-primary" type="submit" disabled={busy || !!offer}><Icon name="check"/>
              {current?en?"View report":"Показать отчёт":checked?en?"Check again":"Проверить ещё раз":en?"Check project":"Проверить кейс"}</button>
            <p className="ct-under"><Icon name="lock"/>{en ? "Images stay in this tab. Saving a text report requires your confirmation." : "Изображения остаются во вкладке. Сохранение отчёта требует подтверждения."}</p>
          </form>
          <section className="tg-card pa-results" tabIndex={-1} ref={result} aria-labelledby="pa-result-heading">
            <div className="tg-row">
              <h2 id="pa-result-heading">{en?"What to fix":"Что исправить в кейсе"}</h2>
              {checked?.example && <span className="ct-badge">{en?"Example":"Пример"}</span>}
            </div>
            {!checked?<div className="pa-empty">
              <div className="pa-linea" aria-hidden="true"><div>Linea<span>COFFEE</span></div><i/><i/></div>
              <h3>{en?"Linea — coffee packaging":"Linea — упаковка кофе"}</h3>
              <p>{en?"The title says coffee packaging. The description mentions a banking app, the cover is too small and three tags repeat. See how each edit changes the report.":"В названии упаковка кофе, в описании банковское приложение. Обложка мала, три тега повторяются. Посмотрите, как меняется отчёт после правок."}</p>
              <button className="ct-transfer" type="button" disabled={busy||!!offer} onClick={()=>example()}>
                {en?"Check the example":"Проверить пример"}<Icon name="arrow"/></button>
            </div>:<>
              {!current && <p className="pa-example-note" role="status">{en?"You are viewing an old check. Check again to update the report.":"Показан предыдущий отчёт. После правок повторите проверку."}</p>}
              {previousItems && <Delta items={findings} old={previousItems} en={en}/>}
              <p className="ct-caption" role="status">
                {findings.length?(en?"Items to review":"Пунктов для проверки")+" · "+findings.length
                  : en?"No triggers in these checks. Review the project before publishing.":"По этим правилам замечаний нет. Просмотрите кейс перед публикацией."}
              </p>
              <aside className="case-note" data-warn={findings.some(i=>i.id==="topic-description"||i.id==="topic-title")}>
                <strong>{en?"Title and description":"Название и описание"}</strong>
                <p>{topicSummary(checked,findings,en)}</p>
                <small>{en?"Local word matching · No AI or fact checking":"Сверка слов в браузере · Без ИИ и проверки фактов"}</small>
              </aside>
              <ol className="pa-findings">
                {findings.map((item,i)=><li data-level={item.level} key={item.id}>
                  <span>{i+1}</span><div>
                    <b>{levels[item.level][l]} · {labels[item.field][l]}</b>
                    <p>{item.text}</p>
                    <button className="ct-reset" type="button" onClick={()=>inspectFocus(item.field)}>{en?"Edit":"Изменить"}</button>
                    {item.source && <a href={auditSources[item.source]} target="_blank" rel="noreferrer">Behance ↗</a>}
                  </div>
                </li>)}
              </ol>
              {data.example && current && data.cover?.fixture && [true,false].some(lang=>JSON.stringify(data)===JSON.stringify(auditExample(lang))) && <button type="button" className="ct-transfer" disabled={busy||!!offer} onClick={()=>example(true)}>
                {en?"Compare the two sample versions":"Сравнить две версии примера"} <Icon name="arrow"/></button>}
              <div className="ct-actions">
                <button type="button" disabled={!current||busy||!!offer} onClick={()=>void copy()}><Icon name="copy"/>{en?"Copy report":"Скопировать отчёт"}</button>
                <button type="button" disabled={!current||busy||!!offer} onClick={download}><Icon name="download"/>{en?"Download TXT":"Скачать TXT"}</button>
              </div>
              <p className="ct-caption">{en?"Includes the submitted text and checklist, without the image.":"Отчёт включает введённый текст и замечания. Изображение в файл не входит."}</p>
              {note && !["empty","merged","trimmed"].includes(note) && <p className="ct-status" role="status">{notes[note][l]}</p>}
              {note==="manual" && <textarea ref={manual} aria-label={en?"Report":"Отчёт"} className="ym-disable-keys" readOnly rows={6} value={report}/>}
            </>}
            {current && <Link className="ct-transfer" to="/behance-competitor-analysis">
              {en?"Compare this project with others":"Сравнить с другими проектами"}<Icon name="arrow"/>
            </Link>}
            <div className="pa-more">
              <h3>{en?"Work on one part":"Доработать по частям"}</h3>
              <p>{en?"Open a tool and send the result back here. The draft stays in this tab.":"Откройте инструмент и верните результат в аудит. Черновик останется в этой вкладке."}</p>
              <div>{(Object.keys(paths) as (keyof typeof paths)[]).map(k=><Link key={k} to={paths[k]}>{labels[k][l]}<Icon name="arrow"/></Link>)}</div>
            </div>
          </section>
        </div>
      </div>
      <section className="tg-next">
        <div className="tg-next-icon"><Icon name="chart"/></div>
        <div>
          <h2>{en?"Which searches put you ahead?":"По каким запросам вы обгоняете конкурентов?"}</h2>
          <p>{en?"Open the example in a new tab. Your draft stays here.":"Посмотрите пример и рассчитайте расход проверок в новой вкладке. Ваш черновик останется здесь."}</p>
        </div>
        <div className="tg-links"><a href="/#compare" target="_blank" rel="noopener">{en?"Try BeRanked":"Попробовать BeRanked"} ↗</a></div>
      </section>
      <Workshop en={en} tool="audit" content={current && !checked.example && !busy && !offer && !issue ? report : ""}/>
      <section className="tg-cases">
        <h2>{en?"Before and after the edit":"Пример проверки до и после"}</h2>
        <div className="tg-case-grid">
          <article>
            <h3>{en?"Before the edit":"До правок"}</h3>
            <p>{en?"12 tags, with coffee, label design and packaging design repeated. The 640 × 500 px cover is too small. The description is from a different case.":"12 тегов, из них coffee, label design и packaging design повторяются. Обложка 640 × 500 px слишком мала. Текст остался от другого кейса."}</p>
          </article>
          <article>
            <h3>{en?"After the edit":"После правок"}</h3>
            <p>{en?"9 unique tags, a fresh 1616 × 1264 px export and Packaging selected. The designer explains how colored labels distinguish three varieties of coffee.":"9 уникальных тегов, новый экспорт 1616 × 1264 px, выбрано направление Packaging. Автор объясняет, как цвет этикеток помогает различить три сорта кофе."}</p>
          </article>
        </div>
      </section>
      <section className="tg-help">
        <ToolExample en={en} heading={en ? "Reviewing a café logo project" : "Проверка кейса с логотипом кофейни"} to="/tags/branding-identity" label={en ? "Examples for logos and identities" : "Примеры для логотипа и айдентики"}>
          {en ? "Compare the title with the first three images. For “Coffee shop identity”, show the mark, the type system and the menu in use. If all three images are variations of the mark, try “Coffee shop logo” and keep only tags supported by what you show." : "Сопоставьте обещание в названии с тремя первыми изображениями. Для «Coffee shop identity» покажите знак, правила набора и применение на меню. Если есть только три варианта знака, точнее назвать работу «Coffee shop logo» и оставить теги, которые подтверждает изображение."}
        </ToolExample>
        <details><summary>{en?"Which fields does Behance require?":"Какие поля нужны для публикации?"}<Icon name="down"/></summary>
          <p>{en?"Choose a title, cover and creative field on Behance. You can add up to 10 optional project tags. Our form does not check the actual selection in your Behance account.":"На Behance нужны название, обложка и творческое направление. Можно добавить до 10 тегов. Форма не видит, какие поля вы выбрали в самом Behance."}</p>
          <a target="_blank" rel="noreferrer" href={auditSources.publish}>{en?"Publishing guide":"Справка по публикации"}</a> · <a target="_blank" rel="noreferrer" href={auditSources.tags}>{en?"Project tags":"Теги проекта"}</a>
        </details>
        <details><summary>{en?"What is checked manually?":"Что проверить самостоятельно?"}<Icon name="down"/></summary>
          <p>{en?"Compare the actual cover to your title. Review permissions, authorship, links, claims and mobile presentation. Topic hints use Russian and English words in the first 10,000 characters of each field or tag. Checks cover digital products, packaging, print and interiors and may miss conflicts. The audit cannot predict ranking.":"Сверьте само изображение с заголовком. Проверьте права на материалы, авторство, ссылки, факты и мобильную вёрстку. Сверка темы ищет слова на русском и английском в первых 10 000 символов каждого поля или тега. Она охватывает цифровые продукты, упаковку, печатные работы и интерьеры и может пропустить расхождения. Аудит не прогнозирует место в поиске."}</p>
          <Link to="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">{en?"Case study guide":"Гайд по оформлению кейса"}</Link>
        </details>
        <details><summary>{en?"What comes after publishing?":"Что делать после публикации?"}<Icon name="down"/></summary>
          <p>{en?"Check visibility with a consistent set of tags and the published URL. Save dates and compare the results.":"Проверяйте опубликованную ссылку по одному набору тегов. Сохраняйте даты и сравнивайте результаты."}</p>
          <Link to="/demo">{en?"See the rank tracking demo":"Посмотреть демо мониторинга"}</Link>
        </details>
      </section>
    </main>
  </div>;
}
