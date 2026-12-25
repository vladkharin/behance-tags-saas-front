import { DirectionLinks } from "../components/TagDirections";
import { findCaseTools } from "../data/caseTools";
import { normalizeLanguage } from "../utils/language";
import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContextInstance";
import { GUIDES_ARTICLES, getLocalizedArticle } from "../data/guidesData";

export const GuidesListPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const language = normalizeLanguage(i18n.resolvedLanguage || i18n.language) ?? "ru";
  const isDark = theme === "dark";

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const toggleLanguage = () => {
    const nextLang = language === "ru" ? "en" : "ru";
    i18n.changeLanguage(nextLang);
  };

  const categories = [
    { id: "all", label: t("guides.categories.all") },
    { id: "tags", label: t("guides.categories.tags") },
    { id: "promotion", label: t("guides.categories.promotion") },
    { id: "algorithms", label: t("guides.categories.algorithms") },
    { id: "mistakes", label: t("guides.categories.mistakes") },
    { id: "sales", label: t("guides.categories.sales") },
  ];

  const localizedArticles = useMemo(() => {
    return GUIDES_ARTICLES.map((a) => getLocalizedArticle(a, language));
  }, [language]);

  const visibleTools = findCaseTools(searchQuery, language === "en");
  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return localizedArticles.filter((article) => {
      const matchesCategory =
        selectedCategory === "all" || article.category === selectedCategory;
      const matchesSearch =
        !query ||
        article.title.toLowerCase().includes(query) ||
        article.subtitle.toLowerCase().includes(query) ||
        article.keywords.some((k) =>
          k.toLowerCase().includes(query)
        );
      return matchesCategory && matchesSearch;
    });
  }, [localizedArticles, selectedCategory, searchQuery]);

  return (
    <div className={`min-h-screen transition-all ${isDark ? "bg-[#0a0a0c] text-white" : "bg-[#f8f9fc] text-zinc-900"}`}>
      {/* 1. STICKY HEADER */}
      <header className={`sticky top-0 z-40 backdrop-blur-md border-b transition-all ${
        isDark ? "bg-[#0a0a0c]/85 border-white/10" : "bg-white/85 border-zinc-200"
      }`}>
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            to="/"
            aria-label={t("guides.breadcrumbsHome")}
            className="flex shrink-0 items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-xl bg-behance-blue text-white flex items-center justify-center font-black text-sm shadow-md shadow-blue-500/30 group-hover:scale-105 transition-transform">
              B
            </div>
            <div className="hidden min-[380px]:block">
              <span className="text-sm font-black tracking-tight bg-gradient-to-r from-behance-blue to-indigo-500 bg-clip-text text-transparent uppercase">
                BeRanked
              </span>
              <span className="text-[9px] opacity-40 font-mono block">KNOWLEDGE BASE</span>
            </div>
          </Link>

          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              to="/"
              className="text-xs font-bold opacity-70 hover:opacity-100 transition-opacity hidden sm:block cursor-pointer"
            >
              {t("guides.breadcrumbsHome")}
            </Link>
            <Link
              to="/plans"
              className="text-xs font-bold opacity-70 hover:opacity-100 transition-opacity hidden sm:block cursor-pointer"
            >
              {t("landing.nav.pricing")}
            </Link>

            {/* LANGUAGE TOGGLE */}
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
              className="px-2 sm:px-4 py-2 rounded-xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-blue-500/20 cursor-pointer"
            >
              {t("landing.nav.startFree")}
            </button>
          </div>
        </div>
      </header>

      {/* 2. HERO HEADER */}
      <section className="py-12 md:py-16 px-4 text-center max-w-4xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-behance-blue text-xs font-black uppercase tracking-wider">
          <span>📚</span>
          <span>{t("guides.badge")}</span>
        </div>

        <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
          {t("guides.title")}
        </h1>

        <p className="text-sm md:text-base opacity-70 max-w-2xl mx-auto leading-relaxed">
          {t("guides.subtitle")}
        </p>

        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold text-blue-700 dark:text-blue-300"
          aria-label={language === "en" ? "Browse by task" : "Выбрать по задаче"}>
          {[
            ["/tags", "Найти теги по направлению", "Browse tags by field"],
            ["/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty", "Оформить кейс", "Present a case study"],
            ["/guides/statistika-behance-i-pozicii-po-tegam#real-rank-diary", "Разобраться в замерах", "Read a real rank report"],
          ].map(([to, ru, en]) => (
            <Link key={to} to={to} className="inline-flex min-h-11 items-center underline underline-offset-4">
              {language === "en" ? en : ru}
            </Link>
          ))}
        </nav>

        {/* SEARCH BAR */}
        <div className="max-w-xl mx-auto pt-4">
          <div className="relative">
            <input
              type="search"
              aria-label={t("guides.searchPlaceholder")}
              placeholder={t("guides.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full px-5 py-3.5 pl-11 rounded-2xl text-xs sm:text-sm font-medium outline-none border transition-all shadow-sm ${
                isDark
                  ? "bg-white/5 border-white/10 text-white placeholder-zinc-500 focus:border-behance-blue"
                  : "bg-white border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:border-behance-blue"
              }`}
            />
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm opacity-40">
              🔍
            </span>
          </div>
        </div>

        {/* CATEGORY TABS */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              type="button"
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-behance-blue text-white shadow-md shadow-blue-500/20"
                  : isDark
                    ? "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3. ARTICLES GRID */}
      <main className="max-w-6xl mx-auto px-4 pb-20">
        {filteredArticles.length === 0 ? (visibleTools.length === 0 &&
          <div className="text-center py-16 opacity-60 text-sm">
            {t("guides.emptySearch")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <Link
                key={article.slug}
                to={`/guides/${article.slug}`}
                className={`p-6 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between group hover:-translate-y-1 shadow-sm ${
                  isDark
                    ? "bg-[#121216] border-white/10 hover:border-behance-blue/50 hover:shadow-blue-500/5"
                    : "bg-white border-zinc-200 hover:border-behance-blue/50 hover:shadow-xl"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-behance-blue text-[10px] font-black uppercase tracking-wider">
                      {article.categoryLabel}
                    </span>
                    <span className="opacity-50 text-[11px] font-mono">
                      ⏱ {article.readTime}
                    </span>
                  </div>

                  <h2 className="text-base sm:text-lg font-black leading-snug group-hover:text-behance-blue transition-colors">
                    {article.title}
                  </h2>

                  <p className="text-xs opacity-70 leading-relaxed line-clamp-3">
                    {article.excerpt}
                  </p>
                </div>

                <div className="pt-6 mt-4 border-t border-zinc-200 dark:border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{article.author.avatar}</span>
                    <span className="text-xs font-bold opacity-80">{article.author.name}</span>
                  </div>

                  <span className="text-xs font-bold text-behance-blue group-hover:translate-x-1 transition-transform">
                    {t("guides.readBtn")}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {visibleTools.length > 0 && (
          <nav aria-labelledby="guide-tools-title" className="mt-10">
            <h2 id="guide-tools-title" className="mb-4 text-xl font-black tracking-tight sm:text-2xl">
              {language === "en" ? "Free Behance tools" : "Бесплатные инструменты для Behance"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTools.map(tool => (
                <Link key={tool.id} to={tool.to}
                  className={`group flex items-start justify-between gap-3 rounded-2xl border p-4 transition-colors hover:border-behance-blue focus-visible:outline-2 focus-visible:outline-offset-4 ${isDark ? "bg-white/5 border-white/10" : "bg-white border-zinc-200"}`}>
                  <span>
                    <span className="block text-base font-bold group-hover:underline">
                      {language === "en" ? tool.actionEn : tool.actionRu}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed opacity-75">
                      {language === "en" ? tool.detailEn : tool.detailRu}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-xl">→</span>
                </Link>
              ))}
            </div>
          </nav>
        )}

        {!searchQuery.trim() && (selectedCategory === "all" || selectedCategory === "tags") && (
          <div className="mt-10 border-t border-current/15 pt-6">
            <DirectionLinks en={language === "en"} />
          </div>
        )}

        {/* BOTTOM CTA CARD */}
        <div className={`mt-16 p-8 md:p-12 rounded-3xl border text-center space-y-4 max-w-4xl mx-auto shadow-2xl ${
          isDark
            ? "bg-gradient-to-b from-blue-900/20 to-black/40 border-blue-500/30"
            : "bg-gradient-to-b from-blue-50 to-white border-blue-200"
        }`}>
          <span className="text-3xl">🚀</span>
          <h3 className="text-xl md:text-2xl font-black">
            {t("guides.bottomCtaTitle")}
          </h3>
          <p className="text-xs sm:text-sm opacity-70 max-w-xl mx-auto">
            {t("guides.bottomCtaDesc")}
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigate("/auth")}
              type="button"
              className="px-6 py-3.5 rounded-2xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-blue-500/25 cursor-pointer"
            >
              {t("guides.bottomCtaBtn")}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
