import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { GUIDES_ARTICLES, getLocalizedArticle } from "../data/guidesData";
import { getSitemapEntries } from "../seo/metadata";
import { getLegacyGuideRedirect, LEGACY_GUIDE_REDIRECTS } from "../seo/legacyGuides";
import { GuideDetailPage } from "../pages/GuideDetailPage";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { i18n } from "../test/setup";

const JOURNAL_DOWNLOADS = [
  "/downloads/behance-rank-check-journal-ru.csv",
  "/downloads/behance-rank-check-journal-en.csv",
];
const TAG_GUIDE_SLUG = "kak-pravilno-podbirat-tegi-na-behance";
const SITE_URL = "https://beranked.domcraft.digital";

async function renderedGuide(slug: string, language: string) {
  await i18n.changeLanguage(language);
  const markup = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[`/guides/${slug}`]}>
        <ThemeProvider>
          <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/guides/:slug" element={<GuideDetailPage />} />
            </Routes>
          </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    </I18nextProvider>,
  );
  return new DOMParser().parseFromString(markup, "text/html");
}

describe("Guide navigation", () => {
  for (const language of ["ru", "en"]) {
    for (const guide of GUIDES_ARTICLES) {
      it(`resolves every contents link in ${guide.slug} (${language})`, async () => {
        const article = getLocalizedArticle(guide, language);
        const document = await renderedGuide(guide.slug, language);
        const ids = [...document.querySelectorAll("[id]")].map(node => node.id);
        expect(new Set(ids).size).toBe(ids.length);
        const contentsLinks = [...document.querySelectorAll<HTMLAnchorElement>('ul a[href^="#"]')]
          .filter(link => !link.closest("article"));
        expect(contentsLinks.map(link => link.getAttribute("href"))).toEqual(
          article.tableOfContents.map(section => `#${section.id}`),
        );
        contentsLinks.forEach((link, index) => {
          expect(link.textContent).toContain(article.tableOfContents[index].title);
        });
        const shortcuts = document.querySelector('nav[aria-label="' +
          (language === "en" ? "Tag guide shortcuts" : "Быстрые действия с тегами") + '"]');
        if (guide.slug === TAG_GUIDE_SLUG) {
          expect(shortcuts).not.toBeNull();
          const subtitle = document.querySelector("h1 + p")!;
          expect(subtitle.textContent).toContain(language === "en"
            ? "Settings → Project Information → Tags"
            : "«Настройки» → «Информация о проекте» → «Теги»");
          expect(subtitle.nextElementSibling).toBe(shortcuts);
          expect([...shortcuts!.querySelectorAll("a")].map(link => link.getAttribute("href")))
            .toEqual(["#add-project-tags", "/behance-tag-generator", "#guide-project-title"]);
          expect(shortcuts!.querySelector('a[href="/behance-tag-generator"]')?.textContent)
            .toContain(language === "en" ? "Find tags for free" : "Подобрать теги бесплатно");
          expect(document.querySelector("article #add-project-tags")).not.toBeNull();
          expect(document.querySelector('section[aria-labelledby="guide-project-title"] input[type="url"]')).not.toBeNull();
        } else {
          expect(shortcuts).toBeNull();
        }
        const helper = document.querySelectorAll("section#tag-list-helper");
        expect(helper).toHaveLength(guide.slug === TAG_GUIDE_SLUG ? 1 : 0);
        if (guide.slug === TAG_GUIDE_SLUG) {
          expect(article.tableOfContents[0].id).toBe("tag-list-helper");
          expect(helper[0].querySelector("h2")?.textContent).toBe(
            language === "en" ? "Prepare your tag list" : "Подготовить свой список тегов",
          );
          const input = helper[0].querySelector("textarea")!;
          expect(input).not.toBeNull();
          expect(helper[0].querySelector(`label[for="${input.id}"]`)).not.toBeNull();
          expect(helper[0].querySelector('button[type="button"]')).not.toBeNull();
          expect(helper[0].querySelector('a[href="/demo"]')).not.toBeNull();
        }
        for (const section of article.tableOfContents) {
          expect(document.getElementById(section.id), section.id).not.toBeNull();
        }
        for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
          const fragment = link.getAttribute("href")!.slice(1);
          expect(document.getElementById(fragment), `${guide.slug}#${fragment}`).not.toBeNull();
        }
        for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
          const target = new URL(link.getAttribute("href")!, SITE_URL);
          expect(target.origin).toBe(SITE_URL);
          if (link.hasAttribute("download")) {
            expect(JOURNAL_DOWNLOADS, target.pathname).toContain(target.pathname);
            expect(target.search).toBe("");
            expect(target.hash).toBe("");
            expect(link.getAttribute("download")).toBe(target.pathname.split("/").at(-1));
            continue;
          }
          const image = link.querySelector("img");
          if (image && target.pathname.startsWith("/images/")) {
            expect(target.search).toBe("");
            expect(target.hash).toBe("");
            expect(image.getAttribute("src")).toBe(target.pathname);
            expect(image.getAttribute("alt")?.trim()).toBeTruthy();
            expect(target.pathname).toMatch(/^\/images\/guides\/[a-z0-9/-]+\.jpg$/);
            continue;
          }
          const routes = [...getSitemapEntries().map(entry => entry.path), "/demo", "/auth"];
          expect(routes, target.pathname).toContain(target.pathname);
          if (target.hash && target.pathname.startsWith("/guides/")) {
            const linkedArticle = GUIDES_ARTICLES.find(item => `/guides/${item.slug}` === target.pathname)!;
            const linkedDocument = target.pathname === `/guides/${guide.slug}`
              ? document
              : await renderedGuide(linkedArticle.slug, language);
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

  it("only redirects to existing canonical articles and keeps unrelated URLs unmapped", async () => {
    const entries = getSitemapEntries().map(entry => entry.path);
    for (const [source, target] of Object.entries(LEGACY_GUIDE_REDIRECTS)) {
      const [path, section] = target.split("#");
      expect(entries).toContain(path);
      expect(entries).not.toContain(source);
      expect(getLegacyGuideRedirect(path)).toBeNull();
      if (section) {
        const article = GUIDES_ARTICLES.find(guide => `/guides/${guide.slug}` === path)!;
        for (const language of ["ru", "en"]) {
          expect((await renderedGuide(article.slug, language)).getElementById(section), target).not.toBeNull();
        }
      }
    }
    expect(getLegacyGuideRedirect("/guides/behance-seo-vs-instagram-dribbble")).toBeNull();
    expect(getLegacyGuideRedirect("/guides/unrelated-article")).toBeNull();
  });
});
