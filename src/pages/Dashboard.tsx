import { recordReportViewed } from "../services/productEvents";
import { recordCtaClick } from "../services/acquisition";
import { normalizeBehanceProjectUrl, readAccountPendingProject, resolvePendingProject, type AccountPendingProject } from "../services/pendingProject";
import { useLocation } from "react-router-dom";
import React, { useState, useEffect, useCallback, useMemo, useRef, useEffectEvent, useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import { apiErrorMessage } from "../utils/apiErrorMessage";
import { scanFailureMessage } from "../utils/scanFailureMessage";
import { readLocalStorage } from "../utils/browserStorage";
import { analyticsService } from "../services/analyticsService";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../hooks/useAuth";
import { ProjectsSidebar } from "../components/dashboard/ProjectsSidebar";
import { MetricsGrid } from "../components/dashboard/MetricsGrid";
import { RankingsChart } from "../components/dashboard/RankingsChart";
import { TagsMatrix } from "../components/dashboard/TagsMatrix";
import { FirstImportStatus } from "../components/dashboard/FirstImportStatus";
import { DashboardHeader } from "../components/dashboard/DashboardHeader";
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
  const { showToast, confirm, closeConfirm } = useToast();
  const { user: accountId, profile: user, isAuthenticated, isAdmin } = useAuth();
  const refreshGeneration = useRef(0);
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
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "top10" | "potential" | "lost">("all");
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

  // The backend creates this placeholder before it can read any Behance metadata.
  // Never replace a measured report, even when a later refresh fails.
  const firstImportUrl = !isDemoMode && selectedProjectId &&
    selectedProjectInSidebar?.id === selectedProjectId &&
    projectData?.activeProject?.id === selectedProjectId &&
    selectedProjectInSidebar.title === "Importing..." &&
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
    return ["PENDING", "PROCESSING"].includes(selectedProjectInSidebar.analysisStatus) || projectData?.status === "PROCESSING";
  }, [selectedProjectInSidebar, projectData?.status]);

  const hasCurrentDetails = !isDemoMode && !detailsLoading && !loading && Boolean(selectedProjectId) &&
    selectedProjectInSidebar?.id === selectedProjectId && projectData?.activeProject?.id === selectedProjectId;
  const previousScan = hasCurrentDetails && !isSelectedProjectBusy &&
    projectData?.status === "FAILED" && projectData.lastAnalyzedAt && Number.isFinite(Date.parse(projectData.lastAnalyzedAt))
    ? projectData.lastAnalyzedAt
    : null;

  const stats = useMemo(() => {
    if (!projectData || !projectData.tagsMatrix) {
      return { top10: 0, potential: 0, total: 0, lost: 0, visibility: 0 };
    }
    const matrix = projectData.tagsMatrix;
    const top10 = matrix.filter((t) => typeof t.currentRank === "number" && t.currentRank >= 1 && t.currentRank <= 10).length;
    const potential = matrix.filter((t) => typeof t.currentRank === "number" && t.currentRank > 10 && t.currentRank <= 30).length;
    const total = matrix.length;
    const lost = matrix.filter(t => typeof t.currentRank === "number" && t.currentRank <= 0).length;
    const visibility = total > 0 ? Math.round((top10 / total) * 100) : 0;
    return { top10, potential, total, lost, visibility };
  }, [projectData]);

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
    return [...projectData.tagsMatrix].sort((a, b) => {
      const rankA = typeof a.currentRank === "number" ? a.currentRank : 9999;
      const rankB = typeof b.currentRank === "number" ? b.currentRank : 9999;
      return rankA - rankB;
    });
  }, [projectData]);

  // Dynamic smart suggestions based on active project title and niche
  const suggestedTags = useMemo(() => {
    if (isDemoMode || selectedProjectId === MOCK_DEMO_PROJECT.id) {
      return ["smartwatch", "applewatch", "wearable", "uidesign", "fitnessapp"];
    }

    const title = selectedProjectInSidebar?.title || "";
    if (!title) return [];

    const words = title
      .toLowerCase()
      .replace(/[^a-zа-я0-9\s]/gi, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !["the", "and", "for", "with", "case", "study"].includes(w));

    const existingTags = new Set(
      (projectData?.tagsMatrix || []).map((t) => t.tag.toLowerCase().replace(/^#/, "").trim())
    );

    const candidates = new Set<string>();

    for (const word of words) {
      if (!existingTags.has(word) && candidates.size < 5) {
        candidates.add(word);
      }
    }

    const lowerTitle = title.toLowerCase();
    const nichePresets: Record<string, string[]> = {
      perfume: ["packaging", "branding", "identity", "cosmetics", "bottle"],
      identity: ["branding", "logodesign", "visualidentity", "stationery"],
      packaging: ["packagingsociety", "boxdesign", "labeldesign", "mockup"],
      brand: ["branding", "identity", "packaging", "typography"],
      ui: ["uidesign", "uxdesign", "figma", "appdesign", "webdesign"],
      ux: ["uxdesign", "uidesign", "wireframe", "userexperience"],
      web: ["webdesign", "landingpage", "responsive", "website"],
      "3d": ["3drender", "octane", "blender", "cinema4d", "cgi"],
      motion: ["motiondesign", "animation", "aftereffects", "motiongraphics"],
    };

    for (const [key, preset] of Object.entries(nichePresets)) {
      if (lowerTitle.includes(key)) {
        for (const tag of preset) {
          if (!existingTags.has(tag) && candidates.size < 5) {
            candidates.add(tag);
          }
        }
      }
    }

    return Array.from(candidates);
  }, [isDemoMode, selectedProjectId, selectedProjectInSidebar?.title, projectData?.tagsMatrix]);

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
    async (targetId: string, isInitialLoad = false) => {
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
      const token = readLocalStorage("token");
      try {
        const [detailsRes, historyRes, listRes] = await Promise.all([
          analyticsService.getProjectDetails(targetId),
          analyticsService.getProjectHistory(targetId),
          analyticsService.getUserProjects(),
        ]);

        if (generation !== refreshGeneration.current || token !== readLocalStorage("token")) return;
        const prevStatus = projectData?.status;
        if (prevStatus === "PROCESSING" && detailsRes.status === "IDLE" && detailsRes.lastAnalyzedAt) {
          fireConfetti();
          showToast(t("dashboard.toasts.updateSuccess"), "success");
          if (visibleTags.length === 0) {
            const allTags = detailsRes.tagsMatrix.map((t) => t.tag);
            setVisibleTags(allTags);
            analyticsService.toggleAllTagsOnChart(targetId, true).catch(() => {});
          }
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
        console.error("Failed to refresh dashboard data", e);
      }
    },
    [projectData, visibleTags.length, showToast, t],
  );

  const handleTryDemo = useCallback(async () => {
    ++actionGeneration.current;
    ++refreshGeneration.current;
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

  // Initial load
  const loadInitialProject = useEffectEvent((id: string) => refreshData(id, true));
  const invalidateRefresh = useCallback(() => { ++refreshGeneration.current; }, []);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      await Promise.resolve();
      if (!mounted) return;
      setLoading(true);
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

      try {
        const list = await analyticsService.getUserProjects();
        if (!mounted) return;

        const safeList = list || [];
        setProjects(safeList);

        if (safeList.length > 0) {
          const firstId = safeList[0].id;
          setSelectedProjectId(firstId);
          setIsDemoMode(false);
          await loadInitialProject(firstId);
        } else {
          setIsAddingNew(true);
        }
      } catch (err) {
        console.error("Error during dashboard init", err);
      } finally {
        if (mounted) setLoading(false);
      }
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
    if (isPolling && selectedProjectId && !isDemoMode) {
      intervalId = setInterval(() => {
        refreshData(selectedProjectId);
      }, 3000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isPolling, selectedProjectId, refreshData, isDemoMode]);

  // --- USER ACTIONS ---
  const handleProjectSelect = async (id: string) => {
    if (id === selectedProjectId && !isAddingNew && !isDemoMode) return;

    ++actionGeneration.current;
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    setActionLoading(false);
    setSelectedProjectId(id);
    setIsDemoMode(false);
    setDetailsLoading(true);
    setIsAddingNew(false);
    setFocusedTag(null);
    setVisibleTags([]);

    try {
      await refreshData(id, true);
    } catch {
      if (isCurrent()) showToast(t("dashboard.toasts.loadError"), "error");
    } finally {
      if (isCurrent()) setDetailsLoading(false);
    }
  };

  const handleAddNewProjectClick = () => {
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
    setIsAddingNew(true);
    setIsDemoMode(false);
    setSelectedProjectId(null);
  };

  // IMPORT CASE
  const handleImport = async (url: string, customTags?: string[]) => {
    const isCurrent = captureAction();
    if (!isCurrent() || isDemoMode) return;
    const pendingAtStart = !initialDemo && isAuthenticated ? readAccountPendingProject(accountId) : null;
    setActionLoading(true);
    try {
      const newProj = await analyticsService.importCase(url, customTags);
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
      setSelectedProjectId(newProj.id);
      setIsAddingNew(false);
      setIsDemoMode(false);

      setIsPolling(true);
      showToast(t("dashboard.toasts.importQueued"), "info");
      await refreshData(newProj.id, true);
    } catch (err) {
      if (!isCurrent()) return;
      const msg = apiErrorMessage(err, t("dashboard.toasts.importError"));
      showToast(msg, "error");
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

    setActionLoading(true);
    try {
      if (!projectData?.tagsMatrix.length && selectedProjectInSidebar?.url) {
        await analyticsService.importCase(selectedProjectInSidebar.url);
      } else {
        await analyticsService.analyzeProject(selectedProjectId);
      }
      if (!isCurrent()) return;
      setIsPolling(true);
      showToast(t("dashboard.toasts.refreshSent"), "info");
      if (projectData) {
        setProjectData(current => current?.activeProject.id === selectedProjectId ? { ...current, status: "PROCESSING" } : current);
      }
    } catch (err) {
      if (!isCurrent()) return;
      const msg = apiErrorMessage(err, t("dashboard.toasts.importError"));
      showToast(msg, "error");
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
    } catch {
      if (!isCurrent()) return;
      showToast(t("dashboard.toasts.scheduleError"), "error");
    }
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
        console.error("Failed to sync tag chart visibility", e);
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
        console.error("Failed to sync all tags on chart", e);
      }
    }
  };

  // ADD CUSTOM TAGS
  const handleAddCustomTags = async (tagsString: string) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId || !tagsString.trim()) return;

    if (isDemoMode) {
      showToast(t("dashboard.demo.tagActionNotice"), "info");
      return;
    }

    setActionLoading(true);
    try {
      const tagsList = tagsString
        .split(/[\n,;]+/)
        .map((t) => t.replace(/^#/, "").trim())
        .filter((t) => t.length > 0);

      await analyticsService.analyzeProject(selectedProjectId, tagsList);
      if (!isCurrent()) return;
      setIsPolling(true);
      showToast(t("dashboard.toasts.customTagsAdded", { count: tagsList.length }), "success");
    } catch {
      if (!isCurrent()) return;
      showToast(t("dashboard.toasts.customTagsError"), "error");
    } finally {
      if (isCurrent()) setActionLoading(false);
    }
  };

  // ADD SUGGESTED TAG
  const handleAddSuggestedTag = async (tagName: string) => {
    const isCurrent = captureAction();
    if (!isCurrent()) return;
    if (!selectedProjectId) return;

    if (isDemoMode) {
      showToast(t("dashboard.demo.tagActionNotice"), "info");
      return;
    }

    setActionLoading(true);
    try {
      await analyticsService.analyzeProject(selectedProjectId, [tagName]);
      if (!isCurrent()) return;
      setIsPolling(true);
      showToast(t("dashboard.toasts.tagAdded", { tag: tagName }), "success");
    } catch {
      if (!isCurrent()) return;
      showToast(t("dashboard.toasts.tagAddError"), "error");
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
    } catch {
      if (!isCurrent()) return;
      showToast(t("dashboard.toasts.tagRemoveError"), "error");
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
          setProjects(updatedProjects);
          if (updatedProjects.length > 0) {
            setSelectedProjectId(updatedProjects[0].id);
            await refreshData(updatedProjects[0].id, true);
          } else {
            setIsAddingNew(true);
            setSelectedProjectId(null);
            setProjectData(null);
          }
        } catch (e) {
          if (!isCurrent()) return;
          const msg = apiErrorMessage(e, t("dashboard.toasts.deleteError"));
          showToast(msg, "error");
        } finally {
          if (isCurrent()) setActionLoading(false);
        }
      },
    });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-behance-grayBg dark:bg-behance-darkBg">
      {/* ONBOARDING WELCOME MODAL */}
      <WelcomeModal
        isOpen={showWelcome && !loading && !isDemoMode && Boolean(isAuthenticated)}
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
        onSelectProject={handleProjectSelect}
        onAddNewProject={handleAddNewProjectClick}
        onTryDemo={handleTryDemo}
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
          <div className="bg-gradient-to-r from-behance-blue via-indigo-600 to-blue-700 text-white px-4 py-3 text-xs font-bold flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left animate-in fade-in sticky top-0 z-40 shadow-md">
            <div className="flex items-center gap-2">
              <span className="text-base">👁️</span>
              <span>{t("dashboard.demo.bannerText")}</span>
            </div>
            <button
              onClick={handleNavigateAuth}
              type="button"
              className="px-4 py-1.5 rounded-xl bg-white text-behance-blue font-black uppercase text-[11px] shadow-sm hover:scale-105 transition-all cursor-pointer shrink-0"
            >
              🚀 {t("landing.nav.startFree")}
            </button>
          </div>
        )}

        {detailsLoading && (
          <div className="absolute inset-0 z-50 bg-white/50 dark:bg-black/50 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
            <div className="w-8 h-8 border-4 border-behance-blue border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        <div className="flex-1 p-4 md:p-8 lg:p-10 text-zinc-900 dark:text-zinc-100">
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
            <AddProjectView
              key={accountId || "guest"}
              hasCustomTags={planLimits.hasCustomTags}
              actionLoading={actionLoading || pendingResolveLoading}
              onImport={handleImport}
              onTryDemo={handleTryDemo}
              onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
              onOpenVideoTutorial={() => setIsVideoTutorialOpen(true)}
              initialUrl={pendingProjectUrl || undefined}
              onClearPendingProject={pendingProjectUrl ? handleClearPendingProject : undefined}
            />
          ) : !loading && !isDemoMode && projects.length === 0 ? (
            <EmptyProjectsView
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
              failed={projectData.status === "FAILED"}
              disabled={actionLoading || detailsLoading || loading || isSelectedProjectBusy}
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
                  <section aria-labelledby="demo-sample-title" className="p-4 rounded-2xl border border-behance-blue/20 bg-behance-blue/5 text-xs leading-relaxed">
                    <h2 id="demo-sample-title" className="mb-2 font-bold">{t("dashboard.demo.sampleTitle")}</h2>
                    <p>{t("dashboard.demo.sampleNotice")}</p>
                    <details className="mt-2">
                      <summary className="cursor-pointer font-bold">{t("common.rankMethod.title")}</summary>
                      <p className="mt-3">{t("common.rankMethod.scope")}</p>
                      <ul className="mt-2 space-y-1 list-disc pl-4">
                        {["position", "outside", "unmeasured", "failed"].map((key) => (
                          <li key={key}>{t(`common.rankMethod.${key}`)}</li>
                        ))}
                      </ul>
                    </details>
                  </section>
                  </>
                )}
                {/* 1. PROJECT HEADER */}
                <DashboardHeader
                  project={selectedProjectInSidebar ?? null}
                  tagBalance={projectData.tagBalance}
                  scheduledTagCount={hasCurrentDetails ? projectData.tagsMatrix.length : null}
                  isDemoMode={isDemoMode}
                  isBusy={isSelectedProjectBusy}
                  actionLoading={actionLoading}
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

                {previousScan && (
                  <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-800 dark:text-amber-300">
                    {t("dashboard.status.previousResult")}{" "}
                    <time dateTime={previousScan}>
                      {new Date(previousScan).toLocaleString(i18n.language.startsWith("en") ? "en-US" : "ru-RU", {
                        year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "shortOffset",
                      })}
                    </time>
                  </p>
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

                {/* 3. CRYSTAL CLEAR TAGS LIST */}
                <TagsMatrix
                  tags={sortedAndFilteredTags}
                  visibleTags={visibleTags}
                  suggestedTags={suggestedTags}
                  tagColors={tagColors}
                  activeFilter={activeFilter}
                  hasCustomTags={planLimits.hasCustomTags}
                  isDemoMode={isDemoMode}
                  isBusy={isSelectedProjectBusy}
                  isResultLoading={detailsLoading || actionLoading || loading}
                  analysisStatus={projectData.status}
                  analysisError={projectData.analysisError}
                  lastAnalyzedAt={projectData.lastAnalyzedAt}
                  onToggleTag={handleToggleTag}
                  onToggleAllTags={() => void handleToggleAllTags(visibleTags.length === 0)}
                  onAddCustomTags={handleAddCustomTags}
                  onAddSuggestedTag={handleAddSuggestedTag}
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
