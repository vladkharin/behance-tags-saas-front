import { describe, expect, it } from "vitest";
import { GUIDES_ARTICLES, getLocalizedArticle } from "../data/guidesData";
import { getPageMetadata, getSitemapEntries, SITE_URL } from "../seo/metadata";
import { MOCK_DEMO_DETAILS } from "../utils/mockDemoData";

const slug = "statistika-behance-i-pozicii-po-tegam";
const article = GUIDES_ARTICLES.find(guide => guide.slug === slug)!;
const source = "https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features";

describe("Statistics and rankings guide", () => {
  it("publishes one canonical bilingual guide with current dates and an incoming context link", () => {
    expect(GUIDES_ARTICLES.filter(guide => guide.slug === slug)).toHaveLength(1);
    expect(article.publishedAt).toBe("2026-12-08");
    expect(article.updatedAt).toBe("2026-12-08");
    const path = `/guides/${slug}`;
    expect(getSitemapEntries().filter(entry => entry.path === path)).toEqual([
      { path, lastmod: article.updatedAt },
    ]);
    for (const language of ["ru", "en"]) {
      const localized = getLocalizedArticle(article, language);
      const metadata = getPageMetadata(path, language);
      expect(metadata.title).toContain(localized.title);
      expect(metadata.description).toBe(localized.excerpt);
      expect(metadata.canonical).toBe(`${SITE_URL}${path}`);
      const algorithms = GUIDES_ARTICLES.find(guide => guide.slug === "algoritmy-poiska-i-rekomendatsij-behance")!;
      expect(getLocalizedArticle(algorithms, language).contentHtml).toContain(`href="${path}"`);
      expect(algorithms.updatedAt).toBe("2026-12-08");
    }
  });

  for (const language of ["ru", "en"]) {
    it(`keeps the annotated example aligned with the actual fixed demo (${language})`, () => {
      const localized = getLocalizedArticle(article, language);
      const document = new DOMParser().parseFromString(localized.contentHtml, "text/html");
      const section = document.getElementById("demo-example")!;
      const disclaimer = section.nextElementSibling!;
      expect(disclaimer.querySelector('a[href="/demo"]')).not.toBeNull();
      expect(disclaimer.querySelector("strong")?.textContent).toMatch(
        language === "ru" ? /демонстрационные данные, не измерения/ : /demonstration data, not measurements/,
      );
      expect(disclaimer.textContent).toContain(`${MOCK_DEMO_DETAILS.tagsMatrix.length}`);

      const example = disclaimer.nextElementSibling!;
      const rows = [...example.querySelectorAll("tbody tr")];
      for (const tag of ["ui ux", "animation", "typography"]) {
        const fixture = MOCK_DEMO_DETAILS.tagsMatrix.find(item => item.tag === tag)!;
        const row = rows.find(item => item.querySelector("code")?.textContent === tag)!;
        expect(row, tag).toBeDefined();
        const value = row.querySelector("td")!.textContent!;
        if (fixture.currentRank === null) {
          expect(value).toBe(language === "ru" ? "Нет измерения" : "No measurement");
        } else {
          expect(value).toContain(fixture.currentRank < 0 ? ">100" : `${fixture.currentRank}`);
          expect(value).toContain(`${fixture.previousRank}`);
        }
      }
      expect(rows).toHaveLength(3);
    });

    it(`provides a navigable task matrix, primary source and a single shared signup CTA (${language})`, () => {
      const localized = getLocalizedArticle(article, language);
      const document = new DOMParser().parseFromString(localized.contentHtml, "text/html");
      const matrix = document.getElementById("measurement-matrix")!.nextElementSibling!;
      expect(matrix.getAttribute("role")).toBe("region");
      expect(matrix.getAttribute("tabindex")).toBe("0");
      expect(matrix.querySelectorAll('thead th[scope="col"]')).toHaveLength(4);
      expect(matrix.querySelectorAll('tbody th[scope="row"]')).toHaveLength(6);
      expect(document.querySelector(`a[href="${source}"]`)).not.toBeNull();
      for (const href of ["/demo", "/help", "/plans", "/guides/algoritmy-poiska-i-rekomendatsij-behance"]) {
        expect(document.querySelector(`a[href="${href}"]`), href).not.toBeNull();
      }
      // The shared GuideDetailPage widget owns registration; avoid an extra
      // competing signup control inside this explanatory article.
      expect(document.querySelector('a[href^="/auth"]')).toBeNull();
    });
  }
});
