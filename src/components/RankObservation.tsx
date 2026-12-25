import { useTranslation } from "react-i18next";

// One public case and one fixed set of queries. The SEO check compares both
// translations of the download to every combination in this snapshot.
const runs = ["12 00:58", "12 14:06", "12 19:41", "13 14:33", "14 20:45", "21 21:00"];
const phrases = [
  "ui ux", "dashboard", "web app", "data visualization", "interaction design",
  "product design", "saas", "web design", "behance", "portfolio analytics",
];
const link = "inline-flex min-h-11 items-center gap-1 font-semibold text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-blue-300";

export function RankObservation() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith("en") ? "en" : "ru";
  return (
    <article aria-labelledby="br-observation" className="br-observation mx-auto max-w-2xl rounded-2xl border border-zinc-200 p-4 text-left text-sm leading-relaxed dark:border-zinc-700 sm:p-6">
      <h2 id="br-observation" className="scroll-mt-24 text-2xl">{t("landing.hero.fieldHeading")}</h2>
      <p className="mt-3">{t("landing.hero.fieldObservation")}</p>
      <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search"
        target="_blank" rel="noopener noreferrer" className={link}>
        {t("landing.hero.fieldSource")} ↗
        <span className="sr-only">{t("landing.hero.newTab")}</span>
      </a>
      <table className="w-full table-fixed text-left text-sm tabular-nums">
        <caption className="pb-2 text-left font-semibold">{t("landing.hero.fieldCaption")}</caption>
        <thead className="text-xs text-zinc-600 dark:text-zinc-300">
          <tr>
            <th scope="col" className="w-3/5 pb-2">{t("landing.hero.fieldDates")}</th>
            <th scope="col" className="pb-2 text-right">{t("landing.hero.fieldRate")}</th>
          </tr>
        </thead>
        <tbody>
          {runs.map(run => {
            const [day, time] = run.split(" ");
            return (
              <tr key={run} className="border-t border-zinc-200 dark:border-zinc-700">
                <th scope="row" className="py-1 font-normal">
                  <time dateTime={`2026-12-${day}T${time}:00+05:00`}>
                    {lang === "en" ? `Dec ${day}, ${time}` : `${day} дек., ${time}`}
                  </time>
                </th>
                <td className="text-right font-semibold">0 / 10</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h3 className="mt-4 font-bold">{t("landing.hero.fieldTags")}</h3>
      <p lang="en" className="mt-1">{phrases.join(", ")}</p>
      <p className="mt-3 rounded-xl bg-blue-50 p-3 text-blue-950 dark:bg-blue-950/60 dark:text-blue-100">
        <strong className="mb-1 block">{t("landing.hero.fieldExample")}</strong>
        {t("landing.hero.fieldLesson")}
      </p>
      <p className="mt-3">{t("landing.hero.fieldMethod")}</p>
      <div className="mt-2 flex flex-wrap gap-x-4">
        <a download target="_blank" rel="noopener noreferrer" href={`/downloads/beranked-2026-12-${lang}.csv`} className={link}>{t("landing.hero.fieldData")}</a>
        <a download target="_blank" rel="noopener noreferrer" href={`/downloads/behance-rank-check-journal-${lang}.csv`} className={link}>{t("landing.hero.fieldTemplate")}</a>
        <a href="/guides/statistika-behance-i-pozicii-po-tegam#real-rank-diary" target="_blank" rel="noopener noreferrer" className={link}>
          {t("landing.hero.fieldLink")} ↗
          <span className="sr-only">{t("landing.hero.newTab")}</span>
        </a>
      </div>
    </article>
  );
}
