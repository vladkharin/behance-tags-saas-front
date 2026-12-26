import { googleView } from "./services/googleAnalytics";
import { AnalyticsConsent } from "./components/AnalyticsConsent";
import { SearchPlanner } from "./components/SearchPlanner";
import { useTranslation } from "react-i18next";
import { workshopPaths, workshopPath } from "./data/workshopPaths";
import { CompetitorAnalysisPage } from "./pages/CompetitorAnalysisPage";
import { ProjectAuditPage } from "./pages/ProjectAuditPage";
import { useContext, useEffect } from "react";
import { normalizeBehanceProjectUrl } from "./services/pendingProject";
import { CaseOwner } from "./context/caseOwner";
import { CaseWorkspace, useCaseWorkspace } from "./context/caseWorkspace";
import { CoverCheckerPage } from "./pages/CoverCheckerPage";
import { DescriptionGeneratorPage } from "./pages/DescriptionGeneratorPage";
import { TitleGeneratorPage } from "./pages/TitleGeneratorPage";
import { listenForPageUse, restoredPage } from "./services/anonymousCounts";
import { recordVisit, TAG_GENERATOR_PATH } from "./services/acquisition";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ToastContainer } from "./components/ui/ToastContainer";
import { ConfirmModal } from "./components/ui/ConfirmModal";
import { AuthForm } from "./components/AuthForm";
import { useAuth } from "./hooks/useAuth";
import { deferRoute } from "./components/deferRoute";
import { Plans } from "./pages/Plans";
import { LandingPage } from "./pages/LandingPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { OfferPage } from "./pages/OfferPage";
import { RefundPage } from "./pages/RefundPage";
import { HelpPage } from "./pages/HelpPage";
import { GuidesListPage } from "./pages/GuidesListPage";
import { GuideDetailPage } from "./pages/GuideDetailPage";
import { TagsCatalogPage } from "./pages/TagsCatalogPage";
import { NicheTagDetailPage } from "./pages/NicheTagDetailPage";
import { TagGeneratorPage } from "./pages/TagGeneratorPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { PageMetadata } from "./components/PageMetadata";
import { NotFoundPage } from "./pages/NotFoundPage";
import { getLegacyGuideRedirect } from "./seo/legacyGuides";

const Dashboard = deferRoute(() => import("./pages/Dashboard").then(module => module.Dashboard));
const AdminDashboard = deferRoute(() => import("./pages/AdminDashboard").then(module => module.AdminDashboard));

const AuthRoute: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { state } = useLocation();
  const { comparison, carry } = useContext(CaseWorkspace);

  if (isAuthenticated) {
    if (state?.workshopLogin === true && carry) {
      return <Navigate to={workshopPaths[carry.tool] + "#workshop"} replace state={{ workshopReturn:true }}/>;
    }
    if (searchParams.get("workshop") === "history") {
      return <Navigate to={workshopPath(searchParams.get("tool")) + "#workshop"} replace />;
    }
    // A guest may return to a price review, never to an automatic payment.
    if (state?.workshopCurrency === "RUB" || state?.workshopCurrency === "USD") {
      return <Navigate to="/plans#workshop" replace state={{ workshopCurrency: state.workshopCurrency }} />;
    }
    // Only the in-memory comparison can opt in. Never accept a redirect URL.
    const { checked, draft } = comparison;
    if (state?.returnToComparison === true && checked && checked === draft &&
        !checked.sample && normalizeBehanceProjectUrl(checked.own.url)) {
      return <Navigate to="/behance-competitor-analysis" replace state={{ focusMonitor: true }} />;
    }
    return <Navigate to="/" replace />;
  }

  return (
    <AuthForm
      initialMode={searchParams.get("mode") === "register" ? "register" : "login"}
      onNavigatePrivacy={() => carry ? window.open("/privacy", "_blank", "noopener,noreferrer") : navigate("/privacy")}
      onNavigateTerms={() => carry ? window.open("/terms", "_blank", "noopener,noreferrer") : navigate("/terms")}
    />
  );
};

const RootRoute: React.FC = () => {
  const { isAuthenticated, logout, user } = useAuth();
  const { i18n } = useTranslation();
  const { hash } = useLocation();
  const navigate = useNavigate();

  if (isAuthenticated && user && hash==="#compare") {
    return <main className="min-h-screen bg-slate-50 dark:bg-zinc-950">
      <SearchPlanner key={user} owner={user} en={i18n.language.startsWith("en")} plans={()=>navigate("/plans")} start={()=>navigate("/")} />
    </main>;
  }
  if (isAuthenticated) {
    return (
      <Dashboard
        onNavigatePricing={() => navigate("/plans")}
        onNavigateFuel={() => navigate("/plans#fuel")}
        onNavigateLegal={(view) => navigate(`/${view}`)}
        onNavigateAdmin={() => navigate("/admin")}
        onNavigateAuth={() => navigate("/auth")}
        logout={logout}
      />
    );
  }

  return (
    <LandingPage
      onNavigateAuth={(mode) => navigate(mode === "register" ? "/auth?mode=register" : "/auth")}
      onTryDemo={() => navigate("/demo")}
      onNavigatePlans={() => navigate("/plans")}
    />
  );
};

export const MainApp: React.FC = () => {
  const { epoch, suspended } = useContext(CaseOwner);
  const location = useLocation();
  useEffect(() => listenForPageUse(recordVisit, googleView), []);
  useEffect(() => {
    const record = () => { void recordVisit(location.pathname); };
    record();
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { restoredPage(); record(); }
    };
    document.addEventListener('visibilitychange', record);
    window.addEventListener('pageshow', restore);
    return () => {
      document.removeEventListener('visibilitychange', record);
      window.removeEventListener('pageshow', restore);
    };
  }, [location.pathname, location.search]);

  const legacyGuide = getLegacyGuideRedirect(location.pathname, location.search, location.hash);
  if (legacyGuide) return <Navigate to={legacyGuide} replace />;

  return (
    <div hidden={suspended} className="min-h-screen bg-behance-grayBg dark:bg-behance-darkBg">
      <PageMetadata />
      {location.pathname.replace(/\/$/, "") !== TAG_GENERATOR_PATH && <AnalyticsConsent />}
      <WorkspaceRoutes key={epoch} />
    </div>
  );
};

// The hook, page-local editors and pending image decoders share a lifetime.
const WorkspaceRoutes: React.FC = () => {
  const workspace = useCaseWorkspace();
  const navigate = useNavigate();
  return (
      <CaseWorkspace.Provider value={workspace}>
      <Routes>
        {/* Главный роут: Лендинг для гостей, Dashboard для авторизованных */}
        <Route path="/" element={<RootRoute />} />

        {/* Публичный роут авторизации */}
        <Route path="/auth" element={<AuthRoute />} />

        {/* Интерактивное демо (доступно без обязательной авторизации) */}
        <Route
          path="/demo"
          element={
            <Dashboard
              onNavigatePricing={() => navigate("/plans")}
              onNavigateFuel={() => navigate("/plans#fuel")}
              onNavigateLegal={(view) => navigate(`/${view}`)}
              onNavigateAuth={() => navigate("/auth?mode=register")}
              logout={() => navigate("/auth")}
              initialDemo={true}
            />
          }
        />

        {/* SEO Блог и база знаний */}
        <Route path="/guides" element={<GuidesListPage />} />
        <Route path="/guides/:slug" element={<GuideDetailPage />} />

        {/* Каталог примеров тегов по направлениям */}
        <Route path="/tags" element={<TagsCatalogPage />} />
        <Route path="/tags/:slug" element={<NicheTagDetailPage />} />
        <Route path="/behance-competitor-analysis" element={<CompetitorAnalysisPage />} />
        <Route path="/behance-project-audit" element={<ProjectAuditPage />} />
        <Route path="/behance-cover-checker" element={<CoverCheckerPage />} />
        <Route path="/behance-description-generator" element={<DescriptionGeneratorPage />} />
        <Route path="/behance-title-generator" element={<TitleGeneratorPage />} />
        <Route path="/behance-tag-generator" element={<TagGeneratorPage />} />

        {/* Публичные страницы (доступны всем) */}
        <Route
          path="/plans"
          element={
            <Plans
              onBack={() => navigate("/")}
            />
          }
        />
        <Route path="/help" element={<HelpPage onBack={() => navigate("/")} />} />
        <Route path="/privacy" element={<PrivacyPage onBack={() => navigate("/")} />} />
        <Route path="/terms" element={<OfferPage onBack={() => navigate("/")} />} />
        <Route path="/refund" element={<RefundPage onBack={() => navigate("/")} />} />

        {/* Закрытый роут только для администратора */}
        <Route element={<ProtectedRoute adminOnly />}>
          <Route
            path="/admin"
            element={<AdminDashboard onBackToApp={() => navigate("/")} />}
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </CaseWorkspace.Provider>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <MainApp />
          <ToastContainer />
          <ConfirmModal />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
