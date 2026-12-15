// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderPage } from "../entry-server";
import { GUIDES_ARTICLES } from "../data/guidesData";
import { RELATED_GUIDES } from "../seo/relatedGuides";

describe("Public HTML without browser APIs", () => {
  it("renders the actual landing page and omits the unverified review rating", async () => {
    expect(typeof window).toBe("undefined");
    const html = await renderPage("/");
    expect(html).toContain("<h1");
    expect(html).toContain("Узнайте, где ваш кейс на Behance.");
    expect(html).toContain('href="/behance-tag-generator"');
    expect(html).toContain("По описанию проекта или вручную");
    expect(html).not.toContain("aggregateRating");
  });

  it("renders the description field in the public generator HTML before JavaScript loads", async () => {
    const html = await renderPage("/behance-tag-generator");
    const label = html.match(/<label\b[^>]*\sfor="tg-description"[^>]*>(.*?)<\/label>/s)?.[1];
    expect(label).toContain("Описание проекта");
    const input = html.match(/<textarea\b[^>]*\sid="tg-description"[^>]*>/)?.[0];
    expect(input).toBeDefined();
    expect(input).not.toMatch(/\sname=/);
  });

  it("renders the guide body and crawlable article links", async () => {
    const article = GUIDES_ARTICLES[0];
    const detail = await renderPage(`/guides/${article.slug}`);
    expect(detail).toContain(article.title);
    expect(detail).toContain('id="intro"');
    const list = await renderPage("/guides");
    for (const guide of GUIDES_ARTICLES) expect(list).toContain(`href="/guides/${guide.slug}"`);
  });

  it("renders the new metric comparison and labelled demo example without JavaScript", async () => {
    const slug = "statistika-behance-i-pozicii-po-tegam";
    const guide = GUIDES_ARTICLES.find(article => article.slug === slug)!;
    const html = await renderPage(`/guides/${slug}`);
    expect(html).toContain(guide.title);
    expect(html).toContain('id="measurement-matrix"');
    expect(html).toContain("Это демонстрационные данные, не измерения.");
    expect(html).toContain('href="/demo"');
    expect(html).toContain(`"datePublished":"${guide.publishedAt}"`);
    expect(html).toContain(`"dateModified":"${guide.updatedAt}"`);
  });

  it("publishes visible authors and contextual recommendations for every guide", async () => {
    const known = new Set(GUIDES_ARTICLES.map(guide => guide.slug));
    const incoming = new Set<string>();
    expect(new Set(Object.keys(RELATED_GUIDES))).toEqual(known);
    for (const guide of GUIDES_ARTICLES) {
      const related = RELATED_GUIDES[guide.slug];
      expect(related).toHaveLength(3);
      expect(new Set(related).size).toBe(related.length);
      expect(related).not.toContain(guide.slug);
      const html = await renderPage(`/guides/${guide.slug}`);
      expect(html).toContain('"inLanguage":"ru"');
      expect(html).toContain('"url":"https://www.behance.net/1b2571e5"');
      expect(html).toMatch(/<a[^>]+href="https:\/\/www\.behance\.net\/1b2571e5"[^>]+rel="noopener noreferrer"[^>]*>Влад Харин<\/a>/);
      for (const slug of related) {
        expect(known.has(slug)).toBe(true);
        expect(html).toContain(`href="/guides/${slug}"`);
        incoming.add(slug);
      }
    }
    expect(incoming).toEqual(known);
  });

  it("rejects application routes and unknown pages during static generation", async () => {
    await expect(renderPage("/demo")).rejects.toThrow("non-public");
    await expect(renderPage("/admin")).rejects.toThrow("non-public");
    await expect(renderPage("/guides/missing")).rejects.toThrow("non-public");
  });

  it("renders a real not-found page without redirecting to the landing page", async () => {
    const html = await renderPage("/404");
    expect(html).toContain("Страница не найдена");
    expect(html).toContain('href="/tags"');
    expect(html).not.toContain("Выводите свои кейсы");
  });
});
