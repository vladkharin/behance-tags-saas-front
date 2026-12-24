import {SearchPlanner} from "../components/SearchPlanner";
import React, { useState } from "react";
import "../styles/landing-polish.css";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContextInstance";
import { GUIDES_ARTICLES } from "../data/guidesData";
import { recordCtaClick, TAG_HELPER_PATH } from "../services/acquisition";
import { clearPendingProject, normalizeBehanceProjectUrl, savePendingProject } from "../services/pendingProject";
import { useToast } from "../context/ToastContext";

interface LandingPageProps {
  onNavigateAuth: (mode?: "login" | "register") => void;
  onTryDemo: () => void;
  onNavigatePlans: () => void;
  onNavigateLegal: (view: "privacy" | "terms" | "refund" | "help") => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateAuth,
  onTryDemo,
  onNavigatePlans,
  onNavigateLegal,
}) => {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const isDark = theme === "dark";

  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = React.useRef<HTMLButtonElement>(null);
  const tools = React.useRef<HTMLElement>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [projectUrl, setProjectUrl] = useState("");
  const [projectUrlError, setProjectUrlError] = useState(false);
  const featuredGuides = [...GUIDES_ARTICLES]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);

  const handleRegisterClick = () => {
    void recordCtaClick(pathname, "landing_register").catch(() => undefined);
    onNavigateAuth("register");
  };

  const handleDemoClick = () => {
    void recordCtaClick(pathname, "landing_demo").catch(() => undefined);
    onTryDemo();
  };

  const handleRegisterWithoutProject = () => {
    clearPendingProject();
    handleRegisterClick();
  };

  const handleProjectContinue = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const canonical = normalizeBehanceProjectUrl(projectUrl);
    if (!canonical) {
      setProjectUrlError(true);
      return;
    }
    const result = savePendingProject(canonical);
    if (!result.saved) {
      setProjectUrlError(true);
      return;
    }
    setProjectUrl(canonical);
    setProjectUrlError(false);
    if (!result.persisted) {
      showToast(t("pendingProject.notPersisted"), "info", undefined, 8000);
    }
    void recordCtaClick(pathname, "landing_project_submit").catch(() => undefined);
    onNavigateAuth("register");
  };

  const toggleLanguage = () => {
    const nextLang = i18n.language === "ru" ? "en" : "ru";
    i18n.changeLanguage(nextLang);
  };

  const toolsLink = (
    <a href="#behance-tools" className="text-behance-blue hover:underline underline-offset-4" onClick={event => {
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        tools.current?.focus();
      }
    }}>{t("landing.nav.tools")}</a>
  );

  const faqItems = [
    { q: t("landing.faq.q1"), a: t("landing.faq.a1") },
    { q: t("landing.faq.q2"), a: t("landing.faq.a2") },
    { q: t("landing.faq.q3"), a: t("landing.faq.a3") },
    { q: t("landing.faq.q4"), a: t("landing.faq.a4") },
    { q: t("landing.faq.q5"), a: t("landing.faq.a5") },
    { q: t("landing.faq.q6"), a: t("landing.faq.a6") },
  ];

  // Schema.org JSON-LD Structured Data
  const schemaJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "BeRanked",
        "applicationCategory": "DesignApplication",
        "operatingSystem": "Web",
        "url": "https://beranked.domcraft.digital/",
        "description": t("landing.hero.subtitle"),
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "RUB",
        },
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqItems.map((item) => ({
          "@type": "Question",
          "name": item.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="br-landing min-h-screen bg-behance-grayBg dark:bg-behance-darkBg text-zinc-900 dark:text-white transition-colors duration-200 selection:bg-behance-blue selection:text-white">
      {/* 0. SEO SCHEMA.ORG JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
      />

      {/* 1. STICKY HEADER */}
      <header className="br-header sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-[#0f0f13]/80 border-b border-zinc-200/80 dark:border-white/10 transition-all"
        onKeyDown={event => {
          if (menuOpen && event.key === "Escape") {
            setMenuOpen(false);
            menuToggle.current?.focus();
          }
        }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* LOGO */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-behance-blue text-white flex items-center justify-center font-black text-lg shadow-sm shadow-blue-500/30">
              B
            </div>
            <span className="text-lg font-black tracking-tight bg-gradient-to-r from-behance-blue to-indigo-500 bg-clip-text text-transparent">
              BeRanked
            </span>
          </div>

          {/* NAV LINKS (DESKTOP) */}
          <nav className="br-desktop-nav hidden xl:flex items-center text-xs font-bold opacity-75 hover:opacity-100 transition-opacity">
            <a href="#features" className="hover:text-behance-blue transition-colors">
              {t("landing.nav.features")}
            </a>
            <a href="#safety" className="hover:text-behance-blue transition-colors flex items-center gap-1">
              <span>🛡️</span>
              <span>{t("landing.nav.safety")}</span>
            </a>
            <a href="#how-it-works" className="hover:text-behance-blue transition-colors">
              {t("landing.nav.howItWorks")}
            </a>
            <a href="#pricing" className="hover:text-behance-blue transition-colors">
              {t("landing.nav.pricing")}
            </a>
            {toolsLink}
            <Link to="/tags" className="hover:text-behance-blue text-behance-blue transition-colors">
              🏷️ {t("landing.nav.tagsCatalog")}
            </Link>
            <Link to="/guides" className="hover:text-behance-blue text-behance-blue transition-colors">
              {t("landing.nav.guides") || "📚 Guides"}
            </Link>
            <a href="#faq" className="hover:text-behance-blue transition-colors">
              {t("landing.nav.faq")}
            </a>
          </nav>

          {/* ACTION BUTTONS & CONTROLS */}
          <div className="br-header-actions flex items-center gap-2 sm:gap-3">
            {/* LANG SWITCHER */}
            <button
              onClick={toggleLanguage}
              type="button"
              className="px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-bold uppercase transition-all cursor-pointer"
              title="Switch Language"
            >
              {i18n.language === "ru" ? "RU" : "EN"}
            </button>

            {/* THEME TOGGLE */}
            <button
              onClick={toggleTheme}
              type="button"
              className="p-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-bold transition-all cursor-pointer"
              title="Toggle Theme"
            >
              {isDark ? "☀️" : "🌙"}
            </button>

            {/* LOGIN BUTTON */}
            <button
              onClick={() => onNavigateAuth("login")}
              type="button"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-xs font-bold hover:text-behance-blue transition-colors cursor-pointer"
            >
              {t("landing.nav.login")}
            </button>

            {/* START FREE CTA */}
            <button
              onClick={handleRegisterClick}
              type="button"
              className="br-header-start px-4 py-2 rounded-xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm shadow-blue-500/25 hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              {t("landing.nav.startFree")}
            </button>
            <button ref={menuToggle} type="button" className="br-menu-toggle" aria-expanded={menuOpen} aria-controls="br-mobile-nav" aria-label={i18n.language === 'ru' ? 'Меню' : 'Menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '✕' : '☰'}</button>
          </div>
        </div>
        {menuOpen && <nav id="br-mobile-nav" className="br-mobile-nav max-h-[calc(100dvh-82px)] overflow-y-auto" aria-label={i18n.language === 'ru' ? 'Навигация' : 'Navigation'} onClick={() => setMenuOpen(false)}>
          <a href="#features">{t("landing.nav.features")}</a>
          <a href="#how-it-works">{t("landing.nav.howItWorks")}</a>
          {toolsLink}
          <Link to="/tags">{t("landing.nav.tagsCatalog")}</Link>
          <Link to="/guides">{t("landing.nav.guides")}</Link>
          <a href="#faq">{t("landing.nav.faq")}</a>
          <a href="#pricing">{t("landing.nav.pricing")}</a>
          <button type="button" onClick={() => onNavigateAuth("login")}>{t("landing.nav.login")}</button>
        </nav>}
      </header>

      {/* 2. HERO SECTION */}
      <section className="br-hero relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          {/* SAFETY BADGE */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-behance-blue text-xs font-black uppercase tracking-wider animate-in fade-in">
            <span>{t("landing.hero.safetyBadge")}</span>
          </div>

          {/* MAIN H1 TITLE */}
          <h1 className="text-balance text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight leading-[1.1] max-w-4xl mx-auto">
            {t("landing.hero.title")}
          </h1>

          {/* SUBTITLE */}
          <p className="text-sm sm:text-base md:text-lg opacity-75 max-w-2xl mx-auto leading-relaxed">
            {t("landing.hero.subtitle")}
          </p>

          {/* PROJECT LINK HANDOFF: no import or scan before authentication. */}
          <div className="w-full max-w-xl mx-auto pt-4 text-left">
            <form onSubmit={handleProjectContinue} noValidate className="space-y-3">
              <label htmlFor="landing-project-url" className="block text-sm font-bold">
                {t("landing.projectLink.label")}
              </label>
              <input
                id="landing-project-url"
                type="url"
                inputMode="url"
                autoComplete="url"
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={2048}
                value={projectUrl}
                onChange={(event) => {
                  setProjectUrl(event.target.value);
                  setProjectUrlError(false);
                }}
                placeholder={t("landing.projectLink.placeholder")}
                aria-invalid={projectUrlError}
                aria-describedby={`landing-project-hint${projectUrlError ? " landing-project-error" : ""}`}
                className={`block w-full min-w-0 rounded-2xl border px-4 py-3 text-base bg-white dark:bg-[#141418] text-zinc-900 dark:text-white ${
                  projectUrlError ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"
                }`}
              />
              <p id="landing-project-hint" className="text-xs leading-relaxed opacity-70">
                {t("landing.projectLink.hint")}
              </p>
              {projectUrlError && (
                <p id="landing-project-error" role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {t("landing.projectLink.invalid")}
                </p>
              )}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-behance-blue hover:bg-behance-darkBlue text-white text-sm font-black uppercase tracking-wider transition-all shadow-lg shadow-blue-500/30 hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  {t("landing.hero.startFreeBtn")}
                </button>
                <button
                  onClick={handleDemoClick}
                  type="button"
                  className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-zinc-200/80 dark:bg-white/10 hover:bg-zinc-300 dark:hover:bg-white/20 text-xs sm:text-sm font-bold transition-all hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center justify-center gap-2 border border-zinc-300 dark:border-white/10"
                >
                  {t("landing.hero.viewDemoBtn")}
                </button>
              </div>
            </form>
            <p className="mt-3 text-xs leading-relaxed opacity-70">
              {t("landing.projectLink.optional")}{" "}
              <button type="button" onClick={handleRegisterWithoutProject} className="underline underline-offset-4 text-behance-blue dark:text-blue-300 cursor-pointer">
                {t("landing.projectLink.withoutLink")}
              </button>
            </p>
          </div>

          <div className="pt-2">
            <a href="#compare" className="flex items-center justify-center min-h-11 font-bold text-blue-700 dark:text-blue-300 underline underline-offset-4">
              {i18n.language.startsWith("en") ? "Try BeRanked with a list from Excel" : "Попробовать BeRanked со списком из Excel"} →
            </a>
            <Link to={TAG_HELPER_PATH} className="inline-flex min-h-11 items-center text-sm font-bold text-blue-700 underline underline-offset-4 dark:text-blue-300">
              {t("landing.hero.chooseTagsGuide")} →
            </Link>
          </div>

          <nav ref={tools} id="behance-tools" tabIndex={-1} aria-labelledby="br-tools-heading"
            className="mx-auto w-full min-w-0 max-w-2xl scroll-mt-24 rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-behance-blue">
            <h2 id="br-tools-heading" className="mb-3 text-base font-bold">{t("landing.hero.toolsHeading")}</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { to: "/behance-title-generator", symbol: "Tt", label: t("landing.hero.titleGeneratorLink"), hint: t("landing.hero.titleGeneratorHint") },
                { to: "/behance-description-generator", symbol: "¶", label: t("landing.hero.descriptionGeneratorLink"), hint: t("landing.hero.descriptionGeneratorHint") },
                { to: "/behance-cover-checker", symbol: "▣", label: t("landing.hero.coverCheckerLink"), hint: t("landing.hero.coverCheckerHint") },
                { to: "/behance-tag-generator", symbol: "#", label: t("landing.hero.tagGeneratorLink"), hint: t("landing.hero.tagGeneratorHint") },
                { to: "/behance-project-audit", symbol: "✓", label: t("landing.hero.projectAuditLink"), hint: t("landing.hero.projectAuditHint") },
                { to: "/behance-competitor-analysis", symbol: "⇄", label: t("landing.hero.competitorAnalysisLink"), hint: t("landing.hero.competitorAnalysisHint") },
              ].map(({ to, symbol, label, hint }) => (
                <Link
                  key={to}
                  to={to}
                  className="group flex min-w-0 items-start gap-2 rounded-2xl border border-blue-200 bg-blue-50 p-3 text-blue-800 transition-colors sm:odd:last:col-span-2 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-behance-blue dark:border-blue-400/25 dark:bg-blue-500/10 dark:text-blue-200 dark:hover:bg-blue-500/20"
                >
                  <span aria-hidden="true" className="w-5 shrink-0 text-center text-base font-black leading-5">{symbol}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{label}</span>
                    <span className="mt-1 block text-xs text-zinc-600 dark:text-zinc-300">{hint}</span>
                  </span>
                  <span aria-hidden="true" className="text-lg leading-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
                </Link>
              ))}
            </div>
          </nav>

          <section aria-labelledby="br-workshop-heading"
            className="mx-auto max-w-2xl rounded-2xl border border-zinc-200 p-4 text-left dark:border-zinc-700 sm:p-5">
            <h2 id="br-workshop-heading" className="text-base font-bold">{t("landing.hero.workshopHeading")}</h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{t("landing.hero.workshopBenefit")}</p>
            <a href="/behance-description-generator#workshop" target="_blank" rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 dark:text-blue-300">
              <span>{t("landing.hero.workshopSample")}</span>
              <span aria-hidden="true">↗</span>
              <span className="sr-only">{t("landing.hero.newTab")}</span>
            </a>
          </section>

          {/* INTERACTIVE MOCK PREVIEW CARD */}
          <div className="br-preview pt-8 max-w-4xl mx-auto">
            <div
              className={`p-5 sm:p-7 rounded-3xl border shadow-2xl transition-all ${
                isDark
                  ? "bg-[#141418] border-white/10 shadow-blue-500/5"
                  : "bg-white border-zinc-200 shadow-zinc-300/50"
              }`}
            >
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/10 pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-behance-blue/10 text-behance-blue flex items-center justify-center font-bold text-lg">
                    📊
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-black uppercase tracking-wider">
                      {i18n.language === 'ru' ? 'Пример проверки позиций' : 'Example rank check'}
                    </div>
                    <div className="text-[11px] opacity-60">
                      Smart Watch UI/UX · DEMO
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-green-500/15 text-green-500 text-xs font-black font-mono">
                    {t("landing.hero.badgeTop10")}
                  </span>
                </div>
              </div>

              {/* MOCK TAG CHIPS GRID */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left mb-4">
                <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center justify-between">
                  <span className="text-xs font-bold text-green-500">#ui ux</span>
                  <span className="text-xs font-black font-mono bg-green-500 text-white px-2 py-0.5 rounded-md">
                    #2
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center justify-between">
                  <span className="text-xs font-bold text-green-500">#mobile app</span>
                  <span className="text-xs font-black font-mono bg-green-500 text-white px-2 py-0.5 rounded-md">
                    #4
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-500">#dashboard</span>
                  <span className="text-xs font-black font-mono bg-amber-500 text-white px-2 py-0.5 rounded-md">
                    #14
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-500">#figma</span>
                  <span className="text-xs font-black font-mono bg-blue-500 text-white px-2 py-0.5 rounded-md">
                    #7
                  </span>
                </div>
              </div>

              <div className="text-center pt-2">
                <button
                  onClick={handleDemoClick}
                  type="button"
                  className="text-xs font-bold text-behance-blue hover:underline cursor-pointer"
                >
                  {t("landing.hero.viewDemoBtn")} →
                </button>
              </div>
              <aside aria-labelledby="br-observation" className="mt-5 border-t border-zinc-200 pt-5 text-left text-sm leading-relaxed dark:border-white/10">
                <h2 id="br-observation" className="text-lg">{t("landing.hero.fieldHeading")}</h2>
                <p className="mt-2">{t("landing.hero.fieldObservation")}</p>
                <p className="mt-2">{t("landing.hero.fieldLesson")}</p>
                <Link to="/guides/statistika-behance-i-pozicii-po-tegam#real-rank-diary"
                  className="mt-2 inline-flex min-h-11 items-center font-bold text-blue-700 underline underline-offset-4 dark:text-blue-300">
                  {t("landing.hero.fieldLink")} →
                </Link>
              </aside>
            </div>
          </div>
        </div>
      </section>

      <SearchPlanner en={i18n.language.startsWith("en")} plans={onNavigatePlans} start={handleRegisterClick} />

      {/* 3. SAFETY GUARANTEE SECTION (100% БЕЗОПАСНОСТЬ) */}
      <section id="safety" className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10 bg-blue-50/50 dark:bg-blue-950/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-green-500/15 text-green-600 dark:text-green-400 text-[10px] font-black uppercase tracking-wider border border-green-500/30">
              {t("landing.safety.tag")}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
              {t("landing.safety.title")}
            </h2>
            <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
              {t("landing.safety.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div
              className={`p-6 sm:p-8 rounded-3xl border transition-all ${
                isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200 shadow-sm"
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center text-2xl mb-5">
                🚫
              </div>
              <h3 className="text-base font-black uppercase mb-2">
                {t("landing.safety.card1Title")}
              </h3>
              <p className="text-xs opacity-75 leading-relaxed">
                {t("landing.safety.card1Desc")}
              </p>
            </div>

            <div
              className={`p-6 sm:p-8 rounded-3xl border transition-all ${
                isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200 shadow-sm"
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-behance-blue flex items-center justify-center text-2xl mb-5">
                🌐
              </div>
              <h3 className="text-base font-black uppercase mb-2">
                {t("landing.safety.card2Title")}
              </h3>
              <p className="text-xs opacity-75 leading-relaxed">
                {t("landing.safety.card2Desc")}
              </p>
            </div>

            <div
              className={`p-6 sm:p-8 rounded-3xl border transition-all ${
                isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200 shadow-sm"
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-green-500/10 text-green-500 flex items-center justify-center text-2xl mb-5">
                🛡️
              </div>
              <h3 className="text-base font-black uppercase mb-2">
                {t("landing.safety.card3Title")}
              </h3>
              <p className="text-xs opacity-75 leading-relaxed">
                {t("landing.safety.card3Desc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURES GRID */}
      <section id="features" className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-behance-blue/15 text-behance-blue text-[10px] font-black uppercase tracking-wider border border-behance-blue/30">
              {t("landing.features.tag")}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
              {t("landing.features.title")}
            </h2>
            <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
              {t("landing.features.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className={`p-6 rounded-3xl border ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <h3 className="text-sm font-black uppercase mb-2">{t("landing.features.f1Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.features.f1Desc")}</p>
            </div>

            <div className={`p-6 rounded-3xl border ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <h3 className="text-sm font-black uppercase mb-2">{t("landing.features.f2Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.features.f2Desc")}</p>
            </div>

            <div className={`p-6 rounded-3xl border ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <h3 className="text-sm font-black uppercase mb-2">{t("landing.features.f3Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.features.f3Desc")}</p>
            </div>

            <div className={`p-6 rounded-3xl border ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <h3 className="text-sm font-black uppercase mb-2">{t("landing.features.f4Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.features.f4Desc")}</p>
            </div>

            <div className={`p-6 rounded-3xl border ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <h3 className="text-sm font-black uppercase mb-2">{t("landing.features.f5Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.features.f5Desc")}</p>
            </div>

            <div className={`p-6 rounded-3xl border ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <h3 className="text-sm font-black uppercase mb-2">{t("landing.features.f6Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.features.f6Desc")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS */}
      <section id="how-it-works" className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-white/[0.02]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-purple-500/15 text-purple-500 text-[10px] font-black uppercase tracking-wider border border-purple-500/30">
              {t("landing.howItWorks.tag")}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
              {t("landing.howItWorks.title")}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-8 rounded-3xl border relative ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <div className="text-4xl font-black text-behance-blue/20 mb-4 font-mono">
                {t("landing.howItWorks.step1Num")}
              </div>
              <h3 className="text-base font-black uppercase mb-2">{t("landing.howItWorks.step1Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.howItWorks.step1Desc")}</p>
            </div>

            <div className={`p-8 rounded-3xl border relative ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <div className="text-4xl font-black text-behance-blue/20 mb-4 font-mono">
                {t("landing.howItWorks.step2Num")}
              </div>
              <h3 className="text-base font-black uppercase mb-2">{t("landing.howItWorks.step2Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.howItWorks.step2Desc")}</p>
            </div>

            <div className={`p-8 rounded-3xl border relative ${isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200"}`}>
              <div className="text-4xl font-black text-behance-blue/20 mb-4 font-mono">
                {t("landing.howItWorks.step3Num")}
              </div>
              <h3 className="text-base font-black uppercase mb-2">{t("landing.howItWorks.step3Title")}</h3>
              <p className="text-xs opacity-75 leading-relaxed">{t("landing.howItWorks.step3Desc")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. PRICING PREVIEW */}
      <section id="pricing" className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="space-y-3">
            <span className="px-3 py-1 rounded-full bg-green-500/15 text-green-500 text-[10px] font-black uppercase tracking-wider border border-green-500/30">
              {t("landing.pricingPreview.tag")}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
              {t("landing.pricingPreview.title")}
            </h2>
            <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
              {t("landing.pricingPreview.subtitle")}
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={onNavigatePlans}
              type="button"
              className="px-8 py-4 rounded-2xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs sm:text-sm font-black uppercase tracking-wider transition-all shadow-md shadow-blue-500/25 hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              {t("landing.pricingPreview.viewAllPlansBtn")}
            </button>
          </div>
        </div>
      </section>

      {/* 6.5. SEO GUIDES SECTION (KNOWLEDGE BASE PREVIEW) */}
      <section className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-blue-500/15 text-behance-blue text-[10px] font-black uppercase tracking-wider border border-blue-500/30">
                {t("landing.guides.badge")}
              </span>
              <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
                {t("landing.guides.title")}
              </h2>
              <p className="text-xs sm:text-sm opacity-70">
                {t("landing.guides.subtitle")}
              </p>
            </div>

            <Link
              to="/guides"
              className="text-xs font-black uppercase tracking-wider text-behance-blue hover:underline shrink-0 flex items-center gap-1"
            >
              <span>{t("landing.guides.allArticles", { count: GUIDES_ARTICLES.length })}</span>
              <span>➔</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredGuides.map((article) => {
              const lang = i18n.language === "en" ? "en" : "ru";
              const title = lang === "en" && article.titleEn ? article.titleEn : article.title;
              const excerpt = lang === "en" && article.excerptEn ? article.excerptEn : article.excerpt;
              const categoryLabel = lang === "en" && article.categoryLabelEn ? article.categoryLabelEn : article.categoryLabel;

              return (
                <Link
                  key={article.slug}
                  to={`/guides/${article.slug}`}
                  className={`p-6 rounded-3xl border transition-all flex flex-col justify-between group hover:-translate-y-1 shadow-sm ${
                    isDark
                      ? "bg-[#141418] border-white/10 hover:border-behance-blue/40"
                      : "bg-white border-zinc-200 hover:border-behance-blue/40 hover:shadow-xl"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-behance-blue text-[10px] font-black uppercase tracking-wider">
                        {categoryLabel}
                      </span>
                      <span className="opacity-40 text-[10px] font-mono">
                        ⏱ {lang === "en" ? article.readTimeEn : article.readTime}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-black leading-snug group-hover:text-behance-blue transition-colors">
                      {title}
                    </h3>

                    <p className="text-xs opacity-70 leading-relaxed line-clamp-3">
                      {excerpt}
                    </p>
                  </div>

                  <span className="text-xs font-bold text-behance-blue mt-6 block group-hover:translate-x-1 transition-transform">
                    {t("landing.guides.readGuide")}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FAQ SECTION (SCHEMA.ORG RICH SNIPPET) */}
      <section id="faq" className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-white/[0.02]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-500 text-[10px] font-black uppercase tracking-wider border border-indigo-500/30">
              {t("landing.faq.tag")}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
              {t("landing.faq.title")}
            </h2>
          </div>

          <div className="space-y-3">
            {faqItems.map((item, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200 shadow-xs"
                  }`}
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    type="button"
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-base text-behance-blue transition-transform duration-200">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs opacity-75 leading-relaxed border-t border-zinc-100 dark:border-white/5 animate-in fade-in">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA */}
      <section className="py-16 md:py-24 border-t border-zinc-200 dark:border-white/10 text-center">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
            {t("landing.cta.title")}
          </h2>
          <p className="text-xs sm:text-sm opacity-70 max-w-lg mx-auto leading-relaxed">
            {t("landing.cta.subtitle")}
          </p>
          <div className="pt-2">
            <button
              onClick={handleRegisterClick}
              type="button"
              className="px-9 py-4 rounded-2xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs sm:text-sm font-black uppercase tracking-wider transition-all shadow-xl shadow-blue-500/30 hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              {t("landing.cta.btn")}
            </button>
          </div>
        </div>
      </section>

      {/* 9. FOOTER */}
      <footer className="py-10 border-t border-zinc-200 dark:border-white/10 text-xs opacity-70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-bold">
            <span>© 2026 BeRanked. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 font-medium">
            <a
              href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {t("footer.behanceCase")}
            </a>
            <button
              onClick={() => onNavigateLegal("help")}
              type="button"
              className="hover:underline cursor-pointer"
            >
              {t("footer.help")}
            </button>
            <button
              onClick={onNavigatePlans}
              type="button"
              className="hover:underline cursor-pointer"
            >
              {t("landing.nav.pricing")}
            </button>
            <button
              onClick={() => onNavigateLegal("terms")}
              type="button"
              className="hover:underline cursor-pointer"
            >
              {t("footer.terms")}
            </button>
            <button
              onClick={() => onNavigateLegal("privacy")}
              type="button"
              className="hover:underline cursor-pointer"
            >
              {t("footer.privacy")}
            </button>
            <button
              onClick={() => onNavigateLegal("refund")}
              type="button"
              className="hover:underline cursor-pointer"
            >
              {t("footer.refund")}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
