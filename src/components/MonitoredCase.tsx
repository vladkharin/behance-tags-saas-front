import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContextInstance";
import { CaseWorkspace, type ReportCase } from "../context/caseWorkspace";
import { CaseOwner } from "../context/caseOwner";
import { analyticsService } from "../services/analyticsService";
import { emptyAudit, type AuditData } from "../utils/projectAudit";

type Props={en:boolean; disabled:boolean; replacing:boolean; onSelectCase:(next:AuditData)=>void};

export function MonitoredCase(props:Props){
  const auth=useContext(AuthContext);
  const scope=useContext(CaseOwner);
  const {reportCase}=useContext(CaseWorkspace);
  const profile=auth?.profile;
  if(!auth?.isAuthenticated || !profile?.id || !profile.email || auth.user!==profile.id ||
    scope.suspended || scope.owner!=="account:"+profile.id) return null;
  return <Picker key={JSON.stringify([scope.epoch,profile.id,profile.email])}
    {...props} account={profile} initial={reportCase?.userId===profile.id ? reportCase : undefined}/>;
}

function Picker({en,disabled,replacing,onSelectCase,account,initial}:Props & {initial?:ReportCase;account:{id:string;email:string}}) {
  const {reportExpired}=useContext(CaseWorkspace);
  const [list,setList]=useState<ReportCase[] | undefined>(()=>initial?[initial]:undefined);
  const [status,setStatus]=useState<"idle"|"loading"|"failed">("idle");
  const [selected,select]=useState(initial?.id ?? "");
  const project=list?.find(p=>p.id===selected);
  const tags=[...new Set(project?.tags?.filter(t=>t.projectId===selected).map(t=>t.tag.name)??[])];
  const [chosen,setChosen]=useState<string[]>([]);

  const selectedHeading=useRef<HTMLElement>(null);
  useEffect(()=>{
    const heading=selectedHeading.current;
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView?.({block:"center"});
  },[]);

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
    {reportExpired && !list && !replacing && <p role="status">
      {en?"The report preview has expired. Select the project again or ":"Предпросмотр из отчёта больше недоступен. Выберите проект заново или "}
      <Link to="/" className="underline">{en?"return to monitoring":"вернитесь в мониторинг"}</Link>.
    </p>}
    {!list ? <button className="ct-reset" type="button" disabled={disabled||status==="loading"} onClick={load}>
      {status==="loading" ? en?"Loading…":"Загрузка…" : en?"Choose from monitoring":"Выбрать из мониторинга"}</button> :
      <><strong>{account.email}</strong>
      {list.length===0 ? <p>{en?"No projects yet. Enter your case below.":"Проектов пока нет. Заполните кейс ниже."}</p> :
      <div className="ct-field">
        {initial && project===initial ? <strong tabIndex={-1} ref={selectedHeading}>{project.title} · {project.behanceId}</strong> : <>
        <label htmlFor="case-source">{en?"Project":"Проект"}</label>
        <select id="case-source" value={selected} onChange={event=>{select(event.target.value);setChosen([]);}}>
          <option value="">{en?"Select…":"Выберите проект"}</option>
          {list.map(p=><option key={p.id} value={p.id}>{p.title} · {p.behanceId}</option>)}
        </select></>}
        {project && <>
          {tags.length===0 ? <p>{en?"No tracked queries. Add tags in the form below.":"Нет отслеживаемых запросов. Добавьте теги в форме ниже."}</p> : <p>{en?"Tracked queries may differ from published tags. Select only confirmed tags.":"Запросы мониторинга могут отличаться от тегов на Behance. Отметьте только подтверждённые теги."}</p>}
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
