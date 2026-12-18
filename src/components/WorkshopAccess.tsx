import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CaseOwner } from "../context/caseOwner";
import { openWorkshop, WorkshopFailure, type Owner } from "../api/workshop";

type State = "idle" | "checking" | "session" | "error" | "inactive" | { until: string; full: boolean };
const helpers = [
  ["title-generator", "Название", "Title"],
  ["description-generator", "Описание", "Description"],
  ["cover-checker", "Обложка", "Cover"],
  ["project-audit", "Аудит", "Audit"],
  ["competitor-analysis", "Конкуренты", "Competitors"],
] as const;

export function WorkshopAccess({ owner, en }: { owner: Owner; en: boolean }) {
  const scope = useContext(CaseOwner);
  if (scope.suspended || scope.owner !== "account:" + owner.id) return null;
  return <AccessCheck key={JSON.stringify([scope.epoch, owner.id, owner.email])} owner={owner} en={en}/>;
}

function AccessCheck({ owner, en }: { owner: Owner; en: boolean }) {
  const [state, setState] = useState<State>("idle");
  const session = useRef<ReturnType<typeof openWorkshop> | null>(null);
  useEffect(() => {
    function reset() {
      session.current?.close();
      session.current = null;
      setState("idle");
    }
    // Returning from the back-forward cache invalidates a prior reading.
    window.addEventListener("pagehide", reset);
    window.addEventListener("storage", resetOnAuthChange);
    function resetOnAuthChange(event: StorageEvent) {
      if (!event.key || event.key === "token" || event.key === "userId") reset();
    }
    return () => {
      window.removeEventListener("pagehide", reset);
      window.removeEventListener("storage", resetOnAuthChange);
      session.current?.close();
      session.current = null;
    };
  }, []);
  async function check() {
    if (session.current) return;
    const client = openWorkshop(owner);
    session.current = client;
    setState("checking");
    try {
      // Existing authenticated endpoint. Keep only the expiry and capacity flag.
      const { activeUntil, versions } = await client.load();
      if (client !== session.current) return;
      if (!client.current()) return setState("session");
      setState(activeUntil && Date.parse(activeUntil) > Date.now() ? { until: activeUntil, full: versions.length >= 100 } : "inactive");
    } catch (error) {
      if (client === session.current) {
        setState(error instanceof WorkshopFailure && [401, 403].includes(error.status) ? "session" : "error");
      }
    } finally {
      client.close();
      if (client === session.current) session.current = null;
    }
  }

  return <section className="ym-hide-content ym-disable-clickmap mb-6 rounded-2xl border border-blue-500/30 bg-blue-500/5 p-5 text-sm leading-relaxed"
    aria-labelledby="access-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="access-heading" className="font-bold">{en ? "Already paid for Workshop?" : "Уже оплатили Мастерскую?"}</h2>
        <p>{en ? "Check access in the account you used at checkout before paying again."
          : "Перед повторной оплатой проверьте доступ в аккаунте, указанном при покупке."}</p>
      </div>
      <button type="button" disabled={state === "checking"} onClick={check}
        className="rounded-xl border border-blue-500/60 px-4 py-2.5 font-bold disabled:opacity-60">
        {state === "checking" ? (en ? "Checking…" : "Проверяем…") : state === "idle"
          ? (en ? "Check Workshop access" : "Проверить доступ к Мастерской")
          : (en ? "Check again" : "Проверить ещё раз")}
      </button>
    </div>
    <div role="status" aria-live="polite" aria-atomic="true">
      {state === "session" && <p className="mt-3">{en ? "Session changed. Sign in to the account that placed the order."
        : "Сессия изменилась. Войдите в аккаунт, с которого оформляли заказ."}</p>}
      {state === "error" && <p className="mt-3">{en ? "Could not check access. Retry without paying again."
        : "Не удалось проверить доступ. Повторите проверку без новой оплаты."}</p>}
      {state === "inactive" && <p className="mt-3">{en
        ? "Saving is not active. If you were charged, wait a few minutes and check again. If nothing changes, contact support."
        : "Сохранение пока недоступно. Если деньги списались, подождите несколько минут и проверьте снова. Если ничего не изменилось, обратитесь в поддержку."}</p>}
      {typeof state === "object" && <p className="mt-3">
        {en ? "Workshop access until " : "Мастерская активна до "}
        <time className="font-bold" dateTime={state.until}>{new Date(state.until).toLocaleString(en ? "en-GB" : "ru-RU", {
          year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short",
        })}</time>. {en ? "This is your current access period. It does not confirm a specific payment."
          : "Это срок доступа на момент проверки. Он не подтверждает отдельный платёж."}
      </p>}
    </div>
    {typeof state === "object" && <>
      {state.full && <p className="mt-2 font-semibold">{en
        ? "All 100 slots are in use. Renewing does not add slots. Remove an unneeded version to make room."
        : "Сохранено 100 версий. Продление не увеличит лимит. Чтобы освободить место, удалите ненужную версию."}</p>}
      <p className="mt-2">{en ? "If your draft is in another tab, return there and refresh Workshop. Or open a tool below."
        : "Если черновик открыт в другой вкладке, вернитесь туда и обновите Мастерскую. Или выберите помощника ниже."}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2">
        {helpers.map(([slug, ru, english]) => <Link className="font-semibold underline underline-offset-4" key={slug}
          to={"/behance-" + slug + "#workshop"}>{en ? english : ru}</Link>)}
      </div>
    </>}
    {state === "session" && <Link className="underline" to="/auth?workshop=history">{en ? "Sign in" : "Войти"}</Link>}
    {(state === "inactive" || state === "error") && <Link className="underline" to="/help">{en ? "Help" : "Помощь"}</Link>}
  </section>;
}
