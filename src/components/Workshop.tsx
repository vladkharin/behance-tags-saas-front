import { recordCtaClick } from "../services/acquisition";
import { PublicationExample } from "./PublicationCopy";
import { useContext, useEffect, useRef } from "react";
import { AuthContext } from "../context/AuthContextInstance";
import { CaseOwner } from "../context/caseOwner";
import type { WorkshopTool } from "../api/workshop";
import WorkshopPanel from "./WorkshopPanel";

type Props = { tool: WorkshopTool; content: string; en: boolean };

export function Workshop(props: Props) {
  const auth = useContext(AuthContext);
  const scope = useContext(CaseOwner);
  const account = auth?.profile;
  const { en } = props;
  const section = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#workshop") return;
    const frame = requestAnimationFrame(() => {
      section.current?.scrollIntoView?.({ block: "start" });
      section.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const verified = auth?.isAuthenticated && account?.id && account.email &&
    account.id === auth.user && !scope.suspended && scope.owner === "account:" + account.id;
  return <div id="workshop" ref={section} tabIndex={-1}>
    {verified && account ? <WorkshopPanel key={JSON.stringify([scope.epoch, account.id, account.email])}
      owner={{ id: account.id, email: account.email }} {...props}/> :
      <section className="tg-card workshop" aria-labelledby="ws-title">
        <h2 id="ws-title">{en ? "Workshop" : "Мастерская"}</h2>
        <p>{en ? "All five tools are free. Save drafts under one case name in Workshop, then pair your best title with the right description. Check them together and export clean text for Behance."
          : "Все пять помощников бесплатны. В Мастерской сохраните варианты под одним именем кейса. Выберите название и описание, проверьте их вместе и заберите текст для Behance без служебных пометок."}</p>
        <PublicationExample en={en} track/>
        <p>{en ? "Save up to 100 text versions per account. Saving is purchased for 30 days. Files stay on your device. Copy your work before signing in."
          : "До 100 текстовых версий на аккаунт. Сохранение оплачивается на 30 суток. Файлы остаются на устройстве. Перед входом скопируйте свою работу."}</p>
        <div className="ws-buttons">
          <a onClick={() => void recordCtaClick(window.location.pathname, "workshop_pricing")} href="/plans#workshop" target="_blank" rel="noopener noreferrer">{en ? "Workshop pricing ↗" : "Стоимость Мастерской ↗"}</a>
          {auth?.isAuthenticated
            ? <p role="status">{en ? "Verify your account to see saved versions." : "Для просмотра версий нужна проверка аккаунта."}</p>
            : <a href="/auth?workshop=history">{en ? "Sign in to view versions" : "Войти и посмотреть версии"}</a>}
        </div>
      </section>}
  </div>;
}
