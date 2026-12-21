import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../context/ThemeContextInstance";
import type { BehanceProject, PlanType } from "../../types/analytics.types";

interface DashboardHeaderProps {
  project: BehanceProject | null;
  tagBalance: number;
  scheduledTagCount: number | null;
  isDemoMode: boolean;
  isBusy: boolean;
  actionLoading: boolean;
  status: string;
  userPlan?: PlanType;
  onRefreshRankings: () => void;
  onToggleSchedule: () => void;
  onNavigatePricing: () => void;
  onNavigateFuel?: () => void;
  onOpenMobileMenu: () => void;
  onOpenVideoTutorial?: () => void;
  onOpenShareCard?: () => void;
  onDeleteProject?: () => void;
  onReimportTags?: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  project,
  tagBalance,
  scheduledTagCount,
  isDemoMode,
  isBusy,
  actionLoading,
  status,
  userPlan = "FREE",
  onRefreshRankings,
  onToggleSchedule,
  onNavigatePricing,
  onNavigateFuel,
  onOpenMobileMenu,
  onOpenVideoTutorial,
  onOpenShareCard,
  onDeleteProject,
  onReimportTags,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // The scheduler checks all active tags before enqueueing, including those hidden from the chart.
  const ready = !isDemoMode && scheduledTagCount !== null &&
    !isBusy && status !== "PENDING" && status !== "PROCESSING";
  const lowBalance = ready && scheduledTagCount > 0 && tagBalance < scheduledTagCount;
  const needsChecks = project?.isScheduled && lowBalance;
  const needsTags = project?.isScheduled && ready && scheduledTagCount === 0 && Boolean(project?.lastAnalyzedAt);
  const blocked = needsChecks || needsTags;

  const getRobotStatusText = () => {
    if (!project?.isScheduled) return t("dashboard.header.robotOff");
    if (needsChecks) return t("dashboard.header.robotLowBalance");
    if (needsTags) return t("dashboard.header.robotNoTags");
    if (userPlan === "PRO_STREAM" || isDemoMode) return t("dashboard.header.robotActive24h");
    if (userPlan === "DAILY_FRESH") return t("dashboard.header.robotActive3d");
    return t("dashboard.header.robotActive7d");
  };

  return (
    <div className="flex min-w-0 w-full flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-6 border-b border-zinc-200 dark:border-white/10">
      {/* LEFT: TITLE, BEHANCE LINK, STATUS */}
      <div className="min-w-0 w-full space-y-2 max-w-2xl lg:w-auto lg:flex-1">
        <div className="flex min-w-0 w-full items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            type="button"
            className="lg:hidden shrink-0 p-2 rounded-xl bg-zinc-100 dark:bg-white/5 text-xs font-bold"
            aria-label="Open sidebar"
          >
            ☰
          </button>

          <h1 className="min-w-0 flex-1 text-2xl md:text-3xl font-black tracking-tight [overflow-wrap:anywhere] leading-tight lg:truncate">
            {project?.title || "Untitled Project"}
          </h1>

          {isDemoMode && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-black text-[9px] font-black uppercase tracking-wider shrink-0">
              DEMO
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap text-xs">
          {project?.url && (
            <a
              href={project.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-behance-blue hover:underline"
            >
              <span>{t("dashboard.header.viewOnBehance")}</span>
              <span>↗</span>
            </a>
          )}

          <span className="text-zinc-300 dark:text-white/20">•</span>

          {/* AUTO-ROBOT SCHEDULE BADGE */}
          <button
            onClick={onToggleSchedule}
            type="button"
            disabled={isDemoMode}
            aria-pressed={Boolean(project?.isScheduled)}
            aria-describedby={needsChecks ? "scan-cost" : needsTags ? "schedule-warning" : undefined}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
              blocked
                ? "bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                : project?.isScheduled
                ? "bg-green-500/10 text-green-500 border border-green-500/20"
                : "bg-zinc-100 dark:bg-white/5 text-zinc-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                blocked ? "bg-amber-500" : project?.isScheduled ? "bg-green-500 animate-pulse" : "bg-zinc-400"
              }`}
            />
            <span>
              {t("dashboard.header.robot")}: {getRobotStatusText()}
            </span>
          </button>

          {/* FUEL TAG BALANCE */}
          {!isDemoMode && (
            <button
              onClick={onNavigateFuel ?? onNavigatePricing}
              type="button"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border transition-all cursor-pointer ${
                lowBalance || tagBalance === 0
                  ? "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30"
                  : isDark
                    ? "bg-white/5 border-white/5 text-zinc-300 hover:bg-white/10"
                    : "bg-zinc-100 border-zinc-200 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              <span>{t("dashboard.header.fuel", { count: tagBalance })}</span>
              {(lowBalance || tagBalance === 0) && <span>{t("dashboard.header.topUp")}</span>}
            </button>
          )}
        </div>
        {ready && scheduledTagCount > 0 && (
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {t("dashboard.header.scheduledCost", { count: scheduledTagCount })}
          </p>
        )}
        {needsTags && (
          <p id="schedule-warning" role="status" className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            {t("dashboard.header.scheduleNoTags")}
          </p>
        )}
      </div>

      {/* RIGHT: ACTIONS */}
      <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
        {onOpenShareCard && (
          <button
            onClick={onOpenShareCard}
            type="button"
            className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            title={t("dashboard.header.shareReport")}
          >
            <span>📸</span>
            <span>{t("dashboard.header.shareReport")}</span>
          </button>
        )}

        {onOpenVideoTutorial && (
          <button
            onClick={onOpenVideoTutorial}
            type="button"
            className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-behance-blue hover:text-white dark:hover:bg-behance-blue text-zinc-700 dark:text-zinc-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>▶️</span>
            <span>{t("dashboard.header.videoGuide")}</span>
          </button>
        )}

        {!isDemoMode && onDeleteProject && (
          <button
            onClick={onDeleteProject}
            type="button"
            title={t("dashboard.header.deleteProject")}
            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 text-xs transition-all cursor-pointer"
          >
            🗑️
          </button>
        )}

        {!isDemoMode && onReimportTags && (
          <button type="button" onClick={onReimportTags} disabled={actionLoading || isBusy || lowBalance}
            title={t("dashboard.header.reimportTagsHint")}
            className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-white/5 text-xs font-bold disabled:opacity-40 cursor-pointer">
            {t("dashboard.header.reimportTags")}
          </button>
        )}
        <button
          onClick={onRefreshRankings}
          disabled={actionLoading || isBusy || isDemoMode || lowBalance}
          aria-describedby={ready && scheduledTagCount > 0 ? "scan-cost" : undefined}
          type="button"
          className={`flex-1 lg:flex-initial px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer ${
            isDemoMode || lowBalance
              ? "opacity-30 cursor-not-allowed bg-zinc-500 text-white"
              : isBusy
                ? "bg-behance-blue text-white animate-pulse"
                : "bg-behance-blue hover:bg-behance-darkBlue text-white shadow-blue-500/20 hover:scale-[1.02] active:scale-95"
          }`}
        >
          {isBusy
            ? status === "PENDING"
              ? t("dashboard.header.updateBtnPending")
              : t("dashboard.header.updateBtnProcessing")
            : t("dashboard.header.updateBtn")}
        </button>
      </div>
    </div>
  );
};
