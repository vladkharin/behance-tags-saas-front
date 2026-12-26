import { describe, expect, it } from "vitest";
import { getLocalizedArticle, GUIDES_ARTICLES } from "../data/guidesData";
import { NICHE_TAGS_DATA } from "../data/nicheTagsData";
import { buildCaseTitles } from "../utils/caseTitle";
import { center, cropCover, thumbnailSize } from "../utils/coverAnalysis";
import { readEntry, sampleSheet } from "../utils/competitorAnalysis";
import { getPageMetadata, getSitemapEntries, renderMetadata, renderSitemap, SITE_URL } from "../seo/metadata";

describe("Search metadata", () => {
  it("gives each public page its own canonical, title and description", () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const entry of getSitemapEntries()) {
      const page = getPageMetadata(entry.path);
      expect(page.canonical).toBe(`${SITE_URL}${entry.path}`);
      expect(page.robots).toBe("index, follow");
      expect(titles.has(page.title)).toBe(false);
      expect(descriptions.has(page.description)).toBe(false);
      titles.add(page.title); descriptions.add(page.description);
    }
  });

  it("normalizes trailing slashes and excludes filters and fragments from canonicals", () => {
    expect(getPageMetadata("/tags/ui-ux-design/?utm_source=test#tags").canonical).toBe(`${SITE_URL}/tags/ui-ux-design`);
    expect(getPageMetadata("/?utm_source=test").canonical).toBe(`${SITE_URL}/`);
  });

  it("dates the Workshop and audit entry points independently of the tag directory", () => {
    const sitemap = new DOMParser().parseFromString(renderSitemap(), "application/xml");
    const dates = new Map(Array.from(sitemap.querySelectorAll("url"), url => [
      url.querySelector("loc")?.textContent,
      url.querySelector("lastmod")?.textContent,
    ]));
    expect(dates.get(SITE_URL + "/")).toBe("2026-12-25");
    expect(dates.get(SITE_URL + "/behance-tag-generator")).toBe("2026-12-26");
    expect(dates.get(SITE_URL + "/tags")).toBe("2026-12-15");
  });

  it("indexes the localized generator at one public address", () => {
    const path = "/behance-tag-generator";
    const ru = getPageMetadata(`${path}/?utm_source=test#results`);
    const en = getPageMetadata(path, "en-US");
    expect(ru.title).toContain("Подбор тегов для Behance");
    expect(ru.title).toContain("по описанию проекта");
    expect(ru.description).toMatch(/вручную.*без регистрации/);
    expect(en.title).toContain("Behance Tag Generator");
    expect(en.description).toMatch(/project description.*manually.*without signing up/);
    expect(ru.description).not.toBe(en.description);
    for (const page of [ru, en]) {
      expect(page).toMatchObject({ canonical: SITE_URL + path, robots: "index, follow", type: "website" });
      expect(renderMetadata(page)).toContain(`<meta property="og:url" content="${SITE_URL}${path}"`);
    }
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([{ path, lastmod: "2026-12-26" }]);
    expect(getPageMetadata(path + "?niche=packaging-label&utm_source=article")).toEqual(ru);
    expect(getPageMetadata(path + "?mode=manual")).toEqual(ru);
    expect(getPageMetadata(`${path}/other`).robots).toBe("noindex, follow");
  });

  it("gives the description tool a clean standalone URL and explains both editable formats", () => {
    const path = "/behance-description-generator";
    const ru = getPageMetadata(path);
    const en = getPageMetadata(path, "en-US");
    expect(ru.title).toContain("Описание проекта на Behance");
    expect(en.title).toContain("Behance project description generator");
    expect(ru.description).toMatch(/короткое описание.*развёрнутый текст кейса.*Отредактируйте/);
    expect(en.description).toMatch(/short Behance project description.*full case study.*Edit/);
    for (const page of [ru, en]) {
      expect(page).toMatchObject({ canonical: SITE_URL + path, robots: "index, follow", type: "website" });
      expect(renderMetadata(page)).toContain(`<meta property="og:url" content="${SITE_URL}${path}"`);
    }
    expect(getPageMetadata(path + "/?utm_source=test#cd-examples")).toEqual(ru);
    expect(getPageMetadata(path + "/unknown").robots).toBe("noindex, follow");
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([{ path, lastmod: "2026-12-25" }]);
  });

  it("gives the cover checker its own indexable URL and localized size previews", () => {
    const path = "/behance-cover-checker";
    const ru = getPageMetadata(path);
    const en = getPageMetadata(path, "en-US");
    expect(ru.title).toContain("Проверка обложки Behance");
    expect(en.title).toContain("Behance cover checker");
    for (const page of [ru, en]) {
      expect(page).toMatchObject({ canonical: SITE_URL + path, robots: "index, follow", type: "website" });
      expect(page.description).toMatch(/808 × 632.*202 × 158/);
      expect(renderMetadata(page)).toContain(`<meta property="og:url" content="${SITE_URL}${path}"`);
    }
    expect(getPageMetadata(path + "/?utm_source=test#cc-examples")).toEqual(ru);
    expect(getPageMetadata(path + "/unknown").robots).toBe("noindex, follow");
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([{ path, lastmod: "2026-12-25" }]);
  });

  it("keeps the case guide examples in sync with the cover checker", () => {
    const guide = GUIDES_ARTICLES.find(article => article.slug === "kak-oformit-kejs-chtoby-ego-zametili-klienty")!;
    const wide = cropCover({ width: 1600, height: 900 }, center);
    const square = cropCover({ width: 1080, height: 1080 }, center);
    for (const language of ["ru", "en"]) {
      const { contentHtml } = getLocalizedArticle(guide, language);
      expect(contentHtml).toContain(`${Math.round(wide.width / 1600 * 100)}%`);
      expect(contentHtml).toContain(`${Math.round(square.height / 1080 * 100)}%`);
      expect(contentHtml).toContain(`${thumbnailSize.width} × ${thumbnailSize.height} px`);
    }
  });

  it("gives the pre-publication audit its own clean URL and describes only the submitted fields", () => {
    const path = "/behance-project-audit";
    const ru = getPageMetadata(path);
    const en = getPageMetadata(path, "en-US");
    expect(ru.title).toContain("Аудит кейса Behance перед публикацией");
    expect(en.title).toContain("Behance project audit before publishing");
    expect(ru.description).toMatch(/название.*направление.*размер обложки.*повторы в тегах/);
    expect(en.description).toMatch(/title.*creative field.*cover size.*duplicate tags/);
    for (const page of [ru, en]) {
      expect(page).toMatchObject({ canonical: SITE_URL + path, robots: "index, follow", type: "website" });
      expect(renderMetadata(page)).toContain(`<meta property="og:url" content="${SITE_URL}${path}"`);
    }
    expect(getPageMetadata(path + "/?utm_source=test#tg-editor")).toEqual(ru);
    expect(getPageMetadata(path + "/unknown").robots).toBe("noindex, follow");
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([{ path, lastmod: "2026-12-25" }]);
  });

  it("indexes manual comparisons separately from the research guide", () => {
    const path = "/behance-competitor-analysis";
    const ru = getPageMetadata(path);
    const en = getPageMetadata(path, "en-US");
    expect(ru.title).toContain("Анализ конкурентов на Behance");
    expect(en.title).toContain("Behance competitor analysis");
    expect(ru.description).toMatch(/вручную.*1–3.*ссылками и датами.*одну правку/);
    expect(en.description).toMatch(/Manually.*1–3.*links and dates.*one change/);
    for (const page of [ru, en]) {
      expect(page).toMatchObject({ canonical: SITE_URL + path, robots: "index, follow", type: "website" });
      expect(renderMetadata(page)).toContain(`<meta property="og:url" content="${SITE_URL}${path}"`);
    }
    expect(getPageMetadata(path + "/?utm_source=test#tg-editor")).toEqual(ru);
    expect(getPageMetadata(path + "/unknown").robots).toBe("noindex, follow");
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([{ path, lastmod: "2026-12-25" }]);
    for (const slug of ["analiz-konkurentov-na-behance-cherez-tegi", "kak-pravilno-podbirat-tegi-na-behance"]) {
      const guide = GUIDES_ARTICLES.find(article => article.slug === slug)!;
      expect(getPageMetadata("/guides/" + slug).canonical).toBe(SITE_URL + "/guides/" + slug);
      for (const language of ["ru", "en"]) {
        expect(getLocalizedArticle(guide, language).contentHtml).toContain(`href="${path}"`);
      }
    }
  });

  it.each(["ru", "en"])("keeps the worked tag example consistent with the comparison tool in %s", language => {
    const guide = GUIDES_ARTICLES.find(article => article.slug === "kak-pravilno-podbirat-tegi-na-behance")!;
    const { contentHtml } = getLocalizedArticle(guide, language);
    const { others } = sampleSheet(language === "en");
    const tag = "coffee packaging";
    const matches = others.map(readEntry).filter(work => work.tags.includes(tag));
    expect(matches).toHaveLength(2);
    expect(others).toHaveLength(3);
    expect(contentHtml).toContain(`<code>${tag}</code>`);
    expect(contentHtml).toContain(language === "en" ? "2 of 3" : "2 из 3");
  });

  it("indexes the title generator separately", () => {
    const path = "/behance-title-generator";
    const ru = getPageMetadata(path);
    const en = getPageMetadata(path, "en-US");
    expect(ru.title).toBe("Генератор названий для Behance — BeRanked");
    expect(en.title).toBe("Behance project title generator — BeRanked");
    expect(ru.description).toMatch(/тип работы.*пояснениями.*подбору тегов/);
    expect(en.description).toMatch(/type of work.*explanations.*tags/);
    for (const page of [ru, en]) {
      expect(page).toMatchObject({ canonical: SITE_URL + path, robots: "index, follow", type: "website" });
      expect(renderMetadata(page)).toContain(`<meta property="og:url" content="${SITE_URL}${path}"`);
    }
    expect(getPageMetadata(path + "/?utm_source=test#result")).toEqual(ru);
    expect(getPageMetadata(path + "/unknown").robots).toBe("noindex, follow");
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([{ path, lastmod: "2026-12-25" }]);
  });

  it.each(["/behance-title-generator", "/behance-description-generator", "/behance-cover-checker", "/behance-project-audit"])("links to %s in both languages of the publishing guides", path => {
    for (const slug of ["kak-oformit-kejs-chtoby-ego-zametili-klienty", "kak-vyvesti-kejs-v-top-poiska-behance"]) {
      const guide = GUIDES_ARTICLES.find(article => article.slug === slug)!;
      for (const lang of ["ru", "en"]) {
        expect(getLocalizedArticle(guide, lang).contentHtml).toContain(`href="${path}"`);
      }
    }
  });

  it("keeps the bilingual café example consistent with the title tool", () => {
    const guide = GUIDES_ARTICLES.find(article => article.slug === "kak-oformit-kejs-chtoby-ego-zametili-klienty")!;
    for (const brief of [
      { brand: "Alba", work: "Дизайн сайта", subject: "Кофейня", detail: "заказ навынос", language: "ru" },
      { brand: "Alba", work: "Website Design", subject: "Coffee Shop", detail: "Takeaway Orders", language: "en" },
    ] as const) {
      const { contentHtml } = getLocalizedArticle(guide, brief.language);
      const variants = buildCaseTitles(brief).filter(({ angle }) => angle === "brand" || angle === "work");
      expect(variants).toHaveLength(2);
      for (const { text } of variants) expect(contentHtml).toContain(text);
    }
  });

  it("distinguishes generated titles from manual edits in the cover section", () => {
    const guide = GUIDES_ARTICLES.find(article => article.slug === "kak-oformit-kejs-chtoby-ego-zametili-klienty")!;
    for (const [brief, edit] of [
      [{ brand: "Такт", work: "Дизайн сайта", subject: "Запись на уроки музыки", detail: "", language: "ru" }, "Запись на уроки музыки — сайт школы „Такт“"],
      [{ brand: "Kiln", work: "Website Design", subject: "Pottery Class Booking", detail: "", language: "en" }, "Book a Pottery Class — Kiln Studio Website"],
    ] as const) {
      const { contentHtml } = getLocalizedArticle(guide, brief.language);
      const cover = contentHtml.split('id="cover"')[1].split('id="export"')[0];
      const titles = buildCaseTitles(brief);
      const generated = titles.find(title => title.angle === "brand")!;
      expect(cover).toContain(generated.text);
      expect(cover).toContain(brief.language === "ru" ? "вручную" : "manual edit");
      expect(cover).toContain(edit);
      expect(titles.map(title => title.text)).not.toContain(edit);
      expect(cover).toContain('href="/behance-title-generator"');
    }
  });

  it("uses actual guide and niche content in both languages", () => {
    const guide = GUIDES_ARTICLES[0]; const niche = NICHE_TAGS_DATA[0];
    expect(getPageMetadata(`/guides/${guide.slug}`).description).toBe(guide.excerpt);
    expect(getPageMetadata(`/guides/${guide.slug}`, "en-US").title).toContain(guide.titleEn);
    expect(getPageMetadata(`/tags/${niche.slug}`, "en").description).toBe(niche.metaDescEn);
  });

  it("keeps authentication, demo, admin and missing pages out of the index", () => {
    for (const path of ["/auth", "/demo", "/admin", "/admin/users", "/tags/missing", "/guides/missing"]) {
      expect(getPageMetadata(path).robots).toBe("noindex, follow");
    }
  });

  it("builds the sitemap from current content rather than obsolete guide slugs", () => {
    const entries = getSitemapEntries(); const paths = entries.map(entry => entry.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.filter(path => path.startsWith("/guides/"))).toEqual(GUIDES_ARTICLES.map(article => `/guides/${article.slug}`));
    expect(paths.filter(path => path.startsWith("/tags/"))).toEqual(NICHE_TAGS_DATA.map(niche => `/tags/${niche.slug}`));
    expect(renderSitemap()).not.toContain("how-behance-search-algorithm-works-2026");
    for (const entry of entries) expect(renderSitemap()).toContain(`<loc>${SITE_URL}${entry.path}</loc>`);
  });

  it("escapes page data before inserting it into static HTML", () => {
    const html = renderMetadata({ ...getPageMetadata("/"), title: '<script>"bad"</script>', description: '" /><img src=x onerror="bad"> & more' });
    expect(html).not.toContain("<script>"); expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;&quot;bad&quot;&lt;/script&gt;");
    expect(html).toContain("&amp; more");
  });
});

describe("Static link previews", () => {
  const routes = ["/", ...getSitemapEntries().map(e => e.path).filter(path => path.startsWith("/behance-"))];

  it("uses separate cards for the six editors and each supported language", () => {
    const images = new Set<string>();
    for (const route of routes) for (const language of ["ru", "en"]) {
      const page = getPageMetadata(route + "?utm_source=private-marker#workshop", language);
      expect(page.image).toMatch(new RegExp("^" + SITE_URL + "/images/share/v2/[a-z]+-" + language + "[.]png$"));
      expect(page.imageAlt).not.toContain("private-marker");
      expect(page.imageAlt).toMatch(language === "ru" ? /[а-яё]/i : /^[^а-яё]+$/i);
      expect(renderMetadata(page)).not.toContain("private-marker");
      images.add(page.image);
    }
    expect(images.size).toBe(14);
  });

  it("uses fixed artwork even for unknown paths and escapes alt text", () => {
    const home = getPageMetadata("/");
    for (const route of ["/admin", "/auth", "/demo", "/behance-cover-checker/private", "/guides/test"]) {
      expect(getPageMetadata(route).image).toBe(home.image);
    }
    const html = renderMetadata({ ...home, imageAlt: '"><script>test' });
    expect(html).not.toContain("<script>");
    expect(html.match(/&quot;&gt;&lt;script&gt;test/g)).toHaveLength(2);
  });
});
