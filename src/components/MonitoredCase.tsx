import { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContextInstance";
import { CaseOwner } from "../context/caseOwner";
import { analyticsService } from "../services/analyticsService";
import type { BehanceProject } from "../types/analytics.types";
import { emptyAudit, type AuditData } from "../utils/projectAudit";

type Props={en:boolean; disabled:boolean; replacing:boolean; onSelectCase:(next:AuditData)=>void};

export function MonitoredCase(props:Props){
  const auth=useContext(AuthContext);
  const scope=useContext(CaseOwner);
  const profile=auth?.profile;
  if(!auth?.isAuthenticated || !profile?.id || !profile.email || auth.user!==profile.id ||
    scope.suspended || scope.owner!=="account:"+profile.id) return null;
  return <Picker key={JSON.stringify([scope.epoch,profile.id,profile.email])}
    {...props} account={profile}/>;
}

function Picker({en,disabled,replacing,onSelectCase,account}:Props & {account:{id:string;email:string}}) {
  const [list,setList]=useState<BehanceProject[]>();
  const [status,setStatus]=useState<"idle"|"loading"|"failed">("idle");
  const [selected,select]=useState("");
  const project=list?.find(p=>p.id===selected);
  const tags=project?.tags?.filter(t=>t.projectId===selected).map(t=>t.tag.name)??[];
  const [chosen,setChosen]=useState<string[]>([]);

  async function load(){
    setStatus("loading");
    try {
      const items=await analyticsService.getUserProjects();
      if(!Array.isArray(items) || items.some(p=>p.userId!==account.id)) throw new Error("owner");
      setList(items);
      setStatus("idle");
    } catch {setStatus("failed");}
  }
  return <div className="case-note ym-hide-content">
    {!list ? <button className="ct-reset" type="button" disabled={disabled||status==="loading"} onClick={load}>
      {status==="loading" ? en?"Loading…":"Загрузка…" : en?"Choose from monitoring":"Выбрать из мониторинга"}</button> :
      <><strong>{account.email}</strong>
      {list.length===0 ? <p>{en?"No projects yet. Enter your case below.":"Проектов пока нет. Заполните кейс ниже."}</p> :
      <div className="ct-field">
        <label htmlFor="case-source">{en?"Project":"Проект"}</label>
        <select id="case-source" value={selected} onChange={event=>{select(event.target.value);setChosen([]);}}>
          <option value="">{en?"Select…":"Выберите проект"}</option>
          {list.map(p=><option key={p.id} value={p.id}>{p.title} · {p.behanceId}</option>)}
        </select>
        {project && <>
          <p>{en?"Tracked queries may differ from published tags. Select only confirmed tags.":"Запросы мониторинга могут отличаться от тегов на Behance. Отметьте только подтверждённые теги."}</p>
          <div className="case-chips">{tags.map(tag=><button type="button" key={tag}
            aria-pressed={chosen.includes(tag)} disabled={!chosen.includes(tag)&&(chosen.length>=10 || /[,;，\n]/.test(tag))}
            onClick={()=>setChosen(prev=>prev.includes(tag)?prev.filter(t=>t!==tag):[...prev,tag])}>{tag}</button>)}</div>
          {replacing && <p>{en?"Replaces the whole form. You can undo this.":"Заменит данные всей формы. Предыдущий кейс можно вернуть."}</p>}
          <button type="button" disabled={disabled} className="ct-transfer" onClick={()=>{
            onSelectCase({...emptyAudit,title:project.title,tags:chosen.join(", ")});
            select("");setChosen([]);setList(undefined);
          }}>{en?"Use title and selected tags":"Взять название и выбранные теги"} · {chosen.length}/10</button>
        </>}
      </div>}
      <button className="ct-reset" type="button" onClick={()=>{select("");setChosen([]);setList(undefined);}}>{en?"Close":"Закрыть"}</button></>}
    {status==="failed" && <p role="alert">{en?"Could not load projects. Retry or fill in manually.":"Не удалось получить проекты. Повторите или введите данные вручную."}</p>}
    <small>{en?"Read only · No scan or credits used":"Только чтение · Без сканирования и расхода проверок"}</small>
  </div>;
}
