import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

interface ScanStatusProps {
  lastAnalyzedAt: string | null;
  hasMeasurements: boolean;
  intervalHours: number;
  busy: boolean;
  failed: boolean;
  scheduled: boolean;
  needed: number;
  available: number;
  onManageTags: () => void;
  onNavigateFuel: () => void;
}

export function ScanStatus({
  lastAnalyzedAt, hasMeasurements, intervalHours, busy, failed, scheduled,
  needed, available, onManageTags, onNavigateFuel,
}: ScanStatusProps) {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const stamp = lastAnalyzedAt ? Date.parse(lastAnalyzedAt) : NaN;
  const dated = hasMeasurements && Number.isFinite(stamp);
  const old = dated && now - stamp >= intervalHours * 3_600_000;
  const short = !busy && needed > available;
  const warning = short || old || failed;
  const label = busy ? "scanInProgress" : failed ? "previousResult" : "savedResult";

  return (
    <section className={`min-w-0 rounded-xl border px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] ${
      warning ? "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
        : "border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-white/5"
    }`}>
      <div role="status">
        <p className="font-bold">
          {dated && lastAnalyzedAt ? (
            <>
              {t(`dashboard.status.${label}`)}{" "}
              <time dateTime={lastAnalyzedAt}>{new Date(stamp).toLocaleString(
                i18n.language.startsWith("en") ? "en-US" : "ru-RU",
                { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "shortOffset" },
              )}</time>
            </>
          ) : (
            <>
              {failed && t("dashboard.status.scanFailed") + " "}
              {t(hasMeasurements ? "dashboard.status.dateUnknown" : "dashboard.status.noMeasurements")}
            </>
          )}
        </p>
        {old && <p>{t("dashboard.status.outdated", { hours: intervalHours })}</p>}
        {!busy && (
          <p id="scan-cost">
            {t(short && scheduled ? "dashboard.header.scheduleBalance" : "dashboard.header.scanCost", { needed, available })}
            {short && " " + t("dashboard.header.shortfall", { missing: needed - available })}
          </p>
        )}
      </div>
      {short && (
        <div className="mt-2 space-y-2">
          {available > 0 && <p>{t("dashboard.header.manageHint")}</p>}
          <div className="flex flex-wrap gap-2">
            {available > 0 && (
              <button type="button" onClick={onManageTags} className="rounded-lg border border-current px-3 py-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2">
                {t("dashboard.header.manageTags")}
              </button>
            )}
            <button type="button" onClick={onNavigateFuel} className="rounded-lg px-3 py-2 text-xs font-bold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2">
              {t("dashboard.dialogs.fuelConfirm")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
