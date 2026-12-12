import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { NotFoundHelpResult } from "../../utils/notFoundHelp";

export function NotFoundHelp({ result }: { result: NotFoundHelpResult }) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const date = result.lastSuccessfulProjectScan;
  const formattedDate = date ? new Intl.DateTimeFormat(
    i18n.language.startsWith("en") ? "en-US" : "ru-RU",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "shortOffset",
    },
  ).format(new Date(date)) : null;

  return (
    <section aria-labelledby={titleId} className="space-y-3 rounded-xl border border-behance-blue/20 bg-behance-blue/5 p-4 text-xs leading-relaxed">
      <h4 id={titleId} className="font-bold text-sm">{t("dashboard.matrix.notFoundHelp.title")}</h4>
      <p className="font-medium">{t("dashboard.matrix.notFoundHelp.summary", { count: result.count })}</p>
      {result.isDemo ? (
        <p className="font-semibold">{t("dashboard.matrix.notFoundHelp.demoNotice")}</p>
      ) : date && formattedDate ? (
        <p className="opacity-70">
          {t("dashboard.matrix.notFoundHelp.projectScanDate")} {" "}
          <time dateTime={date}>{formattedDate}</time>
        </p>
      ) : null}
      <p>{t("dashboard.matrix.notFoundHelp.meaning")}</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          {t("dashboard.matrix.notFoundHelp.visibility")} {" "}
          <a className="font-semibold text-behance-blue dark:text-blue-300 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-behance-blue dark:focus-visible:outline-blue-300" href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat#visibility">
            {t("dashboard.matrix.notFoundHelp.visibilityLink")}
          </a>
        </li>
        <li>
          {t("dashboard.matrix.notFoundHelp.relevance")} {" "}
          <a className="font-semibold text-behance-blue dark:text-blue-300 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-behance-blue dark:focus-visible:outline-blue-300" href="/guides/kak-pravilno-podbirat-tegi-na-behance#rule-of-10">
            {t("dashboard.matrix.notFoundHelp.relevanceLink")}
          </a>
        </li>
        <li>
          {t("dashboard.matrix.notFoundHelp.recordChanges")} {" "}
          <a className="font-semibold text-behance-blue dark:text-blue-300 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-behance-blue dark:focus-visible:outline-blue-300" href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">
            {t("dashboard.matrix.notFoundHelp.journalLink")}
          </a>
        </li>
      </ol>
      <p className="opacity-70">{t("dashboard.matrix.notFoundHelp.nextCheck")}</p>
    </section>
  );
}
