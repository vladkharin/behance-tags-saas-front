// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderPage } from "../entry-server";
import { GUIDES_ARTICLES } from "../data/guidesData";
import { RELATED_GUIDES } from "../seo/relatedGuides";
import { buildCaseTitles, titleSamples } from "../utils/caseTitle";
import { composeDescription, outputText, samples } from "../utils/caseDescription";
import { auditExample, inspectTags } from "../utils/projectAudit";

describe("Public HTML without browser APIs", () => {
  it.each(["/", "/plans"])("exposes service and legal links before scripts run on %s", async path => {
    const html = await renderPage(path);
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    for (const target of ["/help", "/terms", "/privacy", "/refund", "/plans"]) {
      if (path === target) continue;
      expect(footer).toContain(`href="${target}"`);
    }
  });

  it("renders the actual landing page and omits the unverified review rating", async () => {
    expect(typeof window).toBe("undefined");
    const html = await renderPage("/");
    expect(html).toContain("<h1");
    expect(html).toContain("Проверка позиций проекта на Behance по тегам");
    expect(html).toContain('href="/behance-tag-generator"');
    expect(html).toContain('href="/behance-title-generator"');
    expect(html).toContain('href="/behance-description-generator"');
    expect(html).toContain("Описание проекта на Behance");
    expect(html).toContain('href="#behance-tools"');
    const tools = html.match(/<nav\b[^>]*id="behance-tools"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    for (const route of ["title-generator", "description-generator", "tag-generator", "cover-checker", "project-audit", "competitor-analysis"]) {
      expect(tools).toContain('href="/behance-' + route + '"');
    }
    expect(tools).toContain("Проверка обложки Behance");
    expect(tools).toContain("Аудит кейса Behance");
    expect(tools).toContain("Анализ конкурентов на Behance");
    expect(html).toContain("Генератор названий для Behance");
    expect(html).toContain("По описанию проекта или вручную");
    expect(html).toContain('href="/guides/kak-pravilno-podbirat-tegi-na-behance"');
    expect(html).toContain('href="/guides/statistika-behance-i-pozicii-po-tegam#real-rank-diary"');
    const sample = html.match(/<article aria-labelledby="br-observation"[^>]*>([\s\S]*?)<\/article>/)?.[1] || "";
    expect(sample).toContain("Во всех 60 замерах");
    expect(sample).toContain("вымышленный рост на 64 места");
    expect(sample).toContain("2026-12-21T21:00:00+05:00");
    expect(sample).toContain('href="/downloads/beranked-2026-12-ru.csv"');
    expect(sample).toContain('href="/downloads/behance-rank-check-journal-ru.csv"');
    expect(sample).not.toContain("DEMO");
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

  it("renders the title tool at its own public address before JavaScript loads", async () => {
    const html = await renderPage("/behance-title-generator");
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    expect(headings).toHaveLength(1);
    expect(headings[0][1].replace(/<[^>]+>/g, "").trim()).toBe("Генератор названий для Behance");
    for (const field of ["work", "brand", "subject", "detail"]) {
      expect(html).toContain(`for="ct-${field}"`);
      const input = html.match(new RegExp(`<input\\b[^>]*\\sid="ct-${field}"[^>]*>`))?.[0];
      expect(input).toBeDefined();
      expect(input).not.toMatch(/\sname=/);
    }
    const examples = html.match(/<section\b[^>]*id="ct-examples"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
    const cards = [...examples.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
    expect(cards).toHaveLength(titleSamples.length);
    titleSamples.forEach((brief, index) => {
      const card = cards[index][1];
      expect(buildCaseTitles(brief).some(({ text }) => card.includes(`<h3>${text}</h3>`))).toBe(true);
      expect(card).toContain(brief.detail);
      expect(card).toMatch(/<p class="tg-case-reason">[^<]+<\/p>/);
    });
    expect(html).toContain('href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty"');
    expect(html).toContain('href="/behance-tag-generator"');
    expect(html).not.toContain("Страница не найдена");
  });

  it("renders a separate description tool with the task field, worked examples and related links", async () => {
    const html = await renderPage("/behance-description-generator");
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    expect(headings).toHaveLength(1);
    expect(headings[0][1].replace(/<[^>]+>/g, "").trim()).toBe("Описание проекта на Behance");
    expect(html.match(/<label\b[^>]*\sfor="cd-task"[^>]*>(.*?)<\/label>/s)?.[1]).toContain("Задача");
    const task = html.match(/<textarea\b[^>]*\sid="cd-task"[^>]*>/)?.[0];
    expect(task).toBeDefined();
    expect(task).not.toMatch(/\sname=/);
    const examples = html.match(/<section\b[^>]*id="cd-examples"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
    expect(examples).toMatch(/<h2\b[^>]*>Примеры описаний для Behance<\/h2>/);
    const cards = [...examples.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
    expect(cards).toHaveLength(2);
    for (const sample of samples.ru) {
      const card = cards.find(([, content]) => content.includes(`<h3>${sample.title}</h3>`))?.[1];
      const description = outputText({ ...composeDescription(sample, "ru"), compact: true });
      expect(card).toContain(`<p>${description}</p>`);
    }
    expect(html).toContain('href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty"');
    expect(html).toContain('href="/behance-title-generator"');
    expect(html).toContain('href="/behance-tag-generator"');
  });

  it("shows a labelled file input and both crop examples before JavaScript loads", async () => {
    const html = await renderPage("/behance-cover-checker");
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    expect(headings).toHaveLength(1);
    expect(headings[0][1].replace(/<[^>]+>/g, "").trim()).toBe("Проверка обложки Behance");
    expect(html).toMatch(/<label\b[^>]*\sfor="cc-file"/);
    const file = html.match(/<input\b[^>]*\sid="cc-file"[^>]*>/)?.[0];
    expect(file).toContain('type="file"');
    expect(file).not.toMatch(/\sname=/);
    const examples = html.match(/<section\b[^>]*id="cc-examples"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
    expect(examples).toMatch(/<h2\b[^>]*>Что меняется при кадрировании<\/h2>/);
    const cards = [...examples.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
    expect(cards).toHaveLength(2);
    expect(examples).toMatch(/16:9/);
    expect(examples).toMatch(/квадрат/i);
    for (const [, card] of cards) {
      expect(card).toMatch(/<h3\b[^>]*>[\s\S]+?<\/h3>/);
      expect(card).toMatch(/<p\b[^>]*>[\s\S]+?<\/p>/);
    }
    expect(html).toContain('href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty"');
    expect(html).toContain('href="/behance-title-generator"');
    expect(html).toContain('href="/behance-description-generator"');
    expect(html).toContain('href="/behance-tag-generator"');
  });

  it("shows the real audit example and the other tools before JavaScript loads", async () => {
    const html = await renderPage("/behance-project-audit");
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    expect(headings).toHaveLength(1);
    expect(headings[0][1].replace(/<[^>]+>/g, "").trim()).toBe("Аудит кейса Behance");
    expect(html).toMatch(/<h2\b[^>]*>Что исправить в кейсе<\/h2>/);
    expect(html).toContain('id="tg-editor"');
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const before = auditExample(false);
    const after = auditExample(false, true);
    expect(text).toContain(before.title);
    expect(text).toContain(inspectTags(before.tags).count + " тегов");
    expect(text).toContain(inspectTags(after.tags).tags.length + " уникальных");
    for (const example of [before, after]) {
      const { width, height } = example.cover!.report.source;
      expect(text).toContain(width + " × " + height);
    }
    for (const route of ["title-generator", "description-generator", "tag-generator", "cover-checker"]) {
      expect(html).toContain('href="/behance-' + route + '"');
    }
  });

  it("renders a worked comparison and links it to the relevant guides before JavaScript loads", async () => {
    const path = "/behance-competitor-analysis";
    const html = await renderPage(path);
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    expect(headings).toHaveLength(1);
    expect(headings[0][1].replace(/<[^>]+>/g, "").trim()).toBe("Анализ конкурентов на Behance");
    expect(html).toMatch(/<h2\b[^>]*>Сравнение проектов<\/h2>/);
    expect(html).toContain('id="tg-editor"');
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("Linea — упаковка кофе");
    expect(text).toContain("coffee packaging");
    expect(text).toContain("2 из 3");
    expect(html).toContain('href="/guides/analiz-konkurentov-na-behance-cherez-tegi"');
    expect(html).toContain('href="/demo"');
    for (const slug of ["analiz-konkurentov-na-behance-cherez-tegi", "kak-pravilno-podbirat-tegi-na-behance"]) {
      const guide = await renderPage("/guides/" + slug);
      expect(guide).toMatch(/<a\b[^>]*\shref="\/behance-competitor-analysis"[^>]*>[^<]+<\/a>/);
    }
  });

  it("exposes the writing tools, cover checker and audit in publishing guides before JavaScript loads", async () => {
    for (const slug of ["kak-oformit-kejs-chtoby-ego-zametili-klienty", "kak-vyvesti-kejs-v-top-poiska-behance"]) {
      const html = await renderPage(`/guides/${slug}`);
      expect(html).toMatch(/<a\b[^>]*\shref="\/behance-title-generator"[^>]*>[^<]+<\/a>/);
      expect(html).toMatch(/<a\b[^>]*\shref="\/behance-description-generator"[^>]*>[^<]+<\/a>/);
      expect(html).toMatch(/<a\b[^>]*\shref="\/behance-cover-checker"[^>]*>[^<]+<\/a>/);
      expect(html).toMatch(/<a\b[^>]*\shref="\/behance-project-audit"[^>]*>[^<]+<\/a>/);
    }
  });

  it("serves the title revision and current article date before JavaScript loads", async () => {
    const slug = "kak-oformit-kejs-chtoby-ego-zametili-klienty";
    const guide = GUIDES_ARTICLES.find(article => article.slug === slug)!;
    const html = await renderPage(`/guides/${slug}`);
    expect(html).toContain("Такт — дизайн сайта · Запись на уроки музыки");
    expect(html).toContain("«Запись на уроки музыки — сайт школы „Такт“»");
    expect(html).toContain(`"dateModified":"${guide.updatedAt}"`);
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
