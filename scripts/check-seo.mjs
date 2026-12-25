import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { JSDOM } from "jsdom";
import { getSitemapEntries, getPageMetadata, legacyGuideRedirects, renderLegacyGuideNginx, renderPublicCanonicalNginx } from "../dist-ssr/entry-server.js";

const entries = getSitemapEntries();
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const icon = await readFile("dist/favicon.ico");
assert.ok(icon.length >= 30 && icon.readUInt32LE(0) === 65536 && icon.readUInt16LE(4) === 1,
  "The default favicon must be a single-image ICO");
assert.equal(icon[6], icon[7], "Use a square site icon");
assert.ok(icon[6] >= 48);
assert.equal(icon.readUInt32LE(14) + icon.readUInt32LE(18), icon.length);
const diary = "/guides/statistika-behance-i-pozicii-po-tegam";
const titles = new Set();
const tagGuidePath = "/guides/kak-pravilno-podbirat-tegi-na-behance";

// Inspect the shipped HTML rather than just the metadata configuration.
// JSDOM does not run the app or fetch external resources.
const descriptions = new Set();
const paths = new Set(entries.map(entry => entry.path));
const linkGraph = new Map();
const observationKeys = new Set();
function inspectPage(html, expected, route) {
  const { window } = new JSDOM(html, { url: expected.canonical });
  try {
    const doc = window.document;
    function one(selector) {
      const nodes = doc.querySelectorAll(selector);
      assert.equal(nodes.length, 1, `${route}: expected one ${selector}`);
      return nodes[0];
    }
    if (route.startsWith("/behance-")) {
      const initial = one('#root .tg-startup[role="status"]');
      assert.ok(initial.querySelector("noscript"), route + " must explain JavaScript setup");
      assert.ok(doc.querySelectorAll("#root main input, #root main textarea").length, route + " missing form");
      assert.equal(doc.querySelectorAll("#root :is(input,textarea,select,button):enabled").length, 0,
        route + " must not accept input before React takes over");
      assert.ok(doc.querySelector("#root a[href]"), route + " needs static navigation");
    } else assert.equal(doc.querySelector(".tg-startup"), null);
    const heading = one("body h1");
    assert.ok(heading.textContent.trim() && !heading.closest("[hidden], [aria-hidden=true]"), `${route}: empty or hidden H1`);
    assert.equal(one("head title").textContent, expected.title, `${route}: wrong title`);
    assert.ok(expected.title.trim(), `${route}: empty title`);
    assert.equal(one("html").lang, expected.language, `${route}: wrong document language`);
    const description = one('head meta[name="description"]').content.trim();
    assert.ok(description, `${route}: empty description`);
    assert.equal(description, expected.description, `${route}: wrong description`);
    assert.ok(!descriptions.has(description), `${route}: repeated description`);
    descriptions.add(description);
    assert.equal(one('head meta[name="robots"]').content, expected.robots, `${route}: conflicting robots`);
    assert.equal(one('head link[rel="canonical"]').href, expected.canonical, `${route}: wrong canonical`);
    for (const [field, value] of [["title", expected.title], ["description", description], ["url", expected.canonical]]) {
      assert.equal(one(`head meta[property="og:${field}"]`).content, value, `${route}: wrong og:${field}`);
    }

    for (const [field, value] of Object.entries({
      "og:image": expected.image, "og:image:alt": expected.imageAlt, "og:image:type": "image/png",
      "og:image:width": "1200", "og:image:height": "630", "twitter:card": "summary_large_image",
      "twitter:image": expected.image, "twitter:image:alt": expected.imageAlt,
    })) {
      const attr = field.startsWith("og:") ? "property" : "name";
      assert.equal(one(`head meta[${attr}="${field}"]`).content, value, route + ": wrong " + field);
    }

    const links = new Set();
    for (const link of doc.querySelectorAll("body a[href]")) {
      if (link.relList.contains("nofollow") || link.closest("[hidden], [aria-hidden=true]")) continue;
      const to = new URL(link.getAttribute("href"), expected.canonical);
      if (to.origin === window.location.origin && paths.has(to.pathname)) links.add(to.pathname);
    }
    linkGraph.set(route, links);
    if (route === "/") {
      const owner = one('head meta[name="google-site-verification"]');
      assert.equal(owner.content, "bY9x5hzyCDFDgk6kXTnB0_MIEanSZOoia1-qBPevLuE",
        "Preserve the verified DomCraft property when deploying or rolling back");
    }
    if (route === "/" || route === "/guides" || route === "/tags") {
      for (const target of paths) {
        if (target.startsWith("/tags/")) {
          assert.ok(links.has(target), route + ": missing category link " + target);
          assert.ok(doc.querySelector('a[href="' + target + '"]')?.textContent.trim(), target + ": missing anchor text");
        }
      }
    }
    if (route.startsWith("/tags/")) {
      assert.ok([...links].some(to => to !== route && to.startsWith("/tags/")), "No comparison on " + route);
    }
    one('head link[rel="icon"][href="/favicon.ico"]');
    if (route === "/" || route === "/guides") {
      assert.ok(links.has(tagGuidePath), route + ": tag guide should be reachable in one click");
      one('a[href="' + diary + '#real-rank-diary"]');
    }
    if (route === diary) one('h2#real-rank-diary');
    if (route === "/guides") {
      for (const to of ["/", "/plans", "/tags"]) assert.ok(links.has(to), "Missing catalog link " + to);
    }
    if (route === "/behance-tag-generator") {
      for (const slug of ["ui-ux-design", "branding-identity", "web-design-landing"]) {
        const to = "/tags/" + slug;
        assert.ok(paths.has(to));
        one('#tg-case-examples a[href="' + to + '"][target="_blank"][rel~="noopener"]');
      }
    }
    const caseGuide = "/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty";
    const companionTools = ["/behance-title-generator", "/behance-description-generator", "/behance-tag-generator"];
    const preparationTools = [...companionTools, "/behance-cover-checker"];
    const audit = "/behance-project-audit";
    const comparison = "/behance-competitor-analysis";
    const comparisonGuide = "/guides/analiz-konkurentov-na-behance-cherez-tegi";
    if (route === "/") {
      const observation = one('article[aria-labelledby="br-observation"]');
      const phrases = one('.br-observation p[lang="en"]').textContent.split(", ");
      assert.equal(new Set(phrases).size, 10);
      assert.equal(observation.querySelectorAll("tbody tr").length, 6);
      for (const tr of observation.querySelectorAll("tbody tr")) {
        const dateTime = tr.querySelector("time").dateTime;
        assert.match(dateTime, /^2026-12-\d{2}T\d{2}:\d{2}:00\+05:00$/);
        assert.equal(tr.querySelector("td").textContent, "0 / 10");
        for (const phrase of phrases) observationKeys.add(dateTime.slice(0, 16).replace("T", " ") + ";" + phrase);
      }
      assert.equal(observationKeys.size, 60);
      one('.br-observation a[download][href="/downloads/beranked-2026-12-ru.csv"]');
      one('.br-observation a[download][href="/downloads/behance-rank-check-journal-ru.csv"]');
      const tools = one("nav#behance-tools");
      assert.ok(tools.querySelector("h2")?.textContent.trim(), "Tool group needs a visible title");
      assert.ok(doc.querySelector('header a[href="#behance-tools"]'), "Missing jump link to the tool group");
      for (const target of [...preparationTools, audit, comparison]) {
        assert.ok(links.has(target) && tools.querySelector('a[href="' + target + '"]'), "Missing direct tool link to " + target);
      }
    }
    if ([caseGuide, "/guides/kak-vyvesti-kejs-v-top-poiska-behance"].includes(route)) {
      assert.ok(links.has("/behance-description-generator"), route + ": missing crawlable link to the description tool");
      assert.ok(links.has("/behance-cover-checker"), route + ": missing crawlable link to the cover checker");
      assert.ok(links.has(audit), route + ": missing crawlable link to the audit");
    }
    if (preparationTools.includes(route)) {
      assert.ok(links.has(audit), route + ": missing audit in the tool navigation");
    }
    if ([...preparationTools, audit, comparisonGuide, tagGuidePath].includes(route)) {
      assert.ok(links.has(comparison), route + ": missing comparison link");
    }
    if (route === comparison) {
      assert.equal(heading.textContent.trim(), "Анализ конкурентов на Behance");
      assert.ok([...doc.querySelectorAll("h2")].some(h => h.textContent.trim() === "Сравнение проектов"), "Missing comparison heading");
      assert.equal(one('nav#tg-nav a[aria-current="page"]').getAttribute("href"), "#tg-editor");
      one("#tg-editor");
      const text = one("main").textContent.replace(/\s+/g, " ");
      assert.ok(text.includes("Linea — упаковка кофе") && text.includes("coffee packaging") && text.includes("2 из 3"), "Missing worked comparison");
      assert.ok(links.has(comparisonGuide), "Missing competitor analysis guide");
      assert.ok(doc.querySelector('a[href="/demo"]'), "Missing demo link on comparison page");
    }
    if (route === audit) {
      assert.equal(heading.textContent.trim(), "Аудит кейса Behance");
      assert.equal(one("#tg-editor h2#pa-result-heading").textContent.trim(), "Что исправить в кейсе");
      assert.ok([...doc.querySelectorAll("#tg-editor h3")].some(h => h.textContent.trim() === "Linea — упаковка кофе"), "Missing audit example title");
      const cards = [...one("section.tg-cases").querySelectorAll("article")];
      assert.equal(cards.length, 2, "Both audit examples must be readable without JavaScript");
      assert.match(cards[0].textContent.replace(/\s+/g, " "), /12 тегов.*640 × 500/);
      assert.match(cards[1].textContent.replace(/\s+/g, " "), /9 уникальных.*1616 × 1264/);
      for (const target of preparationTools) {
        assert.ok(links.has(target), route + ": missing link to " + target);
      }
    }
    if (route === "/behance-cover-checker") {
      assert.equal(heading.textContent.trim(), "Проверка обложки Behance");
      assert.ok(one('label[for="cc-file"]').textContent.trim(), "Missing image input label");
      assert.ok(!one('input[type="file"]#cc-file').hasAttribute("name"), "Cover selection must remain local");
      const examples = one("section#cc-examples");
      assert.equal(examples.querySelector("h2")?.textContent.trim(), "Что меняется при кадрировании");
      const cards = [...examples.querySelectorAll("article")];
      assert.equal(cards.length, 2, "Both crop examples must be readable without JavaScript");
      for (const card of cards) {
        assert.ok(card.querySelector("h3")?.textContent.trim(), "Missing crop example title");
        assert.ok(card.querySelector("p")?.textContent.trim(), "Missing explanation of the crop");
      }
      assert.ok(cards.some(card => /16:9/.test(card.textContent)), "Missing widescreen crop");
      assert.ok(cards.some(card => /квадрат/i.test(card.textContent)), "Missing square crop");
      for (const target of [...companionTools, caseGuide]) {
        assert.ok(links.has(target), route + ": missing link to " + target);
      }
    }
    if (route === "/behance-description-generator") {
      assert.equal(heading.textContent.trim(), "Описание проекта на Behance");
      assert.match(one('label[for="cd-task"]').textContent, /Задача/);
      for (const field of ["title", "task", "role", "process", "result"]) {
        const element = one("textarea#cd-" + field);
        assert.ok(!element.hasAttribute("name"), "Never submit project details in a URL");
      }
      const examples = one("section#cd-examples");
      assert.equal(examples.querySelector("h2")?.textContent.trim(), "Примеры описаний для Behance");
      const cards = [...examples.querySelectorAll("article")];
      assert.equal(cards.length, 2, "Both description examples must be readable without JavaScript");
      for (const project of ["Tierra", "Linea"]) {
        const card = cards.find(node => node.querySelector("h3")?.textContent.includes(project));
        assert.ok(card?.querySelector("p:not(.tg-case-reason)")?.textContent.trim(), "Missing project description for " + project);
      }
      for (const target of ["/behance-title-generator", "/behance-tag-generator", caseGuide]) {
        assert.ok(links.has(target), route + ": missing link to " + target);
      }
    }
    if (route === "/behance-title-generator") {
      const examples = one("section#ct-examples");
      assert.equal(examples.querySelectorAll("article").length, 3, "Missing title examples in HTML");
      for (const card of examples.querySelectorAll("article")) {
        assert.ok(card.querySelector("h3")?.textContent.trim(), "Missing project title");
        assert.ok(card.querySelector(".tg-case-reason")?.textContent.trim(), "Missing title explanation");
      }
      for (const field of ["work", "brand", "subject", "detail"]) {
        assert.ok(one('label[for="ct-' + field + '"]').textContent.trim(), "Missing project label");
        assert.ok(!one("#ct-" + field).hasAttribute("name"), "Never submit the brief in a URL");
      }
      assert.ok(links.has("/behance-tag-generator"), "Missing link to tag picker");
    }
    if (route === "/behance-tag-generator") {
      const examples = one("section#tg-case-examples");
      assert.ok(examples.querySelector("h2")?.textContent.trim(), "Examples need a heading");
      const cards = examples.querySelectorAll("article");
      assert.equal(cards.length, 3, "All three examples should be readable without JavaScript");
      for (const card of cards) {
        const paragraphs = card.querySelectorAll("p");
        assert.ok(paragraphs.length >= 2 && [...paragraphs].every(p => p.textContent.trim()), "Missing brief or explanation");
        const tags = [...card.querySelectorAll('li[lang="en"]')].map(li => li.textContent.trim()).filter(Boolean);
        assert.equal(new Set(tags).size, 2, "Each brief needs two distinct real tags");
      }
    }
  } finally {
    window.close();
  }
}
function sectionById(html, id) {
  const opening = new RegExp(`<section\\b[^>]*\\sid="${id}"[^>]*>`, "g");
  const match = opening.exec(html);
  if (!match) return "";
  const sections = /<\/?section\b[^>]*>/g;
  sections.lastIndex = match.index;
  let depth = 0;
  for (let tag = sections.exec(html); tag; tag = sections.exec(html)) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(match.index, sections.lastIndex);
  }
  return "";
}
// Inspect the binaries copied by Vite, including the English cards used in the SPA.
const previews = new Set();
for (const entry of entries) {
  for (const lang of ["ru", "en"]) {
    const { image, imageAlt } = getPageMetadata(entry.path, lang);
    assert.ok(imageAlt.trim(), entry.path + ": missing alternative text");
    assert.match(image, /^https:\/\/beranked\.domcraft\.digital\/images\/share\/v2\/[a-z]+-(ru|en)\.png$/);
    if (previews.has(image)) continue;
    const png = await readFile(path.join("dist", new URL(image).pathname));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", image);
    assert.equal(png.readUInt32BE(16), 1200, image);
    assert.equal(png.readUInt32BE(20), 630, image);
    if (entry.path === "/" && lang === "ru") assert.deepEqual(await readFile("dist/og-image.png"), png);
    previews.add(image);
  }
  const file = path.join("dist", entry.path.slice(1), "index.html");
  const html = await readFile(file, "utf8");
  const expected = getPageMetadata(entry.path);
  inspectPage(html, expected, entry.path);
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.equal(canonical.length, 1, `${entry.path}: expected exactly one canonical`);
  assert.equal(canonical[0][1], expected.canonical, `${entry.path}: wrong canonical`);
  assert.ok(sitemap.includes(`<loc>${expected.canonical}</loc>`), `${entry.path}: missing from sitemap`);
  assert.ok(!titles.has(expected.title), `${entry.path}: duplicate title`);
  titles.add(expected.title);
  assert.ok(html.includes('<meta name="robots" content="index, follow"'), `${entry.path}: not indexable`);
  const body = html.slice(html.indexOf("<body>")).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(body, /<h1\b/, `${entry.path}: no heading without JavaScript`);
  assert.ok(body.length > 1000, `${entry.path}: empty public content`);
  if (entry.path === "/" || entry.path === "/tags") {
    assert.match(body, /<a\b[^>]*\shref="\/behance-tag-generator"[^>]*>/, `${entry.path}: missing crawlable link to the tag generator`);
  }
  for (const [image] of body.matchAll(/<img\b[^>]*\ssrc="\/images\/guides\/[^\"]+"[^>]*>/g)) {
    assert.match(image, /\salt="[^\"]+"/, `${entry.path}: guide image needs alternative text`);
    assert.match(image, /\swidth="[1-9]\d*"/, `${entry.path}: guide image needs an explicit width`);
    assert.match(image, /\sheight="[1-9]\d*"/, `${entry.path}: guide image needs an explicit height`);
    assert.match(image, /\sloading="lazy"/, `${entry.path}: below-fold guide image must be lazy`);
  }
  const helperIds = [...body.matchAll(/\sid="tag-list-helper"/g)];
  if (entry.path === tagGuidePath) {
    assert.equal(helperIds.length, 1, `${entry.path}: expected exactly one rendered helper ID`);
    const helper = sectionById(body, "tag-list-helper");
    assert.ok(helper, `${entry.path}: helper must be a complete rendered section`);
    assert.match(helper, /<h2\b[^>]*>Подготовить свой список тегов<\/h2>/, "Helper heading is missing from static HTML");
    const textarea = helper.match(/<textarea\b[^>]*\sid="([^"]+)"[^>]*>/);
    assert.ok(textarea, "Helper textarea is missing from static HTML");
    const escapedId = textarea[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(helper, new RegExp(`<label\\b[^>]*\\sfor="${escapedId}"[^>]*>[^<]+<\\/label>`), "Helper textarea needs a visible label");
    assert.match(helper, /<select\b/, "Helper delimiter selection is missing from static HTML");
    assert.match(helper, /<button\b[^>]*>Подготовить список<\/button>/, "Helper prepare button is missing from static HTML");
    assert.match(helper, /<a\b[^>]*\shref="\/demo"[^>]*>[^<]+<\/a>/, "Helper demo must remain a native link in static HTML");
    assert.ok(body.includes('href="#tag-list-helper"'), "Rendered guide must link to the helper section");
  } else {
    assert.equal(helperIds.length, 0, `${entry.path}: helper must be exclusive to the tag guide`);
  }
  if (entry.path !== "/") {
    assert.equal(await readFile(path.join("dist", `${entry.path.slice(1)}.html`), "utf8"), html);
  }
  if (entry.path === "/plans" || entry.path === "/guides") {
    const workshop = entry.path === "/plans";
    for (const tool of entries.filter(item => item.path.startsWith("/behance-"))) {
      if (workshop && tool.path === "/behance-tag-generator") continue;
      const href = tool.path + (workshop ? "#workshop" : "");
      assert.ok(body.includes(`href="${href}"`), `${entry.path} missing tool link ${href}`);
    }
  }
  if (entry.path === "/guides") {
    for (const guide of entries.filter(item => item.path.startsWith("/guides/"))) {
      assert.ok(body.includes(`href="${guide.path}"`), `Missing crawlable guide link: ${guide.path}`);
    }
  }
}
// A list in sitemap.xml alone is not a navigation path. Require a chain of
// public HTML links starting at the homepage, even for newly added tools.
const firstHop = linkGraph.get("/");
const reachable = new Set(["/", ...firstHop]);
for (const from of firstHop) {
  for (const to of linkGraph.get(from) ?? []) reachable.add(to);
}
assert.deepEqual([...paths].filter(p => !reachable.has(p)), [], "Public pages more than two links from /");
assert.equal((sitemap.match(/<loc>/g) || []).length, entries.length);
assert.ok(!sitemap.includes("/auth") && !sitemap.includes("/admin") && !sitemap.includes("/demo"));
// Both localizations live in the source; only Russian is prerendered. Check
// every referenced guide JPEG so an English-only broken link cannot pass CI.
const guideSource = await readFile("src/data/guidesData.ts", "utf8");
const guideImages = new Set([...guideSource.matchAll(/(?:src|href)="(\/images\/guides\/[a-z0-9/-]+\.jpg)"/g)].map(match => match[1]));
for (const asset of guideImages) {
  const built = await readFile(path.join("dist", asset.slice(1)));
  assert.deepEqual([...built.subarray(0, 3)], [0xff, 0xd8, 0xff], `${asset}: expected a JPEG`);
  assert.deepEqual(built, await readFile(path.join("public", asset.slice(1))), `${asset}: built image changed`);
  assert.ok(!sitemap.includes(`<loc>https://beranked.domcraft.digital${asset}</loc>`), `${asset}: image is not an HTML route`);
}
for (const language of ["ru", "en"]) {
  const snapshot = `/downloads/beranked-2026-12-${language}.csv`;
  const csv = await readFile(path.join("dist", snapshot.slice(1)), "utf8");
  const values = csv.trim().split(/\r?\n/).slice(1);
  assert.equal(values.length, 60);
  const keys = new Set();
  for (const value of values) {
    const row = value.split(";");
    assert.equal(row.length, 4);
    assert.equal(row[0], "255061209");
    assert.equal(row[3], language === "ru" ? "Вне первой сотни" : "Outside top 100");
    keys.add(row[1] + ";" + row[2]);
  }
  assert.deepEqual(keys, observationKeys, snapshot + " must match the six runs and ten search phrases");
  assert.ok(!sitemap.includes(snapshot));
  const asset = `/downloads/behance-rank-check-journal-${language}.csv`;
  const bytes = await readFile(path.join("dist", asset.slice(1)));
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], `${asset}: UTF-8 BOM required`);
  assert.deepEqual(bytes, await readFile(path.join("public", asset.slice(1))), `${asset}: built download changed`);
  const rows = bytes.toString("utf8").replace(/^\uFEFF/, "").trimEnd().split("\r\n").map(row => row.split(";"));
  assert.equal(rows.length, 2, `${asset}: headings and one empty row required`);
  assert.equal(rows[0].length, 10);
  assert.ok(rows[0].every(heading => heading.length > 0 && !/^[=+@-]/.test(heading)), `${asset}: unsafe or missing headings`);
  assert.equal(rows[1].length, 10);
  assert.ok(rows[1].every(value => value === ""), `${asset}: template must stay blank`);
  assert.ok(!sitemap.includes(asset), `${asset}: downloads are not indexable HTML pages`);
}
assert.ok(!(await readFile("dist/index.html", "utf8")).includes('"aggregateRating"'), "Do not publish an unverified rating");
for (const route of ["auth", "demo", "admin", "404"]) {
  const html = await readFile(`dist/${route}.html`, "utf8");
  assert.ok(html.includes('content="noindex, follow"'), `${route}: must not be indexed`);
}
assert.ok((await readFile("dist/404.html", "utf8")).includes("Страница не найдена"));
assert.equal(await readFile("deploy/nginx-legacy-guides.conf", "utf8"), renderLegacyGuideNginx());
const publicNginx = await readFile("deploy/nginx-public-canonical.conf", "utf8");
assert.equal(publicNginx, renderPublicCanonicalNginx(), "Public canonical snippet must match the sitemap renderer");
const expectedAliases = entries.flatMap(({ path }) => path === "/" ? ["/index.html"] : [`${path}.html`, `${path}/`, `${path}/index.html`]);
const publicLocations = [...publicNginx.matchAll(/^location = (\S+) \{\n([\s\S]*?)^\}/gm)];
assert.equal(publicLocations.length, 1 + 3 * (entries.length - 1));
assert.deepEqual(publicLocations.map(match => match[1]), expectedAliases, "Only fixed public aliases may be redirected");
assert.equal(new Set(expectedAliases).size, expectedAliases.length);
assert.equal((publicNginx.match(/^location /gm) || []).length, publicLocations.length, "Generic locations are forbidden");
for (const [, alias, block] of publicLocations) {
  const entry = entries.find(({ path }) => path === "/" ? alias === "/index.html" : [`${path}.html`, `${path}/`, `${path}/index.html`].includes(alias));
  assert.ok(entry);
  const file = entry.path === "/" ? "/index.html" : `${entry.path}.html`;
  assert.ok(block.includes(`if (!-f $document_root${file}) { return 404; }`), `${alias}: missing-file 404 guard required`);
  assert.ok(block.includes("if ($request_method !~ ^(GET|HEAD)$) { return 405; }"), `${alias}: GET/HEAD guard required`);
  assert.ok(block.includes(`return 301 "https://beranked.domcraft.digital${entry.path}$is_args$args";`), `${alias}: fixed origin and original query required`);
  if (entry.path === "/") assert.ok(block.includes('if ($request_uri ~ "^/index[.]html([?]|$)") {'), "An internal homepage index resolution must not redirect to itself");
}
assert.ok(!/\$host\b|\$http_host\b|^\s*(?:rewrite|try_files)\b/m.test(publicNginx));
for (const [source, target] of Object.entries(legacyGuideRedirects)) {
  const [pathname, section] = target.split("#");
  assert.ok(entries.some(entry => entry.path === pathname), `Missing redirect destination: ${target}`);
  assert.ok(!sitemap.includes(`<loc>https://beranked.domcraft.digital${source}</loc>`), `Legacy URL in sitemap: ${source}`);
  if (section) {
    const html = await readFile(path.join("dist", `${pathname.slice(1)}.html`), "utf8");
    assert.ok(html.includes(`id="${section}"`), `Missing redirect destination section: ${target}`);
  }
}
console.log(`SEO checks passed: ${entries.length} pages with unique titles and descriptions, H1, sharing metadata, crawlable links, canonical URLs and matching sitemap.`);
