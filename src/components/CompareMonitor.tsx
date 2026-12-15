import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { bindPendingProject, normalizeBehanceProjectUrl, getPendingProjectForAccount, readAccountPendingProject, readPendingProject, savePendingProject } from "../services/pendingProject";

// Only the comparison owner's validated public URL is eligible. Competitor
// metadata, tags and study notes never enter the dashboard or a registration.
export function CompareMonitor({url:raw,title,en}:{url:string;title:string;en:boolean}) {
  const {isAuthenticated,isLoading,user,profile}=useAuth();
  const navigate=useNavigate();
  const url=normalizeBehanceProjectUrl(raw);
  const [notice,setNotice]=useState<"conflict"|"failed">();
  const ready=isAuthenticated && !isLoading && !!user && profile?.id===user && !!profile?.email;
  function transfer(){
    if(!ready||!url)return;
    const pending=readPendingProject();
    const account=readAccountPendingProject(user);
    if((pending && (pending.url!==url || (pending.accountId && pending.accountId!==user))) ||
       (account && account.url!==url))return setNotice("conflict");
    if(!pending && !account && !savePendingProject(url).saved)return setNotice("failed");
    if(!account){
      bindPendingProject(user);
      if(getPendingProjectForAccount(user)!==url)return setNotice("failed");
    }
    navigate("/");
  }
  return <section className="bm-monitor">
    <h3>{en?"Check positions after publishing":"Проверка позиций после публикации"}</h3>
    {ready && url ? <>
      <p>{en?"Recipient":"Получатель"} · <strong>{profile.email}</strong></p>
      <p>{title} · <a target="_blank" rel="noreferrer" href={url}>{url}</a></p>
      <p>{en?"Only your link goes into a draft. Confirm the project and terms in your dashboard.":"В черновик попадёт только ваша ссылка. Добавление и условия подтвердите в кабинете."}</p>
      <button type="button" className="ct-transfer" onClick={transfer}>{en?"Send my link to my dashboard":"Перенести мою ссылку в кабинет"}</button>
      {notice && <p role="alert">{notice==="conflict" ? en?"There is another draft. Review it in your dashboard first.":"Уже есть другой черновик. Проверьте его в кабинете." : en?"Transfer failed. Copy your link and open the dashboard.":"Не удалось перенести ссылку. Скопируйте её и откройте кабинет."}</p>}
      {notice && <Link to="/">{en?"Dashboard":"В кабинет"}</Link>}
    </>:<>
      <p>{!url?en?"Enter your published URL and observation date in your project to prepare a monitoring draft.":"После публикации добавьте к своему проекту ссылку и дату наблюдения, чтобы подготовить черновик для мониторинга.":en?"Sign in and return here to confirm the receiving account. No project will be added automatically.":"Войдите и вернитесь к сравнению, чтобы подтвердить получателя. Автоматического добавления проекта нет."}</p>
      {!isAuthenticated && <Link to="/auth">{en?"Log in":"Войти в BeRanked"}</Link>}
      <Link to="/demo">{en?"View demo":"Демо мониторинга"}</Link>
    </>}
  </section>;
}
