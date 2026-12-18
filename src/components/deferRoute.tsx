import { useEffect, useState, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { normalizeLanguage } from "../utils/language";
import { WaitingLabel } from "./WaitingLabel";

// Only the matched route asks for its code. Share the in-flight request across
// StrictMode mounts, but never cache a rejection, a profile or the route props.
export function deferRoute<P extends object>(load: () => Promise<ComponentType<P>>) {
  let pending: Promise<ComponentType<P>> | undefined;

  return function DeferredRoute(props: P) {
    const [page, setPage] = useState<{ Page: ComponentType<P> } | null>(null);
    const [failed, setFailed] = useState(false);
    const { i18n } = useTranslation();
    const en = normalizeLanguage(i18n.language) === "en";

    useEffect(() => {
      if (failed) return;
      let current = true;
      pending ??= load().catch(error => {
        pending = undefined;
        throw error;
      });
      pending.then(
        Page => { if (current) setPage({ Page }); },
        () => { if (current) setFailed(true); },
      );
      return () => { current = false; };
    }, [failed]);

    if (page) return <page.Page {...props} />;
    return <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center text-zinc-900 dark:text-zinc-100">
      {failed ? <>
        <p role="alert">{en ? "This section could not load. Check your connection and try again."
          : "Не удалось загрузить раздел. Проверьте соединение и попробуйте ещё раз."}</p>
        <button type="button" className="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white" onClick={() => setFailed(false)}>
          {en ? "Try again" : "Повторить загрузку"}
        </button>
        <p className="max-w-md text-sm">{en
          ? "If this keeps happening, reload the page. Unsaved drafts in this tab may be lost."
          : "Если ошибка повторяется, обновите страницу. При обновлении несохранённые черновики во вкладке могут пропасть."}</p>
        <Link className="underline" to="/help">{en ? "Help" : "Помощь"}</Link>
      </> : <WaitingLabel />}
    </main>;
  };
}
