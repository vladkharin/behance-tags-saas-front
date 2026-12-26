import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  consentChoice,
  googleView,
  publicGooglePage,
  saveChoice,
  type ConsentChoice,
} from "../services/googleAnalytics";

export function AnalyticsConsent({ settings = false, inline = false }: { settings?: boolean; inline?: boolean }) {
  const { pathname, search } = useLocation();
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [show, setShow] = useState(false);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    function sync() {
      setChoice(consentChoice());
      setShow(publicGooglePage());
      if (!settings) googleView();
    }
    sync();
    const events = ["storage", "br-consent", "pageshow"];
    for (const name of events) window.addEventListener(name, sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      for (const name of events) window.removeEventListener(name, sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [pathname, search, settings]);
  if (!settings && (!show || choice || blocked)) return null;
  const choose = (value: ConsentChoice) => setBlocked(!saveChoice(value));
  const style =
    "flex-1 rounded-xl border border-blue-600 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-blue-950";
  return (
    <section
      aria-label={en ? "Optional analytics" : "Необязательная аналитика"}
      className={
        settings || inline
          ? "my-6 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700"
          : "fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[50dvh] max-w-lg overflow-auto rounded-2xl border border-zinc-300 bg-white p-4 text-zinc-900 shadow-xl dark:border-zinc-700 dark:bg-zinc-950 dark:text-white sm:left-auto sm:right-6 sm:bottom-6"
      }
    >
      <h2 className="font-bold">
        {settings
          ? "Google Analytics"
          : en
            ? "Allow Google Analytics?"
            : "Разрешить Google Analytics?"}
      </h2>
      <p className="mt-1 text-sm leading-relaxed">
        {en
          ? "With your permission, Google receives browser and device data, cookies and activity on public pages to measure visits and tool use. Data may be processed abroad. All tools work if you decline. "
          : "С вашего согласия Google получит данные браузера и устройства, файлы cookie и сведения о действиях на публичных страницах. Это поможет оценить посещения и использование инструментов. Возможна обработка за рубежом. При отказе все функции доступны. "}
        {!settings && (
          <a
            href="/privacy#analytics"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            {en ? "Details and settings" : "Подробнее и настройки"}
          </a>
        )}
      </p>
      {settings && (
        <>
          <p className="my-2 text-sm">
            {en
              ? "Google receives your IP address when the browser connects, a pseudonymous cookie ID, public page path, fixed campaign code and action type. We configure analytics cookies for 30 days and store this choice in this browser until changed. We exclude account pages, project data, tag text and raw URL parameters. Advertising features are disabled. You may withdraw permission below. BeRanked’s own usage statistics are separate."
              : "При подключении Google получает IP-адрес, случайный идентификатор cookie, путь публичной страницы, код источника и тип действия. Срок cookie задан на 30 дней. Выбор сохраняется в этом браузере до изменения. Мы исключили страницы аккаунта, данные проектов, тексты тегов и исходные параметры адресов. Рекламные функции выключены. Здесь можно отозвать согласие. Собственная статистика BeRanked описана отдельно."}{" "}
            <a
              className="underline"
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noreferrer"
            >
              {en ? "Google’s policy" : "Политика Google"}
            </a>
          </p>
          <p role="status" className="text-sm font-bold">
            {blocked
              ? en
                ? "Cannot save this setting. Check browser storage."
                : "Не удалось сохранить выбор. Проверьте доступ к хранилищу браузера."
              : choice === "yes"
                ? en
                  ? "Allowed"
                  : "Согласие дано"
                : en
                  ? "Off"
                  : "Выключено"}
          </p>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={style} type="button" onClick={() => choose("no")}>
          {choice === "yes"
            ? en
              ? "Withdraw"
              : "Отозвать"
            : en
              ? "Decline"
              : "Отказаться"}
        </button>
        <button className={style} type="button" onClick={() => choose("yes")}>
          {en ? "Allow" : "Разрешить"}
        </button>
      </div>
    </section>
  );
}
