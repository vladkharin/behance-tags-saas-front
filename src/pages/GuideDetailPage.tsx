import { CaseWorkspace } from "../context/caseWorkspace";
import { useAuditTransfer } from "../context/useAuditTransfer";
import { copyText } from "../utils/clipboard";
import React, { useEffect, useMemo } from "react";
import { Link, Navigate, useParams, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContextInstance";
import { useToast } from "../context/ToastContext";
import { GUIDES_ARTICLES, getLocalizedArticle } from "../data/guidesData";
import { GUIDE_PROJECT_CTAS, recordCtaClick, recordTagHelperAction, TAG_HELPER_PATH } from "../services/acquisition";
import { ProjectTagHelper } from "../components/guides/ProjectTagHelper";
import { GuideProjectLinkForm } from "../components/guides/GuideProjectLinkForm";
import { normalizeLanguage } from "../utils/language";
import { getPageMetadata } from "../seo/metadata";
import { RELATED_GUIDES } from "../seo/relatedGuides";

export const GuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const toAudit = useAuditTransfer();
  const { guideTags, keepGuideTags } = React.useContext(CaseWorkspace);
  const [manualLink, setManualLink] = React.useState("");
  const { hash, pathname, search } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const language = normalizeLanguage(i18n.resolvedLanguage || i18n.language) ?? "ru";
  const { showToast } = useToast();
  const isDark = theme === "dark";

  const trackGuideCta = (target: "/auth?mode=register" | "/demo") => {
    void recordCtaClick(pathname, target === "/demo" ? "guide_demo" : "guide_register").catch(() => undefined);
  };

  const handleGuideCta = (target: "/auth?mode=register" | "/demo") => {
    trackGuideCta(target);
    navigate(target);
  };

  const handleArticleLink = (event: React.MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element)) return;
    const link = event.target.closest("a");
    const target = link?.getAttribute("href");
    if (!link || link.hasAttribute("download") || (target !== "/auth?mode=register" && target !== "/demo")) return;
    trackGuideCta(target);
    // Keep new-tab gestures native. Normal clicks stay in the app so reporting
    // can finish without delaying navigation or a complete document unload.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (link.target && link.target !== "_self")) return;
    event.preventDefault();
    navigate(target);
  };

  const toggleLanguage = () => {
    const nextLang = language === "ru" ? "en" : "ru";
    i18n.changeLanguage(nextLang);
  };

  const rawArticle = useMemo(() => {
    return GUIDES_ARTICLES.find((a) => a.slug === slug);
  }, [slug]);

  const article = useMemo(() => {
    if (!rawArticle) return null;
    return getLocalizedArticle(rawArticle, language);
  }, [rawArticle, language]);

  // Related articles
  const relatedArticles = useMemo(() => {
    if (!article) return [];
    return (RELATED_GUIDES[article.slug] ?? [])
      .flatMap((slug) => {
        const related = GUIDES_ARTICLES.find((item) => item.slug === slug);
        return related ? [getLocalizedArticle(related, language)] : [];
      });
  }, [article, language]);

  useEffect(() => {
    const section = hash ? document.getElementById(hash.slice(1)) : null;
    if (section) section.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }, [slug, hash, pathname]);

  if (article && pathname.endsWith("/") && pathname.slice(0, -1) in GUIDE_PROJECT_CTAS) {
    return <Navigate to={`${pathname.slice(0, -1)}${search}${hash}`} replace />;
  }

  if (!article) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-6 text-center ${
        isDark ? "bg-[#0a0a0c] text-white" : "bg-[#f8f9fc] text-zinc-900"
      }`}>
        <h1 className="text-3xl font-black mb-2">{t("guides.notFoundTitle")}</h1>
        <p className="text-sm opacity-60 mb-6">{t("guides.notFoundDesc")}</p>
        <button
          onClick={() => navigate("/guides")}
          className="px-5 py-2.5 rounded-xl bg-behance-blue text-white text-xs font-bold uppercase cursor-pointer"
        >
          {t("guides.allGuides")}
        </button>
      </div>
    );
  }

  // Schema.org Article JSON-LD
  const schemaArticleJson = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": article.title,
    "description": article.excerpt,
    "inLanguage": language,
    "image": getPageMetadata(pathname, language).image,
    "datePublished": article.publishedAt,
    "dateModified": article.updatedAt,
    "author": {
      "@type": "Person",
      "name": article.author.name,
      "jobTitle": article.author.role,
      "url": "https://www.behance.net/1b2571e5",
    },
    "publisher": {
      "@type": "Organization",
      "name": "BeRanked",
      "logo": {
        "@type": "ImageObject",
        "url": "https://beranked.domcraft.digital/favicon.svg",
      },
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://beranked.domcraft.digital/guides/${article.slug}`,
    },
    "keywords": article.keywords.join(", "),
  };

  const anchor = article.tableOfContents?.some(item => "#" + item.id === hash) ? hash : "";
  const shareUrl = getPageMetadata("/guides/" + article.slug, language).canonical + anchor;
  const handleCopyLink = async () => {
    const copied = await copyText(shareUrl);
    setManualLink(copied ? "" : shareUrl);
    if (!copied) {
      showToast(t("common.copyFailed"), "warning");
      return;
    }
    showToast(t("guides.copiedToast"), "success");
  };

  return (
    <div className={`min-h-screen transition-all ${isDark ? "bg-[#0a0a0c] text-white" : "bg-[#f8f9fc] text-zinc-900"}`}>
      {/* SCHEMA.ORG INJECTION */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaArticleJson) }}
      />

      {/* 1. STICKY NAV */}
      <header className={`sticky top-0 z-40 backdrop-blur-md border-b transition-all ${
        isDark ? "bg-[#0a0a0c]/85 border-white/10" : "bg-white/85 border-zinc-200"
      }`}>
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            to="/guides"
            className="flex items-center gap-2 cursor-pointer group text-xs font-bold opacity-75 hover:opacity-100"
          >
            <span>{t("guides.allGuides")}</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={handleCopyLink}
              type="button"
              className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-bold transition-colors cursor-pointer"
            >
              {t("guides.shareBtn")}
            </button>

            {/* LANGUAGE SWITCHER */}
            <button
              onClick={toggleLanguage}
              type="button"
              className="px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-black uppercase transition-all cursor-pointer"
              title="Switch Language"
            >
              {language === "ru" ? "RU" : "EN"}
            </button>

            {/* THEME TOGGLE */}
            <button
              onClick={toggleTheme}
              type="button"
              className="p-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs transition-colors cursor-pointer"
            >
              {isDark ? "☀️" : "🌙"}
            </button>

            <button
              onClick={() => navigate("/auth")}
              type="button"
              className="px-4 py-2 rounded-xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer"
            >
              {t("landing.nav.login")}
            </button>
          </div>
        </div>
        {manualLink === shareUrl &&
          <label className="block mx-auto max-w-4xl px-4 pb-3 text-sm">
            {language === "en" ? "Select and copy the link" : "Выделите и скопируйте ссылку"}
            <input className="w-full border rounded p-2" readOnly value={manualLink} onFocus={e => e.currentTarget.select()} />
          </label>}
      </header>

      {/* 2. ARTICLE HERO & BREADCRUMBS */}
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-6 space-y-4">
        {/* BREADCRUMBS */}
        <nav className="flex items-center gap-2 text-[11px] opacity-50 font-bold uppercase tracking-wider">
          <Link to="/" className="hover:underline">{t("guides.breadcrumbsHome")}</Link>
          <span>/</span>
          <Link to="/guides" className="hover:underline">{t("guides.breadcrumbsGuides")}</Link>
          <span>/</span>
          <span className="text-behance-blue truncate max-w-[200px]">{article.categoryLabel}</span>
        </nav>

        <span className="inline-block px-3 py-1 rounded-lg bg-blue-500/10 text-behance-blue text-xs font-black uppercase tracking-wider">
          {article.categoryLabel}
        </span>

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
          {article.title}
        </h1>

        <p className="text-sm sm:text-base opacity-70 leading-relaxed font-medium">
          {article.subtitle}
        </p>

        {pathname === TAG_HELPER_PATH && (
          <nav
            aria-label={language === "en" ? "Tag guide shortcuts" : "Быстрые действия с тегами"}
            className="grid gap-2 text-sm font-bold sm:grid-cols-3"
          >
            <a href="#add-project-tags" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-behance-blue px-4 py-2 text-center text-white hover:bg-behance-darkBlue">
              {language === "en" ? "See steps with screenshots" : "Посмотреть шаги со скриншотами"}
            </a>
            <Link
              to="/behance-tag-generator"
              onClick={() => void recordCtaClick(pathname, "guide_tags_generator").catch(() => undefined)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-center text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-400/30 dark:bg-blue-500/10 dark:text-blue-200 dark:hover:bg-blue-500/20"
            >
              {language === "en" ? "Find tags for free" : "Подобрать теги бесплатно"}
              <span aria-hidden="true">→</span>
            </Link>
            <a href="#guide-project-title" className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-center text-behance-blue underline underline-offset-4 dark:text-blue-300">
              {language === "en" ? "Check rankings for my project" : "Проверить позиции своего проекта"}
            </a>
          </nav>
        )}

        {/* META BAR */}
        <div className="pt-4 pb-6 border-b border-zinc-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{article.author.avatar}</span>
            <div>
              <a className="font-bold underline underline-offset-4" href="https://www.behance.net/1b2571e5" target="_blank" rel="noopener noreferrer">{article.author.name}</a>
              <div className="opacity-50 text-[11px]">{article.author.role}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 opacity-60 font-mono text-[11px]">
            <span>📅 <time dateTime={article.publishedAt}>{article.publishedAt}</time></span>
            {article.updatedAt !== article.publishedAt && (
              <span>{language === "en" ? "Updated" : "Обновлено"}: <time dateTime={article.updatedAt}>{article.updatedAt}</time></span>
            )}
            <span>⏱ {article.readTime}</span>
          </div>
        </div>
      </div>

      {/* 3. TABLE OF CONTENTS */}
      {article.tableOfContents && article.tableOfContents.length > 0 && (
        <div className="max-w-3xl mx-auto px-4 mb-8">
          <div className={`p-5 rounded-2xl border ${
            isDark ? "bg-white/5 border-white/10" : "bg-zinc-50 border-zinc-200"
          }`}>
            <span className="text-[11px] font-black uppercase tracking-wider opacity-50 block mb-3">
              {t("guides.tocTitle")}
            </span>
            <ul className="space-y-2 text-xs font-bold">
              {article.tableOfContents.map((toc, index) => (
                <li key={toc.id}>
                  <a
                    href={`#${toc.id}`}
                    className="text-behance-blue hover:underline flex items-center gap-2"
                  >
                    <span className="opacity-40 font-mono text-[10px]">{String(index + 1).padStart(2, "0")}.</span>
                    <span>{toc.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 4. MAIN ARTICLE CONTENT */}
      <article className="max-w-3xl mx-auto px-4 pb-12 prose dark:prose-invert prose-headings:font-black prose-headings:tracking-tight prose-a:text-behance-blue prose-img:rounded-2xl text-sm sm:text-base leading-relaxed space-y-6">
        {pathname === TAG_HELPER_PATH && (
          <div onClick={handleArticleLink}>
            <ProjectTagHelper
              initialDraft={guideTags}
              onEdit={() => { if (guideTags) keepGuideTags(null); }}
              onAudit={(draft, example) => {
                keepGuideTags(draft);
                toAudit({ tags: draft.selected.join("\n"), example });
              }}
              language={language}
              onAction={(action) => { void recordTagHelperAction(pathname, action); }}
            />
          </div>
        )}
        {pathname in GUIDE_PROJECT_CTAS && <GuideProjectLinkForm key={pathname} />}
        <div
          dangerouslySetInnerHTML={{ __html: article.contentHtml }}
          className="guide-content"
          onClick={handleArticleLink}
        />

        {/* IN-ARTICLE CTA INTERACTIVE BOX */}
        <div className={`my-10 p-6 sm:p-8 rounded-3xl border text-center space-y-4 shadow-xl ${
          isDark
            ? "bg-gradient-to-r from-blue-900/30 via-[#141418] to-blue-950/20 border-blue-500/30 text-white"
            : "bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 text-zinc-900"
        }`}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-behance-blue/15 text-behance-blue text-xs font-bold uppercase">
            <span>⚡</span>
            <span>{t("guides.checkCaseBadge")}</span>
          </div>

          <h3 className="text-lg sm:text-xl font-black">
            {t("guides.checkCaseTitle")}
          </h3>

          <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto leading-relaxed">
            {t("guides.checkCaseDesc")}
          </p>

          <Link to="/plans" className="inline-block text-xs text-behance-blue underline underline-offset-4 dark:text-blue-300">
            {t("plans.names.free")}: {t("plans.features.slot1")}, {t("plans.features.limit90")}
          </Link>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => handleGuideCta("/auth?mode=register")}
              type="button"
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-blue-500/25 cursor-pointer"
            >
              {t("guides.checkCaseBtn")}
            </button>
            <button
              onClick={() => handleGuideCta("/demo")}
              type="button"
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-zinc-200 dark:bg-white/10 hover:bg-zinc-300 dark:hover:bg-white/20 text-xs font-bold transition-all cursor-pointer"
            >
              {t("guides.tryDemoBtn")}
            </button>
          </div>

          <details className="text-left text-xs leading-relaxed opacity-75">
            <summary className="cursor-pointer font-bold">{t("common.rankMethod.title")}</summary>
            <p className="mt-3">{t("common.rankMethod.scope")}</p>
            <ul className="mt-2 space-y-1 list-disc pl-4">
              {["position", "outside", "unmeasured", "failed"].map((key) => (
                <li key={key}>{t(`common.rankMethod.${key}`)}</li>
              ))}
            </ul>
            <p className="mt-2">{t("dashboard.demo.sampleNotice")}</p>
          </details>
        </div>

        {/* TAGS KEYWORDS FOOTER */}
        <div className="pt-6 border-t border-zinc-200 dark:border-white/10 space-y-2">
          <span className="text-[11px] font-black uppercase opacity-40 block">{t("guides.keywordsTitle")}</span>
          <div className="flex flex-wrap gap-1.5">
            {article.keywords.map((kw) => (
              <span
                key={kw}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-white/5 text-[11px] font-medium opacity-70"
              >
                #{kw}
              </span>
            ))}
          </div>
        </div>
      </article>

      {/* 5. RELATED ARTICLES */}
      {relatedArticles.length > 0 && (
        <section className={`py-12 border-t transition-all ${
          isDark ? "bg-[#0d0d10] border-white/10" : "bg-white border-zinc-200"
        }`}>
          <div className="max-w-4xl mx-auto px-4 space-y-6">
            <h3 className="text-xl font-black">{t("guides.readAlso")}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedArticles.map((item) => (
                <Link
                  key={item.slug}
                  to={`/guides/${item.slug}`}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group hover:-translate-y-1 ${
                    isDark
                      ? "bg-[#141418] border-white/5 hover:border-behance-blue/40"
                      : "bg-zinc-50 border-zinc-200 hover:border-behance-blue/40 hover:shadow-lg"
                  }`}
                >
                  <div className="space-y-2">
                    <span className="text-[10px] font-black uppercase text-behance-blue">
                      {item.categoryLabel}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold leading-snug group-hover:text-behance-blue transition-colors">
                      {item.title}
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold text-behance-blue mt-4 block">
                    {t("guides.readBtn")}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
