import { analyticsService } from "../services/analyticsService";
import { workshopPrice } from "../utils/workshopPrice";
import { TrialComparison } from "./RevisionReview";
import { CaseWorkspace } from "../context/caseWorkspace";
import { downloadDescription } from "../utils/descriptionSession";
import { recordCtaClick } from "../services/acquisition";
import { PublicationExample } from "./PublicationCopy";
import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContextInstance";
import { CaseOwner } from "../context/caseOwner";
import type { WorkshopTool } from "../api/workshop";
import WorkshopPanel from "./WorkshopPanel";

type Props = { tool: WorkshopTool; content: string; en: boolean };

const benefits = {
  title: ["Сравните этот вариант с правками клиента и выберите название для публикации.", "Compare this title with client revisions before publishing."],
  description: ["Вернитесь к предыдущей редакции и соберите текст с выбранным названием.", "Return to an earlier draft and pair it with the title you choose."],
  audit: ["Сохраните отчёт до правок. После повторной проверки сравните замечания в двух версиях.", "Keep this report before editing, then compare the two reports after a second check."],
  cover: ["Сравните текстовые отчёты по двум кадрам. Сами изображения храните у себя.", "Compare the text reports for two crops. Keep the actual images on your device."],
  competitor: ["Сохраните эту подборку для сравнения со следующим разбором.", "Keep these references to compare them with your next review."],
};

// Opening checkout as a guest in another tab can switch the account and
// clear this tab's work. Keep the quote here and use the explicit sign-in copy.
function GuestPrice({ en }: { en: boolean }) {
  const [quote, setQuote] = useState<"idle" | "loading" | "error" | string[]>("idle");
  async function check() {
    if (quote === "loading") return;
    if (quote === "idle") void recordCtaClick(window.location.pathname, "workshop_pricing");
    setQuote("loading");
    try {
      const { workshop } = await analyticsService.getBillingAvailability();
      const rub = workshopPrice(workshop, "RUB");
      const usd = workshopPrice(workshop, "USD");
      setQuote([rub && rub + " · Robokassa", usd && usd + " · Lava.top"].filter((p): p is string => !!p));
    } catch { setQuote("error"); }
  }
  return <div className="ws-quote">
    <button type="button" onClick={check} aria-disabled={quote === "loading"}>
      {quote === "idle" ? (en ? "Workshop pricing" : "Стоимость Мастерской")
        : quote === "loading" ? (en ? "Checking prices…" : "Проверяем цены…")
        : (en ? "Check prices again" : "Проверить цены ещё раз")}
    </button>
    <div aria-live="polite" aria-atomic="true">
      {quote === "error" && <p>{en ? "Could not load prices. Try again or download your free copy."
        : "Не удалось загрузить цены. Повторите проверку или скачайте бесплатную копию."}</p>}
      {Array.isArray(quote) && (quote.length ? <>
        <strong>{quote.join(en ? " or " : " или ")}</strong>
        <p>{en ? "One payment for 30 days of saving. Up to 100 text versions across all five tools. Sign in here to keep your text, then open pricing to confirm the account and amount."
          : "Разовый платёж за 30 суток сохранения. До 100 текстовых версий на все пять помощников. Войдите в этой вкладке с копией текста. Затем откройте стоимость и проверьте аккаунт и сумму."}</p>
      </> : <p>{en ? "Purchases are currently unavailable. You can still download your free copy."
        : "Покупка пока недоступна. Бесплатную копию можно скачать."}</p>)}
    </div>
  </div>;
}

function GuestResult({ tool, content, en }: Props) {
  const { carryToLogin } = useContext(CaseWorkspace);
  const [notice, setNotice] = useState<{ text:string; mode:"download" | "manual" } | null>(null);
  const backup = notice?.text === content ? notice.mode : null;
  const oversize = Array.from(content).length > 12000;
  function download() {
    try {
      downloadDescription(content, "beranked-" + tool + ".txt");
      setNotice({ text:content, mode:"download" });
    } catch { setNotice({ text:content, mode:"manual" }); }
  }
  return <div className="ws-account ym-hide-content ym-disable-clickmap">
    <strong>{benefits[tool][en ? 1 : 0]}</strong>
    <p>{en ? "Download your text for free. Each purchase lets you add versions for 30 days. Saved texts remain available afterwards. No automatic renewal."
      : "Скачать текст можно бесплатно. После оплаты можно добавлять версии 30 суток без автопродления. Сохранённые тексты останутся доступны."}</p>
    {oversize ? <p role="alert">{en ? "Over 12,000 characters. Shorten it before signing in or download a full copy."
      : "Больше 12 000 символов. Сократите текст перед входом или скачайте полную копию."}</p>
      : <p>{en ? "Continue here to keep only the current text during sign-in. Keep this tab open. A reload or signing in elsewhere can clear it. Check the account and case before confirming any upload."
        : "При входе по кнопке ниже во вкладке останется копия текущего текста без файлов. Перезагрузка или вход в другой вкладке могут её удалить. Перед отправкой на сервер вы проверите аккаунт и кейс."}</p>}
    {!oversize && <GuestPrice en={en}/>}
    <div className="ws-buttons">
      {!oversize && carryToLogin && <button className="ws-primary" type="button" onClick={() => carryToLogin(tool, content)}>
        {en ? "Keep text and sign in" : "Оставить текст во вкладке и войти"}
      </button>}
      <button type="button" onClick={download}>{en ? "Download a free copy · TXT" : "Скачать копию бесплатно · TXT"}</button>
    </div>
    {backup === "download" && <p role="status">{en ? "Download started. Check the file before leaving." : "Скачивание началось. Проверьте файл перед уходом."}</p>}
    {backup === "manual" && <>
      <p role="alert">{en ? "Download unavailable. Copy the text below." : "Скачивание недоступно. Скопируйте текст ниже."}</p>
      <textarea className="ym-disable-keys" readOnly aria-label={en ? "Text backup" : "Копия текста"} rows={5}
        onFocus={e => e.currentTarget.select()} value={content}/>
    </>}
  </div>;
}

export function Workshop(props: Props) {
  const auth = useContext(AuthContext);
  const { carry, dismissCarry } = useContext(CaseWorkspace);
  const incoming = carry?.tool === props.tool ? carry : null;
  const scope = useContext(CaseOwner);
  const personal = !auth?.isAuthenticated && scope.owner === "guest" && !!props.content.trim();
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
      owner={{ id: account.id, email: account.email }} {...props}
      content={incoming?.content ?? props.content} dismissCarry={incoming ? dismissCarry : undefined}/> :
      <section className="tg-card workshop" aria-labelledby="ws-title">
        <h2 id="ws-title">{en ? "Workshop" : "Мастерская"}</h2>
        {personal ? <GuestResult {...props}/> : <>
        <p>{en ? "All five tools are free. Save drafts under one case name in Workshop, then pair your best title with the right description. Check them together and export clean text for Behance."
          : "Все пять помощников бесплатны. В Мастерской сохраните варианты под одним именем кейса. Выберите название и описание, проверьте их вместе и заберите текст для Behance без служебных пометок."}</p>
        <PublicationExample en={en} track/>
        <p>{en ? "Save up to 100 text versions per account. Saving is purchased for 30 days. Files stay on your device. Copy your work before signing in."
          : "До 100 текстовых версий на аккаунт. Сохранение оплачивается на 30 суток. Файлы остаются на устройстве. Перед входом скопируйте свою работу."}</p>
        </>}
        {!auth?.isAuthenticated && !scope.suspended && scope.owner === "guest" &&
          <TrialComparison key={scope.epoch} en={en} source={props.content}/>}
        {!personal && <div className="ws-buttons">
          <a onClick={() => void recordCtaClick(window.location.pathname, "workshop_pricing")} href="/plans#workshop" target="_blank" rel="noopener noreferrer">{en ? "Workshop pricing ↗" : "Стоимость Мастерской ↗"}</a>
          {auth?.isAuthenticated
            ? <p role="status">{en ? "Verify your account to see saved versions." : "Для просмотра версий нужна проверка аккаунта."}</p>
            : <a href={"/auth?workshop=history&tool=" + props.tool}>{en ? "Sign in to view versions" : "Войти и посмотреть версии"}</a>}
        </div>}
      </section>}
  </div>;
}
