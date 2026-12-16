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
        <p>{en ? "This tool is free. Workshop lets you save and compare up to 100 text versions across five tools in your account."
          : "Помощник бесплатный. В Мастерской можно хранить и сравнивать до 100 текстовых версий из пяти помощников в своём аккаунте."}</p>
        <p>{en ? "Saving is purchased for 30 days. Files stay on your device. Copy your work before signing in."
          : "Сохранение оплачивается на 30 суток. Файлы остаются на устройстве. Перед входом скопируйте свою работу."}</p>
        <div className="ws-buttons">
          <a href="/plans#workshop" target="_blank" rel="noopener noreferrer">{en ? "Workshop pricing ↗" : "Стоимость Мастерской ↗"}</a>
          {auth?.isAuthenticated
            ? <p role="status">{en ? "Verify your account to see saved versions." : "Для просмотра версий нужна проверка аккаунта."}</p>
            : <a href="/auth?workshop=history">{en ? "Sign in to view versions" : "Войти и посмотреть версии"}</a>}
        </div>
      </section>}
  </div>;
}
