import { SearchRecap } from "../components/dashboard/SearchRecap";
import { CompetitorPositions } from "../components/dashboard/CompetitorPositions";
import { rankCounts, type RankFilter } from "../utils/rankGroup";
import { DemoPreview } from "../components/dashboard/DemoPreview";
import { CaseOwner } from "../context/caseOwner";
import { CaseWorkspace } from "../context/caseWorkspace";
import { WaitingLabel } from "../components/WaitingLabel";
import { recordReportViewed } from "../services/productEvents";
import { recordCtaClick } from "../services/acquisition";
import { normalizeBehanceProjectUrl, readAccountPendingProject, resolvePendingProject, type AccountPendingProject } from "../services/pendingProject";
import { useLocation } from "react-router-dom";
import React, { useState, useEffect, useCallback, useMemo, useRef, useEffectEvent, useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import { getNetworkMessage } from "../utils/networkError";
import { apiErrorMessage, isProjectAccountConflict } from "../utils/apiErrorMessage";
import { scanFailureMessage } from "../utils/scanFailureMessage";
import { readLocalStorage } from "../utils/browserStorage";
import { ImportReview } from "../components/dashboard/ImportReview";
import { analyticsService, type ImportQuote } from "../services/analyticsService";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../hooks/useAuth";
import { ProjectsSidebar } from "../components/dashboard/ProjectsSidebar";
import { MetricsGrid } from "../components/dashboard/MetricsGrid";
import { RankingsChart } from "../components/dashboard/RankingsChart";
import { additionalTags, measurementDay } from "../utils/scanChecks";
import { PositionDrops } from "../components/dashboard/PositionDrops";
import { SelectedScan } from "../components/dashboard/SelectedScan";
import { ScanStatus } from "../components/dashboard/ScanStatus";
import { TagsMatrix, type TagsMatrixHandle } from "../components/dashboard/TagsMatrix";
import { FirstImportStatus } from "../components/dashboard/FirstImportStatus";
import { DashboardHeader } from "../components/dashboard/DashboardHeader";
import { StoredPhrases } from "../components/dashboard/StoredPhrases";
import { AddProjectView } from "../components/dashboard/AddProjectView";
import { ShareCardModal } from "../components/dashboard/ShareCardModal";
import { EmptyProjectsView } from "../components/dashboard/EmptyProjectsView";
import { DemoProjectLinkForm } from "../components/dashboard/DemoProjectLinkForm";
import { WelcomeModal } from "../components/WelcomeModal";
import { VideoTutorialModal } from "../components/ui/VideoTutorialModal";
import { ProfileModal } from "../components/ui/ProfileModal";
import { Footer } from "../components/Footer";
import { fireConfetti } from "../utils/confetti";
import {
  MOCK_DEMO_PROJECT,
  MOCK_DEMO_DETAILS,
  MOCK_DEMO_HISTORY,
} from "../utils/mockDemoData";
import type {
  BehanceProject,
  HistoryPoint,
  PlanType,
  ProjectDetailsResponse,
} from "../types/analytics.types";

const COLORS = [
  "#0057ff",
  "#00c853",
  "#ff0057",
  "#ffab00",
  "#7e57c2",
  "#26c6da",
  "#ec407a",
  "#ff5722",
  "#00bcd4",
  "#8bc34a",
];

const PLAN_HOURS: Record<PlanType, number> = { FREE: 168, DAILY_FRESH: 72, PRO_STREAM: 24 };
const PLAN_PROJECT_LIMITS: Record<PlanType, number> = { FREE: 1, DAILY_FRESH: 3, PRO_STREAM: 10 };

const normalizePlan = (rawPlan: string | undefined | null): PlanType => {
  if (!rawPlan) return "FREE";
  const formatted = rawPlan.toString().toUpperCase().trim().replace(/[-\s]/g, "_");
  if (formatted.includes("DAILY") || formatted.includes("FRESH")) return "DAILY_FRESH";
  if (formatted.includes("PRO") || formatted.includes("STREAM")) return "PRO_STREAM";
  return "FREE";
};

interface DashboardProps {
  onNavigatePricing: () => void;
  onNavigateFuel?: () => void;
  onNavigateLegal: (view: "help" | "plans" | "terms" | "privacy" | "refund") => void;
  onNavigateAdmin?: () => void;
  onNavigateAuth?: () => void;
  logout: () => void;
  initialDemo?: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigatePricing,
  onNavigateFuel,
  onNavigateLegal,
  onNavigateAdmin,
  onNavigateAuth,
  logout,
  initialDemo = false,
}) => {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const scope = React.useContext(CaseOwner);
  const { openReportAudit, reportReturnId } = React.useContext(CaseWorkspace);
  const en = i18n.language.startsWith("en");
  const { showToast, confirm, closeConfirm } = useToast();
  const { user: accountId, profile: user, isAuthenticated, isAdmin } = useAuth();
  const tagsRef = useRef<TagsMatrixHandle>(null);
  const refreshGeneration = useRef(0);
  const pendingRefresh = useRef<number | null>(null);
  const actionGeneration = useRef(0);
  const pendingResolutionGeneration = useRef(0);
  const activeAccount = useRef(accountId);
  const mountedSession = useRef(false);
  const sessionToken = initialDemo ? null : readLocalStorage("token");

  const invalidateActions = useCallback(() => { ++actionGeneration.current; }, []);
  const invalidatePendingResolution = useCallback(() => { ++pendingResolutionGeneration.current; }, []);

  // Invalidate even deferred confirmation callbacks before a new account commits.
  useLayoutEffect(() => {
    activeAccount.current = accountId;
    mountedSession.current = true;
    invalidatePendingResolution();
    invalidateActions();
    return () => {
      mountedSession.current = false;
      invalidatePendingResolution();
      invalidateActions();
    };
  }, [accountId, sessionToken, invalidateActions, invalidatePendingResolution]);

  const captureAction = useCallback(() => {
    const generation = actionGeneration.current;
    return () => mountedSession.current && activeAccount.current === accountId &&
      generation === actionGeneration.current && (initialDemo || sessionToken === readLocalStorage("token"));
  }, [accountId, sessionToken, initialDemo]);

  // --- STATE ---
  const [showWelcome, setShowWelcome] = useState(() => !initialDemo && !readLocalStorage("onboarding_complete"));
  const [isVideoTutorialOpen, setIsVideoTutorialOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [projects, setProjects] = useState<BehanceProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(() => Boolean(initialDemo));
  const [projectData, setProjectData] = useState<ProjectDetailsResponse | null>(null);
  const [history, setHistory] = useState<Record<string, HistoryPoint[]>>({});
  const [visibleTags, setVisibleTags] = useState<string[]>([]);
  const [focusedTag, setFocusedTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; importUrl?: string } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [activeFilter, setActiveFilter] = useState<RankFilter>("all");
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [pendingProject, setPendingProject] = useState<AccountPendingProject | null>(null);
  const [pendingResolveLoading, setPendingResolveLoading] = useState(false);
  const duplicateResolutionAttempts = useRef(new Set<string>());
  const recoveredPendingProject = useRef<AccountPendingProject | null>(null);
  const pendingAlreadyImported = Boolean(pendingProject && projects.some((project) => normalizeBehanceProjectUrl(project.url) === pendingProject.url));
  const pendingProjectUrl = !initialDemo && !isDemoMode && isAuthenticated && pendingProject?.accountId === accountId && !pendingAlreadyImported
    ? pendingProject.url
    : null;

  // AuthContext observes only a guarded profile response before publishing it.
  useEffect(() => {
    if (initialDemo || isDemoMode || !isAuthenticated) return;
    const recovered = readAccountPendingProject(accountId);
    recoveredPendingProject.current = recovered;
    // Synchronize account-scoped browser intent after a guarded external profile response.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPendingProject(recovered);
  }, [initialDemo, isDemoMode, isAuthenticated, accountId, user?.pendingProject]);

  // An existing project already fulfils this intent. Never offer or import it again.
  useEffect(() => {
    if (initialDemo || isDemoMode || loading || !accountId || !pendingProject || !pendingAlreadyImported) return;
    // A late import response cannot resolve an explicit replacement made in flight.
    const recovered = recoveredPendingProject.current;
    if (recovered?.draftId !== pendingProject.draftId || recovered.serverDraftId !== pendingProject.serverDraftId) return;
    const key = `${accountId}:${pendingProject.draftId}:${pendingProject.serverDraftId || ""}`;
    if (duplicateResolutionAttempts.current.has(key)) return;
    duplicateResolutionAttempts.current.add(key);
    let active = true;
    void resolvePendingProject(pendingProject, accountId).then(() => {
      if (active) setPendingProject(readAccountPendingProject(accountId));
    }).catch(() => {
      // Keep the unresolved server intent for a later retry; its project is already present.
      duplicateResolutionAttempts.current.delete(key);
    });
    return () => { active = false; };
  }, [initialDemo, isDemoMode, loading, accountId, pendingProject, pendingAlreadyImported]);

  const recoverExpiredPendingProject = useEffectEvent((expired: AccountPendingProject) => {
    if (pendingProject?.draftId !== expired.draftId || pendingProject.serverDraftId !== expired.serverDraftId) return;
    const recovered = readAccountPendingProject(accountId);
    recoveredPendingProject.current = recovered;
    setPendingProject(recovered);
  });

  useEffect(() => {
    if (initialDemo || isDemoMode || pendingResolveLoading || !pendingProject || pendingProject.accountId !== accountId) return;
    const generation = pendingResolutionGeneration.current;
    const timer = setTimeout(() => {
      if (!mountedSession.current || activeAccount.current !== accountId || sessionToken !== readLocalStorage("token") ||
        generation !== pendingResolutionGeneration.current) return;
      recoverExpiredPendingProject(pendingProject);
    }, Math.max(0, pendingProject.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [initialDemo, isDemoMode, pendingResolveLoading, pendingProject, accountId, sessionToken]);

  const handleClearPendingProject = async () => {
    if (initialDemo || isDemoMode || !accountId || !pendingProjectUrl || !pendingProject) return;
    const generation = ++pendingResolutionGeneration.current;
    const isCurrent = () => mountedSession.current && activeAccount.current === accountId &&
      sessionToken === readLocalStorage("token") && generation === pendingResolutionGeneration.current;
    setPendingResolveLoading(true);
    try {
      const { cleared } = await resolvePendingProject(pendingProject, accountId);
      if (!isCurrent()) return;
      setPendingProject(readAccountPendingProject(accountId));
      if (!cleared) showToast(t("pendingProject.clearFailed"), "error");
    } catch {
      if (isCurrent()) showToast(t("pendingProject.clearFailed"), "error");
    } finally {
      if (isCurrent()) setPendingResolveLoading(false);
    }
  };

  const handleNavigateAuth = () => {
    if (isDemoMode && onNavigateAuth) {
      void recordCtaClick(pathname, "demo_register").catch(() => undefined);
    }
    onNavigateAuth?.();
  };

  const selectedProjectInSidebar = useMemo(() => {
    if (isDemoMode) return MOCK_DEMO_PROJECT;
    return projects.find((p) => p.id === selectedProjectId) || projectData?.activeProject;
  }, [projects, selectedProjectId, projectData, isDemoMode]);

  // A confirmed import has a real title before its first measurement.
  // Never replace a measured report, even when a later refresh fails.
  const firstImportUrl = !isDemoMode && selectedProjectId &&
    selectedProjectInSidebar?.id === selectedProjectId &&
    projectData?.activeProject?.id === selectedProjectId &&
    selectedProjectInSidebar.lastAnalyzedAt === null &&
    projectData.lastAnalyzedAt === null && projectData.tagsMatrix.length === 0 &&
    Object.keys(history).length === 0 &&
    ((projectData.status === "FAILED" && selectedProjectInSidebar.analysisStatus === "FAILED") ||
      projectData.status === "PROCESSING" || projectData.status === "PENDING")
      ? normalizeBehanceProjectUrl(selectedProjectInSidebar.url)
      : null;

  // Plan limits & normalizations
  const userPlan: PlanType = useMemo(() => {
    if (isDemoMode) return "PRO_STREAM";
    if (projectData?.plan) return projectData.plan;
    return normalizePlan(user?.plan || "FREE");
  }, [isDemoMode, projectData, user?.plan]);

  const planLimits = useMemo(() => {
    const maxProjects = isDemoMode ? 10 : PLAN_PROJECT_LIMITS[userPlan] || 1;
    const intervalHours = PLAN_HOURS[userPlan] || 168;
    const hasCustomTags = userPlan !== "FREE" || isDemoMode;
    const hasCharts = userPlan === "PRO_STREAM" || isDemoMode;
    return { maxProjects, intervalHours, hasCustomTags, hasCharts };
  }, [userPlan, isDemoMode]);

  const hasEnoughBalance = useMemo(() => {
    if (isDemoMode) return true;
    if (!projectData) return true;
    const totalActive = projectData.tagsMatrix.length;
    return projectData.tagBalance >= totalActive;
  }, [projectData, isDemoMode]);

  const isSelectedProjectBusy = useMemo(() => {
    if (!selectedProjectInSidebar) return false;
    return ["PENDING", "PROCESSING"].includes(selectedProjectInSidebar.analysisStatus) || projectData?.status === "PROCESSING" || projectData?.status === "PENDING";
  }, [selectedProjectInSidebar, projectData?.status]);

  const hasCurrentDetails = !isDemoMode && !detailsLoading && !loading && !loadError && Boolean(selectedProjectId) &&
    selectedProjectInSidebar?.id === selectedProjectId && projectData?.activeProject?.id === selectedProjectId;

  const report = projectData?.activeProject;
  const canAudit = hasCurrentDetails && !actionLoading && !isSelectedProjectBusy && isAuthenticated &&
    sessionToken && user?.email && user.id === accountId && !scope.suspended && scope.owner === "account:" + accountId &&
    report && report.userId === accountId && report.behanceId && report.behanceId === selectedProjectInSidebar?.behanceId &&
    selectedProjectInSidebar.userId === accountId && report.title?.trim() && report.title !== "Importing...";

  const stats = useMemo(() => rankCounts(projectData?.tagsMatrix ?? []), [projectData]);

  // Color assignments for tags on charts
  const tagColors = useMemo(() => {
    const map: Record<string, string> = {};
    if (!projectData?.tagsMatrix) return map;
    projectData.tagsMatrix.forEach((t, i) => {
      map[t.tag] = COLORS[i % COLORS.length];
    });
    return map;
  }, [projectData]);

  // Filtered & sorted tags
  const sortedAndFilteredTags = useMemo(() => {
    if (!projectData?.tagsMatrix) return [];
    return projectData.tagsMatrix.map(item => ({
      ...item,
      checkedAt: hasCurrentDetails
        ? (item.checkedAt && Number.isFinite(Date.parse(item.checkedAt)) ? item.checkedAt : measurementDay(item, history[item.tag]))
        : undefined,
    })).sort((a, b) => {
      const rankA = typeof a.currentRank === "number" ? a.currentRank : 9999;
      const rankB = typeof b.currentRank === "number" ? b.currentRank : 9999;
      return rankA - rankB;
    });
  }, [projectData, history, hasCurrentDetails]);

  // Count an actual visible, ready report rather than polling API requests.
  useEffect(() => {
    if (isDemoMode || !selectedProjectId || !projectData?.lastAnalyzedAt || projectData.status !== 'IDLE' || projectData.activeProject?.id !== selectedProjectId) return;
    const record = () => { if (document.visibilityState === 'visible') void recordReportViewed(selectedProjectId); };
    record();
    document.addEventListener('visibilitychange', record);
    return () => document.removeEventListener('visibilitychange', record);
  }, [isDemoMode, selectedProjectId, projectData]);

  // Refresh project details
  const refreshData = useCallback(
    async (targetId: string, source: "open" | "poll" | "retry", knownProjects?: BehanceProject[]) => {
      const isInitialLoad = source !== "poll";
      const isTargetDemo = targetId === MOCK_DEMO_PROJECT.id;
      if (isTargetDemo) {
        setProjectData(MOCK_DEMO_DETAILS);
        setHistory(MOCK_DEMO_HISTORY);
        if (isInitialLoad && MOCK_DEMO_DETAILS.tagsMatrix) {
          const active = MOCK_DEMO_DETAILS.tagsMatrix.filter((t) => t.onChart).map((t) => t.tag);
          setVisibleTags(active);
        }
        return;
      }

      const generation = ++refreshGeneration.current;
      pendingRefresh.current = generation;
      const isCurrent = captureAction();
      try {
        // Wait for the full batch before allowing another poll, even if one read fails.
        const [details, history, list] = await Promise.allSettled([
          analyticsService.getProjectDetails(targetId),
          analyticsService.getProjectHistory(targetId),
          knownProjects ?? analyticsService.getUserProjects(),
        ]);

        if (generation !== refreshGeneration.current || !isCurrent()) return;
        if (details.status === "rejected") throw details.reason;
        if (history.status === "rejected") throw history.reason;
        if (list.status === "rejected") throw list.reason;
        const [detailsRes, historyRes, listRes] = [details.value, history.value, list.value];
        setLoadError(null);
        const prevStatus = projectData?.activeProject?.id === targetId ? projectData.status : undefined;
        if ((prevStatus === "PROCESSING" || prevStatus === "PENDING") && detailsRes.status === "IDLE" &&
          detailsRes.lastAnalyzedAt && detailsRes.lastAnalyzedAt !== projectData?.lastAnalyzedAt) {
          fireConfetti();
          showToast(t("dashboard.toasts.updateSuccess"), "success");
          if (source === "poll" && visibleTags.length === 0) {
            const allTags = detailsRes.tagsMatrix.map((t) => t.tag);
            setVisibleTags(allTags);
            analyticsService.toggleAllTagsOnChart(targetId, true).catch(() => {});
          }
        }

        if ((prevStatus === "PROCESSING" || prevStatus === "PENDING") && detailsRes.status === "IDLE" &&
          detailsRes.lastAnalyzedAt === projectData?.lastAnalyzedAt && detailsRes.tagsMatrix.some(item =>
            item.checkedAt && item.checkedAt !== projectData?.tagsMatrix.find(old => old.tag === item.tag)?.checkedAt)) {
          showToast(i18n.language.startsWith("en") ? "Selected positions updated." : "Выбранные позиции обновлены.", "success");
        }
        if (detailsRes.status === "FAILED" && prevStatus !== "FAILED") {
          showToast(scanFailureMessage(detailsRes.analysisError, t), "error");
        }
        setProjects(listRes || []);
        setProjectData(detailsRes);
        setHistory(historyRes || {});

        if (isInitialLoad && detailsRes.tagsMatrix) {
          const active = detailsRes.tagsMatrix.filter((t) => t.onChart).map((t) => t.tag);
          setVisibleTags(active);
        }

        setIsPolling(listRes.some((p) => ["PENDING", "PROCESSING"].includes(p.analysisStatus)) || ["PENDING", "PROCESSING"].includes(detailsRes.status));
      } catch (e) {
        if (generation !== refreshGeneration.current || !isCurrent()) return;
        setLoadError({ message: getNetworkMessage(e, i18n.language) ?? t("dashboard.toasts.loadError") });
        setIsPolling(false);
      } finally {
        if (pendingRefresh.current === generation) pendingRefresh.current = null;
      }
    },
    [projectData, visibleTags.length, showToast, t, i18n.language, captureAction],
  );

  const handleTryDemo = useCallback(async () => {
    ++actionGeneration.current;
    ++refreshGeneration.current;
    setLoadError(null);
    setActionLoading(false);
    setDetailsLoading(true);
    try {
      setSelectedProjectId(MOCK_DEMO_PROJECT.id);
      setIsDemoMode(true);
      setIsAddingNew(false);
      setProjectData(MOCK_DEMO_DETAILS);
      setHistory(MOCK_DEMO_HISTORY);
      setVisibleTags(
        MOCK_DEMO_DETAILS.tagsMatrix.filter((t) => t.onChart).map((t) => t.tag)
      );
      showToast(t("dashboard.toasts.demoLoaded"), "info", undefined, 2000);
    } catch {
      showToast(t("dashboard.toasts.demoNotFound"), "error");
    } finally {
      setDetailsLoading(false);
      setLoading(false);
    }
  }, [showToast, t]);

  // A lost import response is ambiguous. Check the list without submitting the form again.
  const loadProjects = async (importUrl?: string) => {
    const isCurrent = captureAction();
    const generation = ++refreshGeneration.current;
    try {
      const list = await analyticsService.getUserProjects();
      if (!isCurrent() || generation !== refreshGeneration.current) return;
      setLoadError(null);
      setProjects(list);
      // A project may have a new slug after the import. The Behance ID is stable.
      const importId = importUrl && normalizeBehanceProjectUrl(importUrl)?.match(/\/gallery\/(\d+)/)?.[1];
      const target = importUrl
        ? list.find(project => importId && project.behanceId === importId)
        : list.find(p => p.id === reportReturnId && p.userId === accountId) ?? list[0];
      if (!target) {
        setIsAddingNew(true);
        if (importUrl) showToast(i18n.language === "ru" ? "Проекта пока нет в списке." : "This project is not in the list yet.", "info");
        return;
      }
      setIsAddingNew(false);
      setSelectedProjectId(target.id);
      await refreshData(target.id, "open", list);
    } catch (error) {
      if (!isCurrent() || generation !== refreshGeneration.current) return;
      setLoadError({ message: getNetworkMessage(error, i18n.language) ?? t("dashboard.toasts.loadError"), importUrl });
    }
  };

  const loadInitialProjects = useEffectEvent(() => loadProjects());
  const invalidateRefresh = useCallback(() => { ++refreshGeneration.current; }, []);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      await Promise.resolve();
      if (!mounted) return;
      setLoading(true);
      setLoadError(null);
      setProjectData(null);
      setProjects([]);
      setHistory({});
      setSelectedProjectId(null);
      setIsPolling(false);
      setIsAddingNew(false);
      setIsDemoMode(false);
      setActionLoading(false);
      setDetailsLoading(false);
      setVisibleTags([]);
      setFocusedTag(null);
      setIsShareCardOpen(false);
      setIsProfileModalOpen(false);
      setIsMobileSidebarOpen(false);
      setPendingProject(null);
      setPendingResolveLoading(false);
      closeConfirm();
      if (initialDemo) {
        await handleTryDemo();
        if (mounted) setLoading(false);
        return;
      }

      if (isAuthenticated) {
        const recovered = readAccountPendingProject(accountId);
        recoveredPendingProject.current = recovered;
        setPendingProject(recovered);
      }

      await loadInitialProjects();
      if (mounted) setLoading(false);
    };

    init();
    return () => {
      mounted = false;
      invalidateRefresh();
    };
  }, [initialDemo, handleTryDemo, accountId, isAuthenticated, sessionToken, invalidateRefresh, closeConfirm]);

  // Polling loop
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;
    if (isPolling && selectedProjectId && !isDemoMode && !loading && !detailsLoading && !actionLoading) {
      intervalId = setInterval(() => {
        if (pendingRefresh.current === refreshGeneration.current) return;
        void refreshData(selectedProjectId, "poll");
      }, 3000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isPolling, selectedProjectId, refreshData, isDemoMode, loading, detailsLoading, actionLoading]);

  const retryLoad = async () => {
    if (!loadError || loading || detailsLoading || actionLoading) return;
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    setDetailsLoading(true);
    try {
      if (selectedProjectId) {
        await refreshData(selectedProjectId, "retry");
      } else {
        await loadProjects(loadError.importUrl);
      }
    } finally {
      if (isCurrent()) setDetailsLoading(false);
    }
  };

  const reportScanError = (error: unknown, fallback: string, importUrl?: string) => {
    const reason = getNetworkMessage(error, i18n.language);
    if (!reason) {
      showToast(apiErrorMessage(error, fallback), "error");
      return;
    }
    invalidateRefresh();
    setIsPolling(false);
    const advice = i18n.language === "ru"
      ? "Возможно, запрос уже принят. Проверьте статус перед повторной отправкой."
      : "Your request may have been accepted. Check its status before submitting again.";
    setLoadError({ message: `${reason} ${advice}`, importUrl });
  };

  function leaveDraft(next: () => void) {
    if (!tagsRef.current?.hasDraft()) return next();
    const isCurrent = captureAction();
    confirm({
      title: en ? "Leave this project?" : "Выйти из проекта?",
      message: en ? "Your draft and selected ideas will be lost. Copy them before leaving." : "Черновик и выбранные идеи исчезнут. Скопируйте их перед выходом.",
      confirmText: en ? "Discard and leave" : "Выйти без сохранения",
      cancelText: en ? "Stay" : "Остаться",
      onConfirm: () => { if (isCurrent()) next(); },
    });
  }

  // --- USER ACTIONS ---
  const handleProjectSelect = async (id: string) => {
    if (id === selectedProjectId && !isAddingNew && !isDemoMode) return;

    ++actionGeneration.current;
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    setActionLoading(false);
    setLoading(false);
    setLoadError(null);
    setProjectData(null);
    setSelectedProjectId(id);
    setActiveFilter("all");
    setIsDemoMode(false);
    setDetailsLoading(true);
    setIsAddingNew(false);
    setFocusedTag(null);
    setVisibleTags([]);

    try {
      await refreshData(id, "open");
    } finally {
      if (isCurrent()) setDetailsLoading(false);
    }
  };

  const handleAddNewProjectClick = () => {
    if (loading || (loadError && !selectedProjectId)) return;
    if (isDemoMode && !isAuthenticated) {
      confirm({
        title: t("dashboard.dialogs.demoAddProjectTitle"),
        message: t("dashboard.dialogs.demoAddProjectMsg"),
        confirmText: t("dashboard.dialogs.demoAddProjectConfirm"),
        cancelText: t("dashboard.dialogs.demoAddProjectCancel"),
        onConfirm: () => {
          if (onNavigateAuth) {
            handleNavigateAuth();
          } else {
            onNavigatePricing();
          }
        },
      });
      return;
    }

    if (projects.length >= planLimits.maxProjects) {
      confirm({
        title: t("dashboard.dialogs.limitTitle"),
        message: t("dashboard.dialogs.limitMessage", { plan: userPlan, max: planLimits.maxProjects }),
        confirmText: t("dashboard.dialogs.limitConfirm"),
        cancelText: t("dashboard.dialogs.limitCancel"),
        onConfirm: () => onNavigatePricing(),
      });
      return;
    }
    ++actionGeneration.current;
    ++refreshGeneration.current;
    setActionLoading(false);
    setDetailsLoading(false);
    setLoadError(null);
    setProjectData(null);
    setIsAddingNew(true);
    setIsDemoMode(false);
    setSelectedProjectId(null);
  };

  // Opening the review never creates a project or resolves a pending link.
  const [review,setReview] = useState<{
    url:string; tags?:string[]; isCompetitor:boolean; owner:string; request:AbortController;
    valid:()=>boolean; selection?:string[]; quote?:ImportQuote; error?:string; accountConflict?:boolean;
  } | null>(null);
  const reviewRequest=useRef<AbortController|null>(null);
  useEffect(()=>()=>{reviewRequest.current?.abort(); reviewRequest.current=null;},[accountId,sessionToken]);
  const dismissReview=()=>{
    reviewRequest.current?.abort();
    reviewRequest.current=null;
    setReview(null);
  };
  const handleImport = async (url: string, customTags?: string[], isCompetitor = false, selection?:string[]) => {
    const valid=captureAction();
    if (!valid() || !accountId || isDemoMode || actionLoading || loadError) return;
    reviewRequest.current?.abort();
    const request=new AbortController();
    reviewRequest.current=request;
    const draft={url,tags:customTags,isCompetitor,selection,owner:accountId,request,valid};
    setReview(draft);
    try {
      const quote=await analyticsService.previewImport(url,customTags,request.signal,isCompetitor);
      if(!valid() || request.signal.aborted) return;
      if((isCompetitor && !quote.existing && (!quote.isCompetitor || quote.scheduled !== false)) || !quote.id || quote.owner!==accountId || !quote.behanceId ||
        new URL(url).pathname.split("/")[2]!==quote.behanceId ||
        !Number.isSafeInteger(quote.cost)||quote.cost<0||!Number.isSafeInteger(quote.balance)||quote.balance<0||
        !Number.isSafeInteger(quote.expiresAt)||!Array.isArray(quote.phrases)||
        quote.phrases.length!==quote.cost || new Set(quote.phrases).size!==quote.cost ||
        quote.phrases.some(t=>typeof t!=="string"||!t.trim())) throw new Error("Invalid quote");
      setReview({...draft,quote});
    } catch (error) {
      if(!valid()||request.signal.aborted)return;
      if (isProjectAccountConflict(error)) {
        setReview({ ...draft, accountConflict: true });
        return;
      }
      const fallback=en?"Could not load the project. Check the link or retry later. No credits used.":"Не удалось получить состав проекта. Проверьте ссылку или повторите позже. Списания не было.";
      setReview({...draft,error:en?fallback:apiErrorMessage(error,fallback)});
    }
  };

  const confirmImport = async (quote: ImportQuote, selected?:string[], oneTime=false) => {
    const cost=selected?.length ?? quote.cost;
    if(selected && (!quote.canSelect || new Set(selected).size!==cost || selected.some(t=>!quote.phrases.includes(t))))return;
    if(!review || review.quote!==quote || !review.valid() || review.request.signal.aborted ||
      quote.owner!==accountId || cost<=0 || quote.balance<cost || quote.expiresAt<=Date.now())return;
    const url=review.url;
    dismissReview();
    const isCurrent = captureAction();
    if (!isCurrent() || isDemoMode || actionLoading || loadError) return;
    const pendingAtStart = !initialDemo && isAuthenticated ? readAccountPendingProject(accountId) : null;
    invalidateRefresh();
    setActionLoading(true);
    try {
      const newProj = oneTime && selected ? await analyticsService.importCase(quote.id,cost,selected,true) : selected
        ? await analyticsService.importCase(quote.id, cost, selected)
        : await analyticsService.importCase(quote.id, cost);
      if (!isCurrent()) return;
      if (!initialDemo && accountId) {
        if (pendingAtStart && normalizeBehanceProjectUrl(url) === pendingAtStart.url) {
          try {
            const { cleared } = await resolvePendingProject(pendingAtStart, accountId);
            if (!isCurrent()) return;
            if (!cleared) showToast(t("pendingProject.clearFailed"), "error");
          } catch {
            if (!isCurrent()) return;
            showToast(t("pendingProject.clearFailed"), "error");
          }
        }
        setPendingProject(readAccountPendingProject(accountId));
      }
      setProjects((prev) => [newProj, ...prev.filter(project => project.id !== newProj.id)]);
      if (newProj.id !== selectedProjectId) setProjectData(null);
      setSelectedProjectId(newProj.id);
      setActiveFilter("all");
      setIsAddingNew(false);
      setIsDemoMode(false);

      setIsPolling(true);
      showToast(t("dashboard.toasts.importQueued"), "info");
      await refreshData(newProj.id, "open");
    } catch (err) {
      if (!isCurrent()) return;
      if (isProjectAccountConflict(err)) {
        setReview({ ...review, quote: undefined, accountConflict: true });
        return;
      }
      reportScanError(err, t("dashboard.toasts.importError"), url);
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  // REFRESH RANKINGS (SINGLE SCAN)
  const handleRefreshRankings = async () => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId) return;

    if (isDemoMode) {
      showToast(t("dashboard.toasts.demoChartNotice"), "info");
      return;
    }

    if (!projectData?.tagsMatrix.length && selectedProjectInSidebar?.url) {
      return handleImport(selectedProjectInSidebar.url);
    }
    if (!hasEnoughBalance) {
      confirm({
        title: t("dashboard.dialogs.fuelTitle"),
        message: t("dashboard.dialogs.fuelMessage", {
          required: projectData?.tagsMatrix.length || 0,
          balance: projectData?.tagBalance || 0,
        }),
        confirmText: t("dashboard.dialogs.fuelConfirm"),
        cancelText: t("dashboard.dialogs.fuelCancel"),
        onConfirm: () => (onNavigateFuel ?? onNavigatePricing)(),
      });
      return;
    }

    invalidateRefresh();
    setActionLoading(true);
    try {
      await analyticsService.analyzeProject(selectedProjectId);
      if (!isCurrent()) return;
      setIsPolling(true);
      showToast(t("dashboard.toasts.refreshSent"), "info");
      if (projectData) {
        setProjectData(current => current?.activeProject.id === selectedProjectId ? { ...current, status: "PROCESSING" } : current);
      }
    } catch (err) {
      if (!isCurrent()) return;
      reportScanError(err, t("dashboard.toasts.importError"));
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  const updateIdeas = async (action: "save" | "remove", phrases: string[]) => {
    const valid = captureAction();
    if (!valid() || !hasCurrentDetails || !report || report.userId !== accountId || !phrases.length || isDemoMode) return false;
    try {
      const result = await analyticsService.updateIdeas(report.id, action, phrases);
      if (!valid()) return false;
      setProjectData(data => data?.activeProject.id === report.id ? {
        ...data, activeProject: {...data.activeProject, savedIdeas:result.map(phrase=>({phrase}))}
      } : data);
      return true;
    } catch { return false; }
  };

  const changeLabel = async (id: string, isCompetitor: boolean) => {
    const isCurrent = captureAction();
    if (!isCurrent() || !hasCurrentDetails || isDemoMode || id !== selectedProjectId ||
        report?.userId !== accountId || actionLoading || isSelectedProjectBusy) return;
    setActionLoading(true);
    try {
      await analyticsService.setProjectLabel(id, isCompetitor);
      if (!isCurrent()) return;
      setProjects(list => list.map(p => p.id === id ? {...p, isCompetitor} : p));
      setProjectData(data => data?.activeProject.id === id ? {...data,activeProject:{...data.activeProject,isCompetitor}} : data);
      showToast(en ? "Label saved. Schedule unchanged." : "Метка сохранена. Расписание осталось прежним.", "success");
      await refreshData(id, "open");
    } catch {
      if (isCurrent()) showToast(en ? "Could not verify the label. Refresh the list." : "Не удалось подтвердить смену метки. Обновите список.", "error");
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  // TOGGLE AUTO-UPDATE SCHEDULE
  const toggleAutoUpdate = async (state: boolean) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId) return;
    if (isDemoMode) {
      showToast(t("dashboard.toasts.demoRobotNotice"), "info");
      return;
    }

    try {
      await analyticsService.toggleAutoUpdate(selectedProjectId, state);
      if (!isCurrent()) return;
      setProjects((prev) =>
        prev.map((p) => (p.id === selectedProjectId ? { ...p, isScheduled: state } : p)),
      );
      showToast(
        state
          ? t("dashboard.toasts.scheduleEnabled")
          : t("dashboard.toasts.scheduleDisabled"),
        "success",
      );
    } catch (error) {
      if (!isCurrent()) return;
      showToast(getNetworkMessage(error, i18n.language) ?? t("dashboard.toasts.scheduleError"), "error");
    }
  };

  const reportChartError = (error: unknown) => {
    const reason = getNetworkMessage(error, i18n.language);
    const message = i18n.language === "ru" ? "Изменения графика могли не сохраниться." : "Chart changes may not have been saved.";
    showToast(reason ? `${reason} ${message}` : message, "error");
  };

  // TOGGLE TAG ON CHART
  const handleToggleTag = async (tagName: string) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    const isCurrentlyVisible = visibleTags.includes(tagName);
    const newTags = isCurrentlyVisible
      ? visibleTags.filter((t) => t !== tagName)
      : [...visibleTags, tagName];

    setVisibleTags(newTags);

    if (projectData) {
      setProjectData({
        ...projectData,
        tagsMatrix: projectData.tagsMatrix.map((t) =>
          t.tag === tagName ? { ...t, onChart: !isCurrentlyVisible } : t,
        ),
      });
    }

    if (!isDemoMode && selectedProjectId) {
      try {
        await analyticsService.toggleTagOnChart(selectedProjectId, tagName, !isCurrentlyVisible);
        if (!isCurrent()) return;
      } catch (e) {
        if (!isCurrent()) return;
        reportChartError(e);
      }
    }
  };

  // TOGGLE ALL TAGS ON CHART
  const handleToggleAllTags = async (state: boolean) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!projectData) return;

    if (state) {
      const allTags = projectData.tagsMatrix.map((t) => t.tag);
      setVisibleTags(allTags);
      setProjectData({
        ...projectData,
        tagsMatrix: projectData.tagsMatrix.map((t) => ({ ...t, onChart: true })),
      });
    } else {
      setVisibleTags([]);
      setProjectData({
        ...projectData,
        tagsMatrix: projectData.tagsMatrix.map((t) => ({ ...t, onChart: false })),
      });
    }

    if (!isDemoMode && selectedProjectId) {
      try {
        await analyticsService.toggleAllTagsOnChart(selectedProjectId, state);
        if (!isCurrent()) return;
      } catch (e) {
        if (!isCurrent()) return;
        reportChartError(e);
      }
    }
  };

  // ADD CUSTOM TAGS
  const handleSelectedScan = async (names: string[]) => {
    const isCurrent = captureAction();
    if (!isCurrent() || !hasCurrentDetails || !selectedProjectId || !projectData ||
      isSelectedProjectBusy || actionLoading || !names.length || names.length > projectData.tagBalance) return false;
    invalidateRefresh();
    setActionLoading(true);
    try {
      const result = await analyticsService.analyzeSelected(selectedProjectId, names, projectData.activeProject.updatedAt);
      if (!isCurrent() || !result.success) return false;
      setProjectData(current => current?.activeProject.id === selectedProjectId ? { ...current, status: "PENDING" } : current);
      setIsPolling(true);
      showToast(t("dashboard.toasts.refreshSent"), "info");
      return true;
    } catch (error) {
      if (isCurrent()) reportScanError(error, t("dashboard.toasts.importError"));
      return false;
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  const handleAddCustomTags = async (tagsString: string) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId || !tagsString.trim() || actionLoading || loadError) return false;

    if (isDemoMode) {
      showToast(t("dashboard.demo.tagActionNotice"), "info");
      return false;
    }

    if (!hasCurrentDetails || !projectData || isSelectedProjectBusy) return false;
    const tagsList = additionalTags(projectData.tagsMatrix, tagsString);
    if (!tagsList.length || tagsList.length + projectData.tagsMatrix.length > projectData.tagBalance) return false;
    invalidateRefresh();
    setActionLoading(true);
    try {
      await analyticsService.analyzeProject(selectedProjectId, tagsList);
      if (!isCurrent()) return;
      setIsPolling(true);
      setProjectData(current => current?.activeProject.id === selectedProjectId ? { ...current, status: "PENDING" } : current);
      showToast(t("dashboard.toasts.refreshSent"), "info");
      return true;
    } catch (error) {
      if (!isCurrent()) return;
      reportScanError(error, t("dashboard.toasts.customTagsError"));
      return false;
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  // REMOVE TAG FROM PROJECT MONITORING
  const handleRemoveTag = async (tagName: string) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId) return;

    if (isDemoMode) {
      if (projectData) {
        setProjectData(current => current?.activeProject.id === selectedProjectId ? {
          ...current,
          tagsMatrix: current.tagsMatrix.filter((t) => t.tag !== tagName),
        } : current);
      }
      setVisibleTags((prev) => prev.filter((t) => t !== tagName));
      showToast(t("dashboard.toasts.demoTagRemoved", { tag: tagName }), "info");
      return;
    }

    if (actionLoading || loadError || isSelectedProjectBusy || !hasCurrentDetails) return;
    invalidateRefresh();
    setActionLoading(true);
    try {
      await analyticsService.removeTagFromProject(selectedProjectId, tagName);
      if (!isCurrent()) return;
      showToast(t("dashboard.toasts.tagRemoved", { tag: tagName }), "info");
      if (projectData) {
        setProjectData(current => current?.activeProject.id === selectedProjectId ? {
          ...current,
          tagsMatrix: current.tagsMatrix.filter((t) => t.tag !== tagName),
        } : current);
      }
      setVisibleTags((prev) => prev.filter((t) => t !== tagName));
    } catch (error) {
      if (!isCurrent()) return;
      showToast(getNetworkMessage(error, i18n.language) ?? t("dashboard.toasts.tagRemoveError"), "error");
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  // DELETE PROJECT WITH 7-DAY POLICY
  const handleDeleteProject = () => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId || !projectData) return;

    if (isDemoMode) {
      showToast(t("dashboard.toasts.demoCannotDelete"), "info");
      return;
    }

    const isFree = userPlan === "FREE";
    const confirmMsg = isFree
      ? t("dashboard.dialogs.deleteMessageFree", {
          title: selectedProjectInSidebar?.title || "case",
        })
      : t("dashboard.dialogs.deleteMessagePro", {
          title: selectedProjectInSidebar?.title || "case",
        });

    confirm({
      title: t("dashboard.dialogs.deleteTitle"),
      message: confirmMsg,
      confirmText: t("dashboard.dialogs.deleteConfirm"),
      cancelText: t("dashboard.dialogs.deleteCancel"),
      onConfirm: async () => {
        if (!isCurrent()) return;
        setActionLoading(true);
        try {
          await analyticsService.deleteProject(selectedProjectId);
          if (!isCurrent()) return;
          showToast(t("dashboard.toasts.deleteSuccess"), "success");
          const updatedProjects = projects.filter((p) => p.id !== selectedProjectId);
          invalidateRefresh();
          setLoadError(null);
          setProjectData(null);
          setProjects(updatedProjects);
          if (updatedProjects.length > 0) {
            setSelectedProjectId(updatedProjects[0].id);
            await refreshData(updatedProjects[0].id, "open");
          } else {
            setIsAddingNew(true);
            setSelectedProjectId(null);
          }
        } catch (e) {
          if (!isCurrent()) return;
          const msg = getNetworkMessage(e, i18n.language) ?? apiErrorMessage(e, t("dashboard.toasts.deleteError"));
          showToast(msg, "error");
        } finally {
          if (isCurrent()) setActionLoading(false);
        }
      },
    });
  };

  const recipient = !isDemoMode && accountId && user?.id===accountId ? {
    owner:accountId, account:user.email||accountId,paid:planLimits.hasCustomTags,
    plans:onNavigatePricing,en,current:()=>captureAction()(),
  }:undefined;
  return (
    <div className="flex h-screen overflow-hidden bg-behance-grayBg dark:bg-behance-darkBg">
      {review && !isDemoMode && review.owner===accountId && review.valid() && (
        <ImportReview key={review.accountConflict ? "conflict" : review.quote?.id || "loading"} en={en} account={user?.id===accountId && user.email || accountId}
          url={review.url} quote={review.quote} error={review.error} accountConflict={review.accountConflict}
          requested={review.tags} initialSelection={review.selection} onEdit={dismissReview} onRetry={selected=>void handleImport(review.url,review.tags,review.isCompetitor,selected ?? review.selection)}
          onConfirm={(quote,selected,once)=>void confirmImport(quote,selected,once)} />
      )}
      {/* ONBOARDING WELCOME MODAL */}
      <WelcomeModal
        isOpen={showWelcome && !loading && !loadError && !isDemoMode && Boolean(isAuthenticated)}
        hasPendingProject={Boolean(pendingProjectUrl)}
        onClose={() => setShowWelcome(false)}
        onOpenTutorial={() => setIsVideoTutorialOpen(true)}
      />

      {/* VIDEO TUTORIAL MODAL */}
      <VideoTutorialModal
        isOpen={isVideoTutorialOpen}
        onClose={() => setIsVideoTutorialOpen(false)}
      />

      {/* PERSONAL PROFILE MODAL (ЛИЧНЫЙ КАБИНЕТ) */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        email={user?.email}
        userPlan={normalizePlan(user?.plan)}
        isEmailVerified={user?.isEmailVerified}
        planExpiresAt={user?.planExpiresAt}
        tagBalance={isDemoMode ? user?.tagBalance ?? 0 : projectData?.tagBalance ?? user?.tagBalance ?? 0}
        onNavigatePlans={onNavigatePricing}
        onLogout={logout}
      />

      {/* SIDEBAR */}
      <ProjectsSidebar
        projects={projects}
        selectedProjectId={selectedProjectId}
        isDemoMode={isDemoMode}
        isAddingNew={isAddingNew}
        userPlan={userPlan}
        maxProjects={planLimits.maxProjects}
        isAdmin={isAdmin}
        isAuthenticated={isAuthenticated}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectProject={id => {
          if (id !== selectedProjectId || isAddingNew || isDemoMode) leaveDraft(() => void handleProjectSelect(id));
        }}
        onAddNewProject={() => leaveDraft(handleAddNewProjectClick)}
        onTryDemo={() => leaveDraft(() => void handleTryDemo())}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onNavigateAuth={onNavigateAuth ? handleNavigateAuth : undefined}
        onNavigatePricing={onNavigatePricing}
        onNavigateLegal={onNavigateLegal}
        onNavigateAdmin={onNavigateAdmin}
        logout={logout}
      />

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-y-auto flex flex-col relative">
        {/* TOP DEMO NOTIFICATION BANNER FOR GUESTS */}
        {!isAuthenticated && isDemoMode && (
          <div className="bg-gradient-to-r from-behance-blue via-indigo-600 to-blue-700 text-white px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 sm:sticky sm:top-0 z-40 shadow-sm">
            <div className="flex items-center gap-2">
              <span>{t("dashboard.demo.bannerText")}</span>
            </div>
            <button
              onClick={handleNavigateAuth}
              type="button"
              className="px-4 py-1.5 rounded-xl bg-white text-behance-blue font-black uppercase text-[11px] shadow-sm hover:scale-105 transition-all cursor-pointer shrink-0"
            >
              {t("landing.nav.startFree")}
            </button>
          </div>
        )}

        {(loading || detailsLoading) && (
          <div role="status" aria-label={i18n.language === "ru" ? "Загрузка данных" : "Loading data"} className="absolute inset-0 z-50 bg-white/50 dark:bg-black/50 backdrop-blur-sm flex flex-col gap-3 p-4 text-zinc-900 dark:text-zinc-100 items-center justify-center animate-in fade-in">
            <div className="w-8 h-8 border-4 border-behance-blue border-t-transparent rounded-full animate-spin"></div>
            <WaitingLabel delayed />
          </div>
        )}

        <div className="flex-1 p-4 md:p-8 lg:p-10 text-zinc-900 dark:text-zinc-100">
          {loadError && !loading && (
            <section role="alert" className="sticky top-2 z-20 mb-6 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-50 dark:bg-zinc-900 p-4 text-sm">
              <p>{loadError.message}</p>
              {!projectData && !isAddingNew && (
                <button type="button" onClick={() => setIsMobileSidebarOpen(true)} aria-expanded={isMobileSidebarOpen}
                  className="lg:hidden rounded-xl border border-current px-4 py-2 font-bold">
                  {t("modals.addProject.myProjects")}
                </button>
              )}
              <button type="button" disabled={detailsLoading || actionLoading} onClick={retryLoad}
                className="rounded-xl bg-behance-blue px-4 py-2 font-bold text-white disabled:opacity-50">
                {i18n.language === "ru" ? "Обновить данные" : "Refresh data"}
              </button>
            </section>
          )}
          {pendingProjectUrl && !loading && !isAddingNew && projects.length > 0 && (
            <section aria-label={t("pendingProject.offerTitle")} className="mb-6 max-w-7xl mx-auto space-y-3 rounded-2xl border border-behance-blue/20 bg-behance-blue/5 p-4 text-xs">
              <h2 className="font-bold">{t("pendingProject.offerTitle")}</h2>
              <p className="break-all font-mono">{pendingProjectUrl}</p>
              <p className="opacity-70">{t("pendingProject.offerDescription")}</p>
              <div className="flex flex-wrap gap-4">
                <button type="button" disabled={actionLoading || pendingResolveLoading} onClick={handleAddNewProjectClick} className="font-bold text-behance-blue underline underline-offset-4 disabled:opacity-50">{t("pendingProject.add")}</button>
                <button type="button" disabled={actionLoading || pendingResolveLoading} onClick={handleClearPendingProject} className="text-behance-blue underline underline-offset-4 disabled:opacity-50">{t("pendingProject.clear")}</button>
              </div>
            </section>
          )}
          {isAddingNew && !isDemoMode ? (
            <AddProjectView recipient={recipient}
              key={accountId || "guest"}
              balance={user?.tagBalance}
              hasCustomTags={planLimits.hasCustomTags}
              actionLoading={actionLoading || pendingResolveLoading}
              awaitingStatus={Boolean(loadError)}
              onImport={handleImport}
              onTryDemo={handleTryDemo}
              onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
              onOpenVideoTutorial={() => setIsVideoTutorialOpen(true)}
              initialUrl={pendingProjectUrl || undefined}
              onClearPendingProject={pendingProjectUrl ? handleClearPendingProject : undefined}
            />
          ) : !loading && !loadError && !isDemoMode && projects.length === 0 ? (
            <EmptyProjectsView recipient={recipient}
              key={accountId || "guest"}
              onAddProject={handleImport}
              onLoadDemo={handleTryDemo}
              isAdding={actionLoading || pendingResolveLoading}
              initialUrl={pendingProjectUrl || undefined}
              onClearPendingProject={pendingProjectUrl ? handleClearPendingProject : undefined}
            />
          ) : firstImportUrl && projectData ? (
            <FirstImportStatus
              projectUrl={firstImportUrl}
              reason={projectData.analysisError || undefined}
              failed={projectData.status === "FAILED"}
              disabled={actionLoading || Boolean(loadError) || detailsLoading || loading || isSelectedProjectBusy}
              onRetry={handleRefreshRankings}
              onOpenMenu={() => setIsMobileSidebarOpen(true)}
              onDelete={handleDeleteProject}
            />
          ) : (
            selectedProjectId &&
            projectData && (
              <div className="max-w-7xl mx-auto space-y-6 md:space-y-8 animate-in fade-in duration-300">
                {isDemoMode && (
                  <>
                  <DemoPreview />
                  <DemoProjectLinkForm onAccountContinue={() => {
                    if (initialDemo) return;
                    setPendingProject(readAccountPendingProject(accountId));
                    if (projects.length) {
                      void handleProjectSelect(projects[0].id);
                    } else {
                      invalidateActions();
                      setIsDemoMode(false);
                      setIsAddingNew(true);
                      setSelectedProjectId(null);
                      setProjectData(null);
                    }
                  }} />
                  </>
                )}
                {/* 1. PROJECT HEADER */}
                <DashboardHeader
                  project={selectedProjectInSidebar ?? null}
                  tagBalance={projectData.tagBalance}
                  scheduledTagCount={hasCurrentDetails ? projectData.tagsMatrix.length : null}
                  isDemoMode={isDemoMode}
                  isBusy={isSelectedProjectBusy}
                  actionLoading={actionLoading || Boolean(loadError) || !hasCurrentDetails}
                  status={projectData.status}
                  userPlan={userPlan}
                  onRefreshRankings={handleRefreshRankings}
                  onReimportTags={selectedProjectInSidebar?.url ? () => void handleImport(selectedProjectInSidebar.url) : undefined}
                  onToggleSchedule={() => void toggleAutoUpdate(!selectedProjectInSidebar?.isScheduled)}
                  onNavigatePricing={onNavigatePricing}
                  onNavigateFuel={onNavigateFuel}
                  onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
                  onOpenVideoTutorial={() => setIsVideoTutorialOpen(true)}
                  onOpenShareCard={() => setIsShareCardOpen(true)}
                  onDeleteProject={handleDeleteProject}
                />

                {hasCurrentDetails && selectedProjectInSidebar?.userId === accountId && report?.userId === accountId && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <label className="flex items-center gap-2 font-semibold">
                      {en ? "Label" : "Метка"}
                      <select className="min-h-10 rounded-xl border border-zinc-300 bg-white px-3 dark:border-zinc-700 dark:bg-zinc-900"
                        disabled={actionLoading || isSelectedProjectBusy}
                        value={selectedProjectInSidebar.isCompetitor ? "competitor" : "own"}
                        onChange={event => void changeLabel(selectedProjectInSidebar.id, event.target.value === "competitor")}>
                        <option value="own">{t("modals.addProject.mine")}</option>
                        <option value="competitor">{t("modals.addProject.competitor")}</option>
                      </select>
                    </label>
                    <span>{en ? "Only visible to you. Changing the label keeps the schedule." : "Видна только вам. Смена метки сохраняет расписание."}</span>
                  </div>
                )}
                {hasCurrentDetails && projectData.tagsMatrix.length > 0 && (
                  <ScanStatus
                    lastAnalyzedAt={projectData.lastAnalyzedAt}
                    hasMeasurements={projectData.tagsMatrix.some(({ currentRank }) => currentRank === -1 || (currentRank ?? 0) > 0)}
                    intervalHours={planLimits.intervalHours}
                    busy={isSelectedProjectBusy}
                    failed={projectData.status === "FAILED"}
                    scheduled={Boolean(selectedProjectInSidebar?.isScheduled)}
                    needed={projectData.tagsMatrix.length}
                    available={projectData.tagBalance}
                    onManageTags={() => tagsRef.current?.showAll()}
                    onNavigateFuel={onNavigateFuel ?? onNavigatePricing}
                  />
                )}

                {hasCurrentDetails && projectData.status === "FAILED" && projectData.analysisError && (
                  <p role="status" className="my-3 text-sm text-amber-900 dark:text-amber-200 [overflow-wrap:anywhere]">
                    {scanFailureMessage(projectData.analysisError, t)}
                  </p>
                )}
                {hasCurrentDetails && projectData.tagsMatrix.some(tag =>
                  tag.checkedAt && (!projectData.lastAnalyzedAt || Date.parse(tag.checkedAt) > Date.parse(projectData.lastAnalyzedAt) + 1000)) && (
                  <p className="my-3 text-sm text-slate-700 dark:text-slate-300">{en
                    ? "The report combines measurements from different scans. See each tag for its date. The date above is for a full scan."
                    : "В отчёте есть замеры из разных проверок. Даты указаны у тегов. Выше показана дата полной проверки."}</p>
                )}
                {hasCurrentDetails && !isDemoMode && accountId && report && report.userId===accountId && (
                  <SearchRecap key={"recap-"+report.id} data={projectData} history={history} en={en} paid={planLimits.hasCustomTags}/>
                )}
                {hasCurrentDetails && !isDemoMode && accountId && report && report.userId===accountId && (
                  <StoredPhrases key={accountId+report.id} recipient={recipient} url={report.url}
                    disabled={actionLoading||isSelectedProjectBusy} apply={phrases=>tagsRef.current?.appendDraft(phrases)} />
                )}
                {hasCurrentDetails && projectData.activeProject.updatedAt && (
                  <SelectedScan key={`scan-${selectedProjectId}`} en={en} tags={projectData.tagsMatrix} project={projectData.activeProject.title}
                    available={projectData.tagBalance} busy={actionLoading || isSelectedProjectBusy} submit={handleSelectedScan} />
                )}

                {hasCurrentDetails && accountId && report && report.userId === accountId && !report.isCompetitor && (
                  <CompetitorPositions key={accountId + ":" + report.id} project={report} projects={projects} en={en}
                    busy={actionLoading || isSelectedProjectBusy} capture={captureAction}
                    onDraft={planLimits.hasCustomTags ? phrases=>tagsRef.current?.appendDraft(phrases) : undefined} />
                )}

                {/* 2. VERDICT STATUS & TRAFFIC LIGHT */}
                <MetricsGrid
                  stats={stats}
                  views={projectData.activeProject?.views || 0}
                  appreciations={projectData.activeProject?.appreciations || 0}
                  comments={projectData.activeProject?.comments || 0}
                  activeFilter={activeFilter}
                  onFilterChange={setActiveFilter}
                  tags={projectData.tagsMatrix.map((t) => t.tag)}
                  top10Tags={projectData.tagsMatrix
                    .filter((t) => typeof t.currentRank === "number" && t.currentRank >= 1 && t.currentRank <= 10)
                    .map((t) => t.tag)}
                />

                {(hasCurrentDetails || isDemoMode) && (
                  <PositionDrops key={`drops-${selectedProjectId}`} tags={projectData.tagsMatrix} status={projectData.status} en={en} />
                )}
                {canAudit && openReportAudit && (
                  <section className="flex flex-col gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="font-bold ym-hide-content">{report.title}</p>
                      <p>{en ? "Check the title against the description and tags. Choose which tags to bring over. No scan credits used."
                        : "Сверьте название с описанием и тегами. Вы сами выберете теги для аудита. Проверки с баланса не спишутся."}</p>
                    </div>
                    <button type="button" className="shrink-0 rounded-lg bg-blue-700 px-4 py-3 font-bold text-white hover:bg-blue-800"
                      onClick={() => {
                        if (!captureAction()()) {
                          showToast(en ? "Session changed. Reload this page." : "Сессия изменилась. Обновите страницу.", "error");
                        } else if (tagsRef.current?.hasDraft()) {
                          showToast(en ? "Finish adding tags or clear the tag input before leaving." : "Завершите добавление тегов или очистите поле перед переходом.", "info");
                        } else openReportAudit(report);
                      }}>
                      {en ? "Audit this project" : "Проверить этот кейс"}
                    </button>
                  </section>
                )}

                {/* 3. CRYSTAL CLEAR TAGS LIST */}
                <TagsMatrix
                  ref={tagsRef}
                  tagBalance={hasCurrentDetails ? projectData.tagBalance : undefined}
                  onFilterChange={setActiveFilter}
                  tags={sortedAndFilteredTags}
                  visibleTags={visibleTags}
                  key={`matrix-${selectedProjectId}`}
                  projectTitle={projectData.activeProject.title}
                  publicTags={report?.publicTagsAt ? report.publicTags : undefined}
                  savedIdeas={report?.savedIdeas?.map(i=>i.phrase)}
                  updateIdeas={hasCurrentDetails && report?.userId === accountId && !isDemoMode ? updateIdeas : undefined}
                  tagColors={tagColors}
                  activeFilter={activeFilter}
                  hasCustomTags={planLimits.hasCustomTags}
                  isDemoMode={isDemoMode}
                  isBusy={isSelectedProjectBusy}
                  isResultLoading={detailsLoading || actionLoading || loading || Boolean(loadError) || (!isDemoMode && !hasCurrentDetails)}
                  analysisStatus={projectData.status}
                  analysisError={projectData.analysisError}
                  lastAnalyzedAt={projectData.lastAnalyzedAt}
                  onToggleTag={handleToggleTag}
                  onToggleAllTags={() => void handleToggleAllTags(visibleTags.length === 0)}
                  onAddCustomTags={handleAddCustomTags}
                  onRemoveTag={handleRemoveTag}
                  onFocusTag={(t) => setFocusedTag((prev) => (prev === t ? null : t))}
                />

                {/* 4. MAIN RANKINGS TIMELINE CHART */}
                <RankingsChart
                  hasHistory={Boolean(planLimits.hasCharts || isDemoMode)}
                  history={history}
                  visibleTags={visibleTags}
                  focusedTag={focusedTag}
                  tagColors={tagColors}
                  onNavigatePricing={onNavigatePricing}
                />
              </div>
            )
          )}
        </div>

        {/* FOOTER */}
        <Footer onNavigateLegal={onNavigateLegal} onNavigatePricing={onNavigatePricing} />

        {/* SHARE CARD MODAL */}
        {selectedProjectInSidebar && (
          <ShareCardModal
            isOpen={isShareCardOpen}
            onClose={() => setIsShareCardOpen(false)}
            project={selectedProjectInSidebar ?? null}
            tags={projectData?.tagsMatrix || sortedAndFilteredTags || []}
            views={projectData?.activeProject?.views ?? selectedProjectInSidebar.views ?? 0}
            appreciations={projectData?.activeProject?.appreciations ?? selectedProjectInSidebar.appreciations ?? 0}
          />
        )}
      </div>
    </div>
  );
};
