// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderPage } from "../entry-server";
import { GUIDES_ARTICLES } from "../data/guidesData";

describe("Public HTML without browser APIs", () => {
  it("renders the actual landing page and omits the unverified review rating", async () => {
    expect(typeof window).toBe("undefined");
    const html = await renderPage("/");
    expect(html).toContain("<h1");
    expect(html).toContain("Узнайте, где ваш кейс на Behance.");
    expect(html).not.toContain("aggregateRating");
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
    expect(html).toContain('"datePublished":"2026-12-08"');
    expect(html).toContain('"dateModified":"2026-12-10"');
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
