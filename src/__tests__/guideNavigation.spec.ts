import { describe, expect, it } from "vitest";
import { GUIDES_ARTICLES, getLocalizedArticle } from "../data/guidesData";
import { getSitemapEntries } from "../seo/metadata";
import { getLegacyGuideRedirect, LEGACY_GUIDE_REDIRECTS } from "../seo/legacyGuides";

const JOURNAL_DOWNLOADS = [
  "/downloads/behance-rank-check-journal-ru.csv",
  "/downloads/behance-rank-check-journal-en.csv",
];

describe("Guide navigation", () => {
  for (const language of ["ru", "en"]) {
    for (const guide of GUIDES_ARTICLES) {
      it(`resolves every contents link in ${guide.slug} (${language})`, () => {
        const article = getLocalizedArticle(guide, language);
        const document = new DOMParser().parseFromString(article.contentHtml, "text/html");
        const ids = [...document.querySelectorAll("[id]")].map(node => node.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const section of article.tableOfContents) {
          expect(document.getElementById(section.id), section.id).not.toBeNull();
        }
        for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
          const target = new URL(link.getAttribute("href")!, "https://beranked.domcraft.digital");
          if (link.hasAttribute("download")) {
            expect(JOURNAL_DOWNLOADS, target.pathname).toContain(target.pathname);
            expect(target.search).toBe("");
            expect(target.hash).toBe("");
            expect(link.getAttribute("download")).toBe(target.pathname.split("/").at(-1));
            continue;
          }
          const routes = [...getSitemapEntries().map(entry => entry.path), "/demo", "/auth"];
          expect(routes, target.pathname).toContain(target.pathname);
          if (target.hash && target.pathname.startsWith("/guides/")) {
            const linkedArticle = GUIDES_ARTICLES.find(item => `/guides/${item.slug}` === target.pathname)!;
            const linkedDocument = new DOMParser().parseFromString(getLocalizedArticle(linkedArticle, language).contentHtml, "text/html");
            expect(linkedDocument.getElementById(target.hash.slice(1)), target.href).not.toBeNull();
          }
        }
      });
    }
  }

  it("preserves query parameters and existing sections during client redirects", () => {
    expect(getLegacyGuideRedirect("/guides/top-10-behance-tags-strategy/", "?ref=newsletter", "#checklist"))
      .toBe("/guides/kak-pravilno-podbirat-tegi-na-behance?ref=newsletter#checklist");
    expect(getLegacyGuideRedirect("/guides/how-to-get-behance-badge-curated", "?ref=old"))
      .toBe("/guides/algoritmy-poiska-i-rekomendatsij-behance?ref=old#curated-galleries");
  });

  it("only redirects to existing canonical articles and keeps unrelated URLs unmapped", () => {
    const entries = getSitemapEntries().map(entry => entry.path);
    for (const [source, target] of Object.entries(LEGACY_GUIDE_REDIRECTS)) {
      const [path, section] = target.split("#");
      expect(entries).toContain(path);
      expect(entries).not.toContain(source);
      expect(getLegacyGuideRedirect(path)).toBeNull();
      if (section) {
        const article = GUIDES_ARTICLES.find(guide => `/guides/${guide.slug}` === path)!;
        for (const language of ["ru", "en"]) {
          expect(getLocalizedArticle(article, language).contentHtml).toContain(`id="${section}"`);
        }
      }
    }
    expect(getLegacyGuideRedirect("/guides/behance-seo-vs-instagram-dribbble")).toBeNull();
    expect(getLegacyGuideRedirect("/guides/unrelated-article")).toBeNull();
  });
});
