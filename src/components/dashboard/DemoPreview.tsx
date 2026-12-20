import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { MOCK_DEMO_DETAILS } from "../../utils/mockDemoData";
import { recordDemoPreview } from "../../services/acquisition";

const rows = MOCK_DEMO_DETAILS.tagsMatrix.filter(({tag}) => ["ui ux", "dashboard", "animation"].includes(tag));

export function DemoPreview() {
  const { t } = useTranslation();
  const table = useRef<HTMLTableElement>(null);
  useEffect(() => {
    const node = table.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let visible = false;
    const record = () => {
      if (visible && document.visibilityState === "visible") void recordDemoPreview();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      record();
    }, { threshold: 0.5 });
    observer.observe(node);
    document.addEventListener("visibilitychange", record);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", record);
    };
  }, []);
  const rank = (value: number | null | undefined) => value === -1
    ? t("dashboard.demo.outside") : value && value > 0 ? "#" + value : t("dashboard.demo.noData");
  return <section aria-labelledby="demo-sample-title" className="rounded-2xl border border-zinc-200 bg-white p-3 sm:p-5 dark:border-white/10 dark:bg-zinc-900">
    <h2 id="demo-sample-title" className="text-sm font-bold sm:text-lg">{t("dashboard.demo.sampleTitle")}</h2>
    <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{t("dashboard.demo.previewNotice")}</p>
    <table ref={table} aria-labelledby="demo-sample-title" className="mt-2 w-full table-fixed text-right text-sm tabular-nums">
      <thead className="text-xs text-zinc-600 dark:text-zinc-300">
        <tr><th className="w-[41%] py-1 text-left" scope="col">{t("dashboard.demo.tag")}</th>
          <th className="w-[22%]" scope="col">{t("dashboard.demo.before")}</th>
          <th scope="col">{t("dashboard.demo.now")}</th></tr>
      </thead>
      <tbody>{rows.map(row=><tr key={row.tag} className="border-t border-zinc-100 dark:border-white/10">
        <th scope="row" className="py-2 text-left font-mono text-xs font-semibold sm:text-sm">#{row.tag}</th>
        <td className="text-zinc-500 dark:text-zinc-400">{rank(row.previousRank)}</td>
        <td className="font-bold"><span className={row.currentRank === -1
          ? "text-xs text-zinc-600 dark:text-zinc-300"
          : "rounded-md bg-emerald-50 px-2 py-1 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300"}>{rank(row.currentRank)}</span></td>
      </tr>)}</tbody>
    </table>
    <details className="mt-1 text-xs leading-relaxed">
      <summary className="cursor-pointer py-1 font-semibold text-blue-700 dark:text-blue-300">{t("common.rankMethod.title")}</summary>
      <p className="mt-2">{t("dashboard.demo.sampleNotice")}</p>
      <p className="mt-2">{t("common.rankMethod.scope")}</p>
      <ul className="mt-2 list-disc space-y-1 pl-4">
        {["position", "outside", "unmeasured", "failed"].map(key => <li key={key}>{t("common.rankMethod." + key)}</li>)}
      </ul>
    </details>
  </section>;
}
