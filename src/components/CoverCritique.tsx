import {useEffect,useRef,useState} from "react";
import type {Snapshot} from "../utils/coverCanvas";
import {designReview,goals,responses,type Goal,type Recall} from "../utils/coverReview";
import {pct} from "../utils/coverAnalysis";

type Props={snapshot:Snapshot;en:boolean;goal:Goal;choose:(g:Goal)=>void;recall?:Recall;remember:(r:Recall)=>void};
export function CoverCritique({snapshot,en,goal,choose,recall,remember}:Props){
  const [phase,setPhase]=useState<"ready"|"show"|"ask">("ready");
  const box=useRef<HTMLDialogElement>(null);
  const l=en?1:0,report=snapshot.report,d=report.layout;
  const [mono,setMono]=useState(false);
  const review=designReview(report,goal,snapshot.marked,en,recall);
  useEffect(()=>{
    if(phase!=="show")return;
    const id=setTimeout(()=>setPhase("ask"),2000);
    return ()=>clearTimeout(id);
  },[phase]);
  if(!d||!review)return null;
  const disabled=d.flat;
  return <section className="cr" aria-labelledby="cr-title">
    <h3 id="cr-title">{en?"Design review":"Дизайнерский разбор"}</h3>
    <label htmlFor="cr-goal">{en?"What should people recognise?":"Что должен узнать зритель?"}</label>
    <select value={goal} id="cr-goal" onChange={e=>choose(e.target.value as Goal)}>
      {(Object.keys(goals) as Goal[]).map(k=><option key={k} value={k}>{goals[k].label[l]}</option>)}
    </select>
    <p className="cc-note">{en?"You choose the subject. We measure the current thumbnail, including its background.":"Вы указываете задачу. Измерения относятся к текущей миниатюре вместе с фоном."}</p>
    <div className="cr-map">
      <div aria-hidden="true">{d.cells.map((n,i)=><span key={i} style={{backgroundColor:"rgba(41,114,255,"+ (d.changes<100 ? .07 : .07+.36*n/Math.max(...d.cells))+")"}}>{d.changes>=100?pct(n/d.changes)+"%":"·"}</span>)}</div>
      <p>{review.composition} {review.framing}</p>
    </div>
    <div className="cr-colors">{d.palette.map(v=><span key={v.hex}><i style={{backgroundColor:v.hex}}/>{v.hex} <small>{pct(v.share)||"<1"}%</small></span>)}</div>
    <details className="cc-details"><summary>{en?"How to read the map and colours":"Как читать карту и палитру"}</summary>
      <p>{en?"Each cell shows its share of sharp changes in brightness (at least 28/255). We highlight a unique peak of at least 23% with 100 or more changes. This cannot tell where someone will look. The swatches average the three most frequent RGB groups, in steps of 32 per channel.":"В ячейках показаны доли перепадов яркости от 28 из 255. Выделяем единственный максимум от 23%, если есть хотя бы 100 перепадов. Это не прогноз движения взгляда. Цвета усреднены для трёх самых частых групп RGB с шагом 32 по каждому каналу."}</p>
    </details>
    {!disabled&&<>
      <div className="cr-plan" aria-live="polite">
        <b>{en?"What to check":"Что проверить"}</b><p>{review.tip}</p>
        <b>{en?"One change to try":"Вариант для сравнения"}</b><p>{review.change}</p>
      </div>
      <details className="cc-details"><summary>{en?"Check in greyscale":"Проверить без цвета"}</summary>
        <img src={snapshot.thumbnail} style={{filter:mono?"grayscale(1)":"none"}} width={202} height={158} alt={en?"Test preview":"Проверка тона"}/>
        <button type="button" className="ct-reset" onClick={()=>setMono(!mono)}>{mono?en?"Restore colour":"Вернуть цвет":en?"Remove colour":"Убрать цвет"}</button>
      </details>
      <button className="cr-test" type="button" onClick={()=>{setPhase("ready");box.current?.showModal();}}>{en?"Two-second viewer test":"Тест на две секунды"}</button>
      <p className="cc-note">{en?"Show this version to a new viewer. Record their answer after the image disappears.":"Покажите этот кадр человеку, который не видел проект. После показа отметьте его ответ."}</p>
      <p>{review.check}</p>
      {review.result&&<p role="status" className="cr-result">{review.result}</p>}
      <dialog ref={box} aria-label={en?"Viewer test":"Проверка со зрителем"} onClose={()=>setPhase("ready")}>
        <div className="cr-modal">
          {phase==="ready"?<>
            <h3>{en?"Ready?":"Готовы?"}</h3>
            <p>{en?"Give the screen to the viewer. The cover will appear for two seconds.":"Передайте экран зрителю. Обложка появится на две секунды."}</p>
            <button type="button" className="cr-test" onClick={()=>setPhase("show")}>{en?"Show cover":"Показать обложку"}</button>
          </>:phase==="show"?<img src={snapshot.thumbnail} width={202} height={158} alt={en?"Cover":"Обложка"}/>:<>
            <h3 aria-live="polite">{goals[goal].question[l]}</h3>
            <p>{en?"Ask for the answer first, then hand the screen back to the designer.":"Сначала ответьте вслух. Затем верните экран дизайнеру."}</p>
            <div className="cr-votes">{(Object.keys(responses) as Recall[]).map(k=><button type="button" key={k} onClick={()=>{remember(k);box.current?.close();}}>{responses[k][l]}</button>)}</div>
          </>}
          <button type="button" className="ct-reset" onClick={()=>box.current?.close()}>{en?"Close":"Закрыть"}</button>
        </div>
      </dialog>
    </>}
  </section>;
}
