import { ToolExample } from "../components/ToolExample";
import { CoverCritique } from "../components/CoverCritique";
import { designReview, type Goal, type Recall } from "../utils/coverReview";
import { containsFocus, inspectDetail } from "../utils/coverFocus";
import { Workshop } from "../components/Workshop";
import { useAuditTransfer } from "../context/useAuditTransfer";
import { useEffect, useRef, useState, type PointerEvent, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ToolHeader } from "../components/ToolHeader";
import { Icon } from "../components/toolIcons";
import { COVER_TOOL_PATH, recordCaseToolAction, type CaseToolAction } from "../services/acquisition";
import { center, clamp, coverReportText, formatSize, pct, recommendation, type Frame } from "../utils/coverAnalysis";
import { decodeCover } from "../utils/coverImage";
import { previewCover, exportCover, sampleBitmap, savePng, type Snapshot } from "../utils/coverCanvas";
import { copyText } from "../utils/clipboard";
import "../styles/title-generator.css";
import "../styles/cover-checker.css";

import { errorText, isKnown, type ErrorKey } from "../utils/coverErrors";
type Note = "copied"|"downloaded"|"manual"|"checked";
const notes = {
  copied:["Отчёт скопирован.", "Report copied."],
  downloaded:["Началось скачивание обложки в PNG.", "PNG download started."],
  manual:["Скопируйте выделенный отчёт вручную.", "Copy the selected report manually."],
  checked:["Проверка обновлена. Сравните оба кадра ниже.", "Check updated. Compare both frames below."],
};
const modes = {
  x:["Фокус по горизонтали","Horizontal focus"],
  y:["Фокус по вертикали","Vertical focus"],
  zoom:["Масштаб","Zoom"],
};
const info="https://help.behance.net/hc/en-us/articles/204483484-Guide-Cover-Image-Project-Title";
function Poster() {
  return <div className="cc-poster" aria-hidden="true"><i/><em>SOUND  /  FORM</em><b>Forma</b><span/></div>;
}
function ExampleArt({square=false}:{square?:boolean}) {
  return <div className={square?"cc-demo cc-square":"cc-demo"} aria-hidden="true">
    <Poster/><div className="cc-mask"/>
  </div>;
}

function Compare({before,after,en}:{before:Snapshot;after:Snapshot;en:boolean}) {
  return <section className="tg-card cc-compare" aria-labelledby="cc-compare-title">
    <h2 id="cc-compare-title">{en?"Compare checks":"Сравнение проверок"}</h2>
    <div>{[before,after].map((s,i)=><figure key={i}>
      <img src={s.thumbnail} alt={i ? en?"Latest thumbnail":"Новая миниатюра" : en?"Previous thumbnail":"Предыдущая миниатюра"} width={202} height={158}/>
      <figcaption>
        <b>{i ? en?"After":"После" : en?"Before":"До"}</b> {s.example && (en?"· Example":"· Пример")}
        <p>{s.report.frame.fit ? en?"Full image":"Целиком" : en?"Crop":"Кадр"} {formatSize(s.report.crop)} px · {pct(s.report.crop.fraction)}%</p>
        <p>{s.report.crop.adequate ? en?"Enough pixels":"Разрешения хватает" : en?"Not enough pixels":"Не хватает разрешения"}</p>
        <p>{en?"Brightness range":"Разброс яркости"} {s.report.metrics.range}/255</p>
        {s.marked && !s.report.frame.fit && <p>{en?"Point to edge":"До края"} {pct(s.report.crop.edgeGap)}%</p>}
      </figcaption>
    </figure>)}</div>
    <p>{en?"Compare the main subject at the same size. More contrast or a larger crop alone does not mean a better cover."
      :"Сравните главный объект в одинаковом размере. Больший контраст или охват кадра сам по себе не означает, что обложка стала лучше."}</p>
  </section>;
}

export function CoverCheckerPage() {
  const toAudit=useAuditTransfer();
  const {i18n}=useTranslation();
  const en=i18n.language.startsWith("en"), l=en?1:0;
  const [detail,setDetail]=useState<ReturnType<typeof inspectDetail>>(null);
  const [restoreFrame,setRestoreFrame]=useState<{frame:Frame;marked:boolean}>();
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [checked,setChecked]=useState<Snapshot|null>(null);
  const [prior,setPrior]=useState<Snapshot|null>(null);
  const [busy,setBusy]=useState(false);
  const [hover,setHover]=useState(false);
  const [issue,setIssue]=useState<ErrorKey>();
  const [note,setNote]=useState<Note>();
  const [saving,setSaving]=useState(false);
  const image=useRef<ImageBitmap|null>(null);
  const epoch=useRef(0);
  const revision=useRef(0);
  const picker=useRef<HTMLInputElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const manual=useRef<HTMLTextAreaElement>(null);
  const summary=useRef<HTMLElement>(null);
  const stage=useRef<HTMLElement>(null);
  const report=snapshot?.report;
  const focus:Frame=report?.frame ?? center;
  const suggested=focus.light?detail?.light:detail?.dark;
  const lockedOut=snapshot?.marked && suggested && !containsFocus(snapshot.report.source,suggested.frame,focus);
  const [goal,setGoal]=useState<Goal>("other");
  const [recall,setRecall]=useState<Recall>();
  const critique=snapshot && designReview(snapshot.report,goal,snapshot.marked,en,recall);
  const text=snapshot ? [snapshot.example?(en?"Example":"Учебный пример"):"",coverReportText(snapshot.report,en,snapshot.marked),critique?.text].filter(Boolean).join("\n\n") : "";
  const pending = checked!==snapshot;
  useEffect(()=>()=>{ epoch.current++;revision.current++;image.current?.close();image.current=null; },[]);
  useEffect(()=>{
    if (note==="manual") {manual.current?.focus();manual.current?.select();}
  },[note]);
  const source=checked?.report.source;
  useEffect(()=>{
    const target=canvas.current, bitmap=image.current;
    if(!target || !bitmap || !source) return;
    const scale=Math.min(1,1480/bitmap.width,1100/bitmap.height);
    target.width=Math.max(1,Math.round(bitmap.width*scale));
    target.height=Math.max(1,Math.round(bitmap.height*scale));
    target.getContext("2d")?.drawImage(bitmap,0,0,target.width,target.height);
  },[source]);

  function observe(action:CaseToolAction,item:Snapshot) {
    void recordCaseToolAction(COVER_TOOL_PATH,action,item.example?"example":"custom").catch(()=>undefined);
  }
  function invalidate() {
    revision.current++; setNote(undefined);setIssue(undefined);setSaving(false);
  }
  function clear() {
    epoch.current++;invalidate();image.current?.close();image.current=null;
    setRecall(undefined);setGoal("other");setDetail(null);setRestoreFrame(undefined);setBusy(false);setSnapshot(null);setChecked(null);setPrior(null);picker.current?.focus();
  }
  async function load(input: File|"wide"|"square") {
    const id=++epoch.current;
    invalidate();setBusy(true);
    let next: ImageBitmap|undefined;
    try {
      const sample=typeof input==="string";
      next=sample ? await sampleBitmap(input==="square") : await decodeCover(input);
      if(id!==epoch.current) return;
      const item=previewCover(next,center,false,sample);
      try {setDetail(inspectDetail(next));} catch {setDetail(null);}
      setGoal(sample?"poster":"other");setRecall(undefined);setRestoreFrame(undefined);
      image.current?.close();image.current=next;next=undefined;
      const compare=checked && checked.example===item.example;
      setPrior(compare?checked:null);setChecked(item);setSnapshot(item);
      observe(compare?"recheck":"check",item);
      window.requestAnimationFrame(()=>{
        if (id!==epoch.current) return;
        const el=stage.current;
        if(el && (el.getBoundingClientRect().top < 0 || el.getBoundingClientRect().top>window.innerHeight*.55))
          el.scrollIntoView?.({block:"start"});
      });
    } catch(err) {
      if(id===epoch.current) setIssue(err instanceof Error && isKnown(err.message)?err.message:"decode");
    } finally {next?.close(); if(id===epoch.current) setBusy(false);}
  }
  function choose(files:FileList|null) {
    if(!files?.length) return;
    if(files.length!==1) {setIssue("multiple");return;}
    void load(files[0]);
  }
  function drop(event:DragEvent<HTMLDivElement>) {
    event.preventDefault();setHover(false);choose(event.dataTransfer.files);
  }
  function adjust(frame:Frame,marked=snapshot?.marked??false) {
    if(!image.current || !snapshot || busy) return;
    invalidate();
    try { setRecall(undefined);setSnapshot(previewCover(image.current,frame,marked,snapshot.example)); }
    catch { setIssue("browser"); }
  }
  function point(event:PointerEvent<HTMLButtonElement>) {
    const box=event.currentTarget.getBoundingClientRect();
    if(!box.width || !box.height) return;
    adjust({...focus,x:Math.round(clamp((event.clientX-box.left)/box.width,0,1)*100),
      y:Math.round(clamp((event.clientY-box.top)/box.height,0,1)*100)},true);
  }
  function recheck() {
    if(!snapshot || !checked || !image.current || busy) return;
    invalidate();
    try {
      const next=previewCover(image.current,focus,snapshot.marked,snapshot.example);
      setPrior(checked);setChecked(next);setSnapshot(next);setNote("checked");observe("recheck",next);
      summary.current?.focus({preventScroll:true});summary.current?.scrollIntoView?.({block:"start"});
    } catch {setIssue("browser");}
  }
  async function copyReport() {
    if(!snapshot) return;
    invalidate();
    const id=revision.current;
    const success=await copyText(text);
    if(success) observe("copy",snapshot);
    if(id===revision.current) setNote(success?"copied":"manual");
  }
  async function download() {
    if(!snapshot || !image.current || !report?.crop.adequate) return;
    invalidate();setSaving(true);
    const id=revision.current;
    try {
      const blob=await exportCover(image.current,report);
      if(id!==revision.current) return;
      savePng(blob);setNote("downloaded");observe("download",snapshot);
    } catch { if(id===revision.current) setIssue("download"); }
    finally { if(id===revision.current) setSaving(false); }
  }
  const rectangle=report && { left:report.crop.left/report.source.width*100+"%", top:report.crop.top/report.source.height*100+"%",
    width:report.crop.width/report.source.width*100+"%",height:report.crop.height/report.source.height*100+"%" };
  return <div className="tg-page ct-page cc-page" lang={en?"en":"ru"}>
    <ToolHeader en={en} current="cover"/>
    <main className="tg-width">
      <div className="tg-intro ct-intro">
        <div><h1>{en? <><span>Behance</span> cover checker</>:<>Проверка обложки <span>Behance</span></>}</h1>
          <p>{en?"Choose a goal, review composition and colours, compare crops and run a two-second viewer test. Get a free report and PNG without an account."
            :"Выберите задачу, проверьте композицию и палитру. Сравните кадры и покажите обложку зрителю на две секунды. PNG и разбор бесплатно, без регистрации."}</p></div>
        <div className="cc-hero" aria-hidden="true"><Poster/><i/><i/></div>
      </div>
      <div className="ym-hide-content ym-disable-clickmap">
        <div className="tg-panels cc-grid" id="tg-editor">
          <section className="tg-card cc-source" ref={stage} onDragOver={e=>{e.preventDefault();setHover(true);}} onDrop={drop} onDragLeave={()=>setHover(false)} aria-busy={busy}>
            <div className="tg-row">
              <h2>{snapshot? en?"Adjust crop":"Настройте кадр" : en?"Your cover":"Ваша обложка"}</h2>
              {snapshot && <button className="tg-link" type="button" onClick={clear}>{en?"Remove":"Удалить"}</button>}
            </div>
            <div className="cc-picker" data-loaded={!!snapshot} data-over={hover}>
              <input ref={picker} type="file" id="cc-file" className="ym-disable-keys" accept="image/jpeg,image/png,image/webp"
                aria-describedby="cc-rules" onChange={event=>{choose(event.target.files);event.target.value="";}}/>
              <label htmlFor="cc-file">
                {!snapshot && <span className="cc-upload"><Icon name="up"/></span>}
                <span className="cc-choose">{busy ? en?"Reading…":"Читаю файл…" : snapshot ?
                  en?"Compare another image":"Сравнить с другим файлом" : en?"Choose an image":"Выбрать обложку"}</span>
                {!snapshot && <b>{en?"or drag it here":"или перетащите файл сюда"}</b>}
              </label>
              <p id="cc-rules">{en?"JPG, PNG or WebP · up to 20 MiB and 40 MP":"JPG, PNG или WebP · до 20 МиБ и 40 Мп"}</p>
            </div>
            {issue && <div role="alert" className="cc-error">{errorText[issue][l]} {snapshot && (en?"The last image is still open.":"Предыдущий кадр остался на месте.")}</div>}
            {report && snapshot && <>
              <div className="cc-file-info">{formatSize(report.source)} px {snapshot.example && <span className="ct-badge">{en?"Example":"Пример"}</span>}</div>
              <div className="tg-switch cc-switch" role="group" aria-label={en?"Framing":"Размещение обложки"}>
                <button type="button" disabled={busy} aria-pressed={!focus.fit} onClick={()=>{if(focus.fit)adjust({...focus,fit:false});}}>{en?"Crop":"Обрезать"}</button>
                <button type="button" disabled={busy} aria-pressed={!!focus.fit} onClick={()=>{if(!focus.fit)adjust({...focus,fit:true});}}>{en?"Fit entire image":"Вместить целиком"}</button>
              </div>
              <div className="cc-mat">
                <button type="button" className="cc-image" disabled={!!focus.fit} aria-label={focus.fit ? en?"Original image":"Исходное изображение" : en?"Set a focal point or adjust it with arrow keys":"Выберите точку фокуса или сдвиньте её стрелками"}
                  style={{width:"min(100%,"+Math.max(1,360*report.source.width/report.source.height)+"px)",aspectRatio:String(report.source.width/report.source.height)}}
                  onPointerDown={e=>{if(focus.fit || e.button!==0) return;e.currentTarget.setPointerCapture?.(e.pointerId);point(e);}}
                  onPointerMove={e=>{if(e.currentTarget.hasPointerCapture?.(e.pointerId))point(e);}}
                  onClick={e=>{if(!e.detail)adjust({...focus,x:50,y:50},true);}}
                  onKeyDown={e=>{
                    const delta=e.shiftKey?10:1;
                    if(!["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].includes(e.key))return;
                    e.preventDefault();adjust({...focus,x:clamp(focus.x+(e.key==="ArrowLeft"?-delta:e.key==="ArrowRight"?delta:0),0,100),
                      y:clamp(focus.y+(e.key==="ArrowUp"?-delta:e.key==="ArrowDown"?delta:0),0,100)},true);
                  }}>
                  <canvas ref={canvas} aria-hidden="true" style={{background:focus.light?"#fff":"#181818"}}/>
                  {!focus.fit && <><span className="cc-mask" style={rectangle}/>
                  <i className="cc-focus" style={{left:focus.x+"%",top:focus.y+"%"}}/></>}
                </button>
              </div>
              {focus.fit ? <p className="cc-note">{en?"The whole image is centered. Check the thumbnail and choose a background for the padding and any transparent areas."
                :"Картинка целиком по центру. Посмотрите на миниатюру и выберите фон для полей и прозрачных участков."}</p> : <>
              <p className="cc-note">{en?"Click the main subject or use the sliders. Shaded areas are outside the crop.":"Нажмите на главный объект или сдвиньте ползунки. Затемнённые части не войдут в кадр."}</p>
              {(suggested || restoreFrame) && <div className="case-note">
                <strong>{en?"Crop around detail":"Кадр по деталям"}</strong>
                {lockedOut && <p role="status">{en?"The automatic crop would put your point at risk. Keep the current crop or fit the full image.":"Автокадр может обрезать отмеченный объект. Оставьте свой кадр или вместите изображение целиком."}</p>}
                {suggested && !lockedOut && <p>{en?
                  `Local contrast score at 100% zoom. Center ${suggested.before}/100, suggested crop ${suggested.after}/100. Check the actual subject and text by eye.`:
                  `Сохранность контрастных границ при масштабе 100%. По центру — ${suggested.before}/100, в предложенном кадре — ${suggested.after}/100. Объект и текст проверьте глазами.`}</p>}
                {restoreFrame?<button type="button" className="ct-reset" disabled={busy} onClick={()=>{
                  adjust(restoreFrame.frame,restoreFrame.marked);setRestoreFrame(undefined);
                }}>{en?"Restore previous framing":"Вернуть свой кадр"}</button>:
                suggested && !lockedOut && <button type="button" className="ct-reset" disabled={busy} onClick={()=>{
                  setRestoreFrame({frame:focus,marked:snapshot.marked});adjust(suggested.frame,false);
                }}>{en?"Try suggested crop":"Примерить кадр"}</button>}
              </div>}
              {restoreFrame && <p className="cc-note">{en?"Check lettering and logos along the edges. This crop follows contrast and cannot read text.":"Проверьте надписи и логотипы по краям. Этот кадр подобран по контрасту, текст не распознаётся."}</p>}
              <div className="cc-controls">
                {(["x","y","zoom"] as const).map(k=><label key={k}>
                  <span>{modes[k][l]}</span>
                  <input type="range" min={k==="zoom"?100:0} max={k==="zoom"?300:100} step={1} value={focus[k]} disabled={busy}
                    aria-label={modes[k][l]} aria-valuetext={focus[k]+"%"}
                    onChange={e=>adjust({...focus,[k]:Number(e.target.value)},k!=="zoom" || snapshot.marked)} />
                  <b>{focus[k]}%</b>
                </label>)}
              </div></>}
              <div className="tg-row">
                <button className="tg-link" onClick={()=>adjust(center,false)}><Icon name="undo"/>{en?"Reset":"Сбросить"}</button>
                <button className="tg-link" onClick={()=>adjust({...focus,light:!focus.light})}>{focus.light ? en?"Try dark background":"Тёмный фон":en?"Try light background":"Светлый фон"}</button>
              </div>
              <button type="button" disabled={busy} className="tg-primary" onClick={recheck}>
                <Icon name="check"/>{en?"Check again":"Проверить ещё раз"}</button>
            </>}
            <div className="tg-examples ct-samples">
              <span>{en?"Try an example":"Примеры"}</span>
              <button type="button" onClick={()=>void load("wide")}>{en?"Wide":"Широкая"}</button>
              <button type="button" onClick={()=>void load("square")}>{en?"Square":"Квадратная"}</button>
            </div>
            <p className="cc-note cc-privacy"><Icon name="lock"/>{en?"Your file stays in this tab. Download before leaving.":"Файл остаётся в этой вкладке. Скачайте результат до ухода со страницы."}</p>
          </section>
          <section className="tg-card cc-result" tabIndex={-1} ref={summary} aria-labelledby="cc-heading">
            <div className="tg-row"><h2 id="cc-heading">{en?"Thumbnail":"Миниатюра"}</h2><span className="ct-badge">202 × 158</span></div>
            {snapshot && report ? <>
              <div className="cc-output">
                <img src={snapshot.thumbnail} alt={focus.fit ? en?"Full image thumbnail":"Миниатюра целиком" : en?"Current thumbnail crop":"Текущая миниатюра с обрезкой"} width={202} height={158}/>
                <div>
                  <b>{formatSize(report.crop)} px</b>
                  <p>{focus.fit ? en?"Original image":"Исходное изображение" : en?"Crop in source pixels":"Кадр в пикселях исходника"}</p>
                  <b>{pct(report.crop.fraction)}%</b>
                  <p>{en?"Area retained":"Площади сохранено"}</p>
                </div>
              </div>
              <p className="cc-note" role="status">{pending
                ? en?"Live preview. Check again to compare with the last result.":"Предпросмотр обновлён. Повторите проверку, чтобы сравнить с прошлым кадром."
                : en?"Checked. View at normal browser zoom.":"Проверка выполнена. Смотрите при обычном масштабе браузера."}</p>
              <CoverCritique snapshot={snapshot} en={en} goal={goal} recall={recall}
                choose={g=>{invalidate();setGoal(g);setRecall(undefined);}}
                remember={r=>{invalidate();setRecall(r);}}/>
              <h3>{en?"What to check first":"Что проверить в первую очередь"}</h3>
              <ol className="cc-advice">{recommendation(report,en,snapshot.marked).map((item,i)=><li data-kind={item.kind} key={i}>
                <span>{i+1}</span><div>{item.text}</div>
              </li>)}</ol>
              <details className="cc-details">
                <summary>{en?"How we checked":"Как считали"}<Icon name="down"/></summary>
                <p>{en?"Brightness spread":"Разброс яркости"} {report.metrics.range}/255 · {en?"Detail at edges":"Границы у края"} {pct(report.metrics.border)}%</p>
                <p>{en
                  ?"We measure the brightness range of the middle 90% of pixels, flag a spread below 48 and look for changes of 28 or more between neighboring pixels in the outer 4% band. With under 100 changes, edge detail is reported as zero. These are suggestions. We do not read text or identify subjects."
                  :"Сравниваем яркость средних 90% пикселей. Подсвечиваем разброс меньше 48 и считаем долю резких перепадов яркости от 28 у краёв в полосе 4% от меньшей стороны. Если перепадов меньше 100, показываем ноль. Это ориентиры. Текст и объекты не распознаются."}</p>
              </details>
              <div className="ct-actions">
                <button type="button" disabled={saving||busy||!report.crop.adequate} onClick={()=>void download()}>
                  <Icon name="download"/>{en?"Download PNG":"Скачать PNG"}</button>
                <button type="button" disabled={busy} onClick={()=>void copyReport()}>
                  <Icon name="copy"/>{en?"Copy report":"Скопировать отчёт"}</button>
              </div>
              <p className="cc-note">{en?"Export at 808 × 632 px. Original file and metadata are not included.":"PNG размером 808 × 632 пикселя. Исходный файл остаётся без изменений."}</p>
              <button type="button" disabled={busy || saving} className="ct-transfer" onClick={()=>toAudit({cover:snapshot,example:snapshot.example})}>
                {en?"Send thumbnail and check to audit":"Передать миниатюру и проверку в аудит"}<Icon name="arrow"/>
              </button>
              <p className="cc-note">{en?"Download the PNG first. The original closes on leaving.":"Сначала скачайте PNG. При переходе исходник закроется."}</p>
              {note && <p className="ct-status" role="status">{notes[note][l]}</p>}
              {note==="manual" && <textarea ref={manual} aria-label={en?"Report":"Отчёт"} readOnly className="cc-manual ym-disable-keys" rows={6} value={text}/>}
            </> : <>
              <div className="cc-placeholder"><div><Poster/></div></div>
              <h3>{en?"Will the title fit?":"Поместится ли название?"}</h3>
              <p>{en?"The wide cover in this example loses part of the word on the left. Try it, then choose a point closer to the first letter.":"На широкой обложке из примера обрезается начало слова. Откройте её и сдвиньте фокус ближе к первой букве."}</p>
              <button type="button" className="ct-transfer" onClick={()=>void load("wide")}>{en?"Try the crop":"Попробовать на примере"} <Icon name="arrow"/></button>
            </>}
          </section>
        </div>
        {prior && checked && <Compare before={prior} after={checked} en={en}/>}
      </div>
      <Workshop en={en} tool="cover" content={snapshot && !snapshot.example && !busy && !issue && !pending ? text : ""}/>
      <section id="cc-examples" className="tg-cases">
        <h2>{en?"How cropping changes a cover":"Что меняется при кадрировании"}</h2>
        <div className="tg-case-grid">
          <article>
            <h3>{en?"Wide cover, 16:9":"Широкая обложка 16:9"}</h3>
            <ExampleArt/>
            <p>{en?"A 1600 × 900 image loses about 28% of its area on the sides. Move the frame left to keep the word or fit the full image with padding.":"Из кадра 1600 × 900 по бокам уйдёт около 28% площади. Сдвиньте фокус влево, чтобы сохранить слово, или вместите всю обложку с полями."}</p>
            <button type="button" className="ct-transfer" onClick={()=>void load("wide")}>{en?"Check the wide example":"Проверить широкий пример"} <Icon name="arrow"/></button>
          </article>
          <article>
            <h3>{en?"Square cover":"Квадратная обложка"}</h3>
            <ExampleArt square/>
            <p>{en?"With a square image the crop removes about 22% from the top and bottom combined. Check the fine print before exporting.":"У квадрата сверху и снизу обрежется в сумме около 22% площади. Проверьте, помещается ли мелкая подпись над названием."}</p>
            <button type="button" className="ct-transfer" onClick={()=>void load("square")}>{en?"Check the square example":"Проверить квадратный пример"} <Icon name="arrow"/></button>
          </article>
        </div>
      </section>
      <section className="tg-help">
        <ToolExample en={en} heading={en ? "What to check on a rendered cover" : "Что проверить на обложке с рендером"} to="/tags/3d-motion-graphics" label={en ? "Tagging a 3D render" : "Как описать 3D-рендер в тегах"}>
          {en ? "A glass bottle can disappear against a dark background. Check the small preview and the square crop. If the bottle is visible but its name is cut off, move the lettering inward. If the silhouette disappears, add a rim light on the shadow side. Compare both exports at the same scale." : "У флакона на тёмном фоне часто теряется край стекла. Посмотрите на маленькую карточку, затем на квадратный кадр. Если силуэт виден, но название обрезано, сдвиньте надпись к центру. Если исчезает сам флакон, попробуйте светлый контур на стороне в тени. Сравните два экспорта в одинаковом масштабе."}
        </ToolExample>
        <details><summary>{en?"How do I test the design?":"Как проверить, понятна ли работа по обложке?"}<Icon name="down"/></summary>
          <p>{en?"For a branding case, compare a product shot with a version showing your mark on the packaging. Choose Brand identity, show a viewer the thumbnail for two seconds and ask what they would hire you for. Record whether they named branding. The map shows detail, not what the viewer saw.":"Для кейса по айдентике сравните предметный кадр с версией, где виден знак на упаковке. Выберите «Айдентика», покажите миниатюру на две секунды и спросите, какую работу зритель заказал бы у вас. Отметьте, назвал ли он фирменный стиль. Карта деталей сама по себе этого не покажет."}</p>
        </details>
        <details><summary>{en?"What size should a Behance cover be?":"Какой размер обложки нужен на Behance?"}<Icon name="down"/></summary>
          <p>{en?"Behance lists 808 × 632 px as the minimum upload and 202 × 158 px as a thumbnail size. We use that aspect ratio. Display may vary by screen.":"В справке Behance указаны минимальный размер файла 808 × 632 пикселя и миниатюра 202 × 158. Проверяем кадр в этих пропорциях. Вид карточки зависит от экрана."}</p>
          <a href={info} target="_blank" rel="noreferrer">{en?"Behance cover image guide":"Справка Behance об обложках"}</a>
        </details>
        <details><summary>{en?"What is saved?":"Что сохраняется после проверки?"}<Icon name="down"/></summary>
          <p>{en?"Processing takes place here. The photo and file name are never sent to the server. Save your PNG and copy the report before closing. A comparison shows two consecutive checks of the same kind, either examples or your files."
            :"Изображение проверяется в браузере. Файл и его имя на сервер не отправляются. Перед закрытием скачайте PNG и скопируйте отчёт. Для сравнения нужны две проверки подряд. Учебные примеры и ваши обложки сравниваются отдельно."}</p>
        </details>
        <details><summary>{en?"How should I present the rest of the project?":"Как оформить остальную часть проекта?"}<Icon name="down"/></summary>
          <p>{en?"Match the subject on the cover to the first words in your title and the actual work in your case study.":"Проверьте, что первые слова названия объясняют обложку, а в кейсе показана сама работа."}</p>
          <Link to="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">{en?"Case study guide":"Гайд по оформлению кейса"}</Link>
        </details>
      </section>
    </main>
  </div>;
}
