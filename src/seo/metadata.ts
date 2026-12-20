import { shareCard } from "./shareCard";
import { GUIDES_ARTICLES, getLocalizedArticle } from "../data/guidesData";
import { NICHE_TAGS_DATA } from "../data/nicheTagsData";

export const SITE_URL = "https://beranked.domcraft.digital";

export interface PageMetadata {
  title: string;
  description: string;
  canonical: string;
  image: string;
  imageAlt: string;
  language: "ru" | "en";
  robots: "index, follow" | "noindex, follow";
  type: "website" | "article";
}

export interface SitemapEntry {
  path: string;
  lastmod?: string;
}

const STATIC_PAGES: Record<string, { ru: [string, string]; en: [string, string] }> = {
  "/": {
    ru: ["Проверка позиций проекта на Behance по тегам — BeRanked", "Проверьте, по каким тегам ваш проект попадает в первые 100 результатов поиска Behance. Сравните позиции по датам и подберите теги для нового кейса."],
    en: ["Check your Behance search rankings by tag — BeRanked", "See which tags bring your project into the first 100 Behance search results. Compare rankings over time and find tags for your next project."],
  },
  "/tags": {
    ru: ["Теги для Behance по нишам: UI/UX, брендинг, 3D — BeRanked", "Каталог тегов для проектов на Behance: интерфейсы, брендинг, 3D, веб-дизайн и упаковка. Копируйте готовые подборки и проверяйте позиции своих кейсов."],
    en: ["Behance Tags by Niche: UI/UX, Branding & 3D — BeRanked", "Explore Behance tags for UI/UX, branding, 3D, web and packaging design. Copy ready-to-use tag collections and track your project rankings."],
  },
  "/behance-tag-generator": {
    ru: ["Подбор тегов для Behance по описанию проекта — BeRanked", "Получите теги по описанию на русском или английском языке либо соберите список вручную. Скопируйте до 10 тегов для Behance бесплатно, без регистрации."],
    en: ["Free Behance Tag Generator — BeRanked", "Get tag suggestions from a project description in English or Russian, or choose tags manually. Copy up to 10 Behance tags for free without signing up."],
  },
  "/behance-title-generator": {
    ru: ["Генератор названий для Behance — BeRanked", "Укажите тип работы, название проекта и важную деталь. Сравните заголовки с пояснениями, отредактируйте свой вариант и перейдите к подбору тегов."],
    en: ["Behance project title generator — BeRanked", "Turn your project name, type of work and a key detail into Behance title ideas. Compare the explanations, edit your favorite and use it to pick tags."],
  },
  "/behance-description-generator": {
    ru: ["Описание проекта на Behance — генератор текста | BeRanked", "Вставьте заметки или укажите задачу, роль и результат. Получите короткое описание проекта для Behance и развёрнутый текст кейса. Отредактируйте оба варианта перед публикацией."],
    en: ["Behance project description generator — BeRanked", "Turn your notes, role and the outcome into a short Behance project description and a full case study. Edit both drafts before publishing."],
  },
  "/behance-cover-checker": {
    ru: ["Проверка обложки Behance — размер и кадрирование | BeRanked", "Разберите композицию и палитру обложки Behance. Настройте кадр 808 × 632, сравните миниатюры 202 × 158 и проверьте первое впечатление без регистрации."],
    en: ["Behance cover checker — size and crop preview | BeRanked", "Review composition and colour, adjust the 808 × 632 crop and compare 202 × 158 thumbnails. Run a two-second Behance cover test for free in your browser."],
  },
  "/behance-project-audit": {
    ru: ["Аудит кейса Behance перед публикацией — BeRanked", "Проверьте название, направление, размер обложки и повторы в тегах. Получите список правок для кейса Behance. Изображение остаётся в браузере."],
    en: ["Behance project audit before publishing — BeRanked", "Check your title, creative field, cover size and duplicate tags. Get a list of fixes for your Behance project. The image stays in your browser."],
  },
  "/behance-competitor-analysis": {
    ru: ["Анализ конкурентов на Behance — сравнение проектов | BeRanked", "Возьмите из коллекции или добавьте вручную 1–3 работы со ссылками и датами. Сравните названия, направления и теги, затем выберите одну правку для своего кейса."],
    en: ["Behance competitor analysis — compare projects | BeRanked", "Manually add or select 1–3 projects with links and dates from our collection. Compare titles, creative fields and tags, then choose one change for your Behance case study."],
  },
  "/guides": {
    ru: ["Гайды по продвижению проектов и тегам Behance — BeRanked", "Руководства для дизайнеров: подбор тегов, проверка позиций и работа над видимостью проектов в поиске Behance."],
    en: ["Behance Tags & Portfolio Promotion Guides — BeRanked", "Guides for designers on choosing Behance tags, checking rankings and improving project visibility in search."],
  },
  "/plans": {
    ru: ["Тарифы BeRanked — мониторинг Behance и Мастерская", "Сравните Free, Daily Fresh и Pro Stream для мониторинга позиций на Behance. Пополняйте проверки с Fuel или сохраняйте версии кейсов в Мастерской."],
    en: ["BeRanked Pricing — Behance Rank Tracking and Workshop", "Compare Free, Daily Fresh and Pro Stream for Behance rank tracking. Get more checks with Fuel or save and compare case versions in Workshop."],
  },
  "/help": {
    ru: ["Как пользоваться BeRanked — инструкция и помощь", "Как добавить проект Behance, проверить теги, читать отчёты и настроить автоматический мониторинг позиций в BeRanked."],
    en: ["How to Use BeRanked — Help & Getting Started", "Learn how to add a Behance project, check tags, read reports and configure automatic ranking monitoring in BeRanked."],
  },
  "/terms": {
    ru: ["Публичная оферта — BeRanked", "Условия использования BeRanked, оплаты и предоставления доступа к сервису мониторинга позиций проектов Behance."],
    en: ["Terms of Service — BeRanked", "Terms for using BeRanked, purchasing access and receiving Behance project ranking monitoring services."],
  },
  "/privacy": {
    ru: ["Политика конфиденциальности — BeRanked", "Информация об обработке и защите персональных данных пользователей сервиса BeRanked."],
    en: ["Privacy Policy — BeRanked", "Information about the processing and protection of personal data in BeRanked."],
  },
  "/refund": {
    ru: ["Условия возврата — BeRanked", "Порядок обращения и условия возврата оплаты за доступ к сервису BeRanked."],
    en: ["Refund Policy — BeRanked", "Refund terms and the process for requesting a refund for BeRanked service access."],
  },
};

export function normalizePath(path: string): string {
  return path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
}

export function getPageMetadata(path: string, language = "ru"): PageMetadata {
  const pathname = normalizePath(path);
  const lang = language.startsWith("en") ? "en" : "ru";
  const card = shareCard(pathname, lang);
  const base: PageMetadata = {
    image: SITE_URL + card.path,
    imageAlt: card.alt,
    title: lang === "en" ? "Page not found — BeRanked" : "Страница не найдена — BeRanked",
    description: lang === "en" ? "Behance project ranking analytics by BeRanked." : "Аналитика позиций проектов Behance в BeRanked.",
    canonical: `${SITE_URL}${pathname}`,
    language: lang,
    robots: "noindex, follow",
    type: "website",
  };
  const page = STATIC_PAGES[pathname];
  if (page) {
    const [title, description] = page[lang];
    return { ...base, title, description, robots: "index, follow" };
  }
  const guide = GUIDES_ARTICLES.find(article => pathname === `/guides/${article.slug}`);
  if (guide) {
    const article = getLocalizedArticle(guide, lang);
    return { ...base, title: `${article.title} — BeRanked`, description: article.excerpt, robots: "index, follow", type: "article" };
  }
  const niche = NICHE_TAGS_DATA.find(item => pathname === `/tags/${item.slug}`);
  if (niche) {
    return {
      ...base,
      title: `${lang === "en" ? niche.titleEn : niche.titleRu} — BeRanked`,
      description: lang === "en" ? niche.metaDescEn : niche.metaDescRu,
      robots: "index, follow",
      type: "article",
    };
  }
  const privateTitle = pathname === "/auth"
    ? (lang === "en" ? "Sign in — BeRanked" : "Вход и регистрация — BeRanked")
    : pathname === "/demo"
      ? (lang === "en" ? "Interactive Demo — BeRanked" : "Интерактивное демо — BeRanked")
      : pathname.startsWith("/admin")
        ? (lang === "en" ? "Administration — BeRanked" : "Управление — BeRanked")
        : base.title;
  return { ...base, title: privateTitle };
}

export function getSitemapEntries(): SitemapEntry[] {
  return [
    ...Object.keys(STATIC_PAGES).map(path => ({
      path,
      ...(path === "/plans" ? { lastmod: "2026-12-18" } : {}),
      ...(path === "/" ? { lastmod: "2026-12-20" } : {}),
      ...(["/behance-title-generator", "/behance-description-generator", "/behance-cover-checker", "/behance-project-audit", "/behance-competitor-analysis"].includes(path) ? { lastmod: path==="/behance-cover-checker" ? "2026-12-20" : "2026-12-18" } : {}),
      ...(path === "/tags" ? { lastmod: "2026-12-15" } : {}),
      ...(path === "/behance-tag-generator" ? { lastmod: "2026-12-20" } : {}),
      ...(path === "/guides" ? { lastmod: GUIDES_ARTICLES.reduce((latest, article) => article.updatedAt > latest ? article.updatedAt : latest, "2026-12-20") } : {}),
    })),
    ...NICHE_TAGS_DATA.map(niche => ({ path: `/tags/${niche.slug}`, ...(niche.updatedAt ? { lastmod: niche.updatedAt } : {}) })),
    ...GUIDES_ARTICLES.map(article => ({ path: `/guides/${article.slug}`, lastmod: article.updatedAt })),
  ];
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

export function renderMetadata(metadata: PageMetadata): string {
  const title = escapeHtml(metadata.title);
  const description = escapeHtml(metadata.description);
  const canonical = escapeHtml(metadata.canonical);
  const image = escapeHtml(metadata.image);
  const alt = escapeHtml(metadata.imageAlt);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="robots" content="${metadata.robots}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:type" content="${metadata.type}" />`,
    `<meta property="og:site_name" content="BeRanked" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:alt" content="${alt}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<meta name="twitter:image:alt" content="${alt}" />`,
  ].join("\n    ");
}

export function renderSitemap(): string {
  const urls = getSitemapEntries().map(entry => `  <url>\n    <loc>${SITE_URL}${entry.path}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""}\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/** Fixed aliases for published HTML only. This is build-time data, never a request path. */
export function renderPublicCanonicalNginx(entries: readonly SitemapEntry[] = getSitemapEntries()): string {
  const allowed = /^(?:\/|\/(?:tags|guides|behance-tag-generator|behance-title-generator|behance-description-generator|behance-cover-checker|behance-project-audit|behance-competitor-analysis|plans|help|terms|privacy|refund)|\/(?:tags|guides)\/[a-z0-9]+(?:-[a-z0-9]+)*)$/;
  const paths = entries.map(entry => entry.path);
  if (paths.some(path => typeof path !== "string" || path !== path.trim() || !allowed.test(path))) {
    throw new Error("Canonical Nginx routes must be fixed public paths");
  }
  if (new Set(paths).size !== paths.length || !paths.includes("/")) {
    throw new Error("Canonical Nginx routes require unique paths and the homepage");
  }
  const locations = paths.flatMap(path => {
    const file = path === "/" ? "/index.html" : `${path}.html`;
    const aliases = path === "/" ? ["/index.html"] : [`${path}.html`, `${path}/`, `${path}/index.html`];
    return aliases.map(alias => {
      const redirect = `return 301 "${SITE_URL}${path}$is_args$args";`;
      const rule = path === "/"
        ? [
          "    # The index module internally maps / to /index.html.",
          "    # Redirect only an explicit client request, preventing a home loop.",
          '    if ($request_uri ~ "^/index[.]html([?]|$)") {',
          `        ${redirect}`,
          "    }",
        ]
        : [`    ${redirect}`];
      return [
        `location = ${alias} {`,
        "    # A removed/unbuilt public page must retain its real 404.",
        `    if (!-f $document_root${file}) { return 404; }`,
        "    if ($request_method !~ ^(GET|HEAD)$) { return 405; }",
        ...rule,
        "}",
      ].join("\n");
    });
  });
  return [
    "# Fixed public URL allowlist from the reviewed canonical sitemap, 2026-12-16.",
    "# Include only inside the existing BeRanked HTTPS server block.",
    "# Do not include auth/admin/assets/.well-known/error pages or arbitrary paths.",
    "# Return-only conditions: no filesystem writes or generic rewrite/fallback.",
    "",
    locations.join("\n\n"),
    "",
  ].join("\n");
}
