import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { authService } from "../api/auth.service";
import { beginTransferRefresh, bindPendingProject, normalizeBehanceProjectUrl, getPendingProjectForAccount, readAccountPendingProject, readPendingProject, savePendingProject } from "../services/pendingProject";

// Only the comparison owner's validated public URL is eligible. Competitor
// metadata, tags and study notes never enter the dashboard or a registration.
export function CompareMonitor({url:raw,title,en}:{url:string;title:string;en:boolean}) {
  const {isAuthenticated,isLoading,user,profile}=useAuth();
  const url=normalizeBehanceProjectUrl(raw);
  const review = useRef<HTMLHeadingElement>(null);
  const { state, key } = useLocation();
  const focused = useRef<string | null>(null);
  const ready=isAuthenticated && !isLoading && !!user && profile?.id===user && !!profile?.email;
  useEffect(() => {
    if (!ready || !url || state?.focusMonitor !== true || focused.current === key) return;
    const frame = window.requestAnimationFrame(() => {
      if (!review.current) return;
      focused.current = key;
      review.current.focus({ preventScroll:true });
      review.current.scrollIntoView?.({ block:"center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [ready, url, key, state]);
  return <section className="bm-monitor">
    <h3 ref={review} tabIndex={-1}>{en?"Check positions after publishing":"Проверка позиций после публикации"}</h3>
    {ready && url ? <>
      <p>{en?"Recipient":"Получатель"} · <strong>{profile.email}</strong></p>
      <p>{title} · <a target="_blank" rel="noreferrer" href={url}>{url}</a></p>
      <p>{en?"Only your link goes into a draft. Confirm the project and terms in your dashboard.":"В черновик попадёт только ваша ссылка. Добавление и условия подтвердите в кабинете."}</p>
      <TransferLink key={JSON.stringify([key, user, url])} user={user} url={url} en={en}/>
    </>:<>
      <p>{!url?en?"Enter your published URL and observation date in your project to prepare a monitoring draft.":"После публикации добавьте к своему проекту ссылку и дату наблюдения, чтобы подготовить черновик для мониторинга.":en?"After sign-in you’ll return here to confirm the account. Adding the project is a separate step.":"После входа вы вернётесь сюда и сможете проверить получателя. Проект добавляется отдельно в кабинете."}</p>
      {!isAuthenticated && <Link to="/auth" state={url ? {returnToComparison:true} : null}>{en?"Log in":"Войти в BeRanked"}</Link>}
      <Link to="/demo">{en?"View demo":"Демо мониторинга"}</Link>
    </>}
  </section>;
}

// A different URL, route or owner remounts this control. A late profile
// response must never navigate, save or refresh the new owner's workspace.
function TransferLink({ user, url, en }: { user:string; url:string; en:boolean }) {
  const navigate = useNavigate();
  const [notice, setNotice] = useState<"conflict" | "failed" | "retry">();
  const [checking, setChecking] = useState(false);
  const active = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function transfer(){
    if (checking) return;
    const snapshot = readAccountPendingProject(user);
    if (snapshot?.serverDraftId) {
      const accept = beginTransferRefresh(user);
      setChecking(true);
      setNotice(undefined);
      try {
        const fresh = await authService.getProfile();
        if (!active.current) return;
        if (!accept(fresh)) return setNotice("retry");
        if (fresh.pendingProject && fresh.pendingProject.url !== url) return setNotice("conflict");
      } catch {
        if (active.current) setNotice("retry");
        return;
      } finally {
        if (active.current) setChecking(false);
      }
    }
    // Read again after the network round trip. A newer local choice wins.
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
  return <>
      <button type="button" className="ct-transfer" onClick={transfer} disabled={checking} aria-busy={checking}>{en?"Send my link to my dashboard":"Перенести мою ссылку в кабинет"}</button>
      {checking && <p role="status">{en ? "Checking your saved link…" : "Проверяем сохранённую ссылку…"}</p>}
      {notice && <p role="alert">{notice==="retry"
        ? en ? "Could not verify the saved link. Your comparison is still here. Try again." : "Не удалось проверить сохранённую ссылку. Сравнение осталось на странице. Повторите перенос."
        : notice==="conflict" ? en?"There is another draft. Review it in your dashboard first.":"Уже есть другой черновик. Проверьте его в кабинете." : en?"Transfer failed. Copy your link and open the dashboard.":"Не удалось перенести ссылку. Скопируйте её и откройте кабинет."}</p>}
      {notice && <Link to="/">{en?"Dashboard":"В кабинет"}</Link>}
  </>;
}
