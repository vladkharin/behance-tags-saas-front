import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSitemapEntries, getPageMetadata, legacyGuideRedirects, renderLegacyGuideNginx } from "../dist-ssr/entry-server.js";

const entries = getSitemapEntries();
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const titles = new Set();
const tagGuidePath = "/guides/kak-pravilno-podbirat-tegi-na-behance";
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
for (const entry of entries) {
  const file = path.join("dist", entry.path.slice(1), "index.html");
  const html = await readFile(file, "utf8");
  const expected = getPageMetadata(entry.path);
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
  if (entry.path === "/guides") {
    for (const guide of entries.filter(item => item.path.startsWith("/guides/"))) {
      assert.ok(body.includes(`href="${guide.path}"`), `Missing crawlable guide link: ${guide.path}`);
    }
  }
}
assert.equal((sitemap.match(/<loc>/g) || []).length, entries.length);
assert.ok(!sitemap.includes("/auth") && !sitemap.includes("/admin") && !sitemap.includes("/demo"));
for (const language of ["ru", "en"]) {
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
for (const [source, target] of Object.entries(legacyGuideRedirects)) {
  const [pathname, section] = target.split("#");
  assert.ok(entries.some(entry => entry.path === pathname), `Missing redirect destination: ${target}`);
  assert.ok(!sitemap.includes(`<loc>https://beranked.domcraft.digital${source}</loc>`), `Legacy URL in sitemap: ${source}`);
  if (section) {
    const html = await readFile(path.join("dist", `${pathname.slice(1)}.html`), "utf8");
    assert.ok(html.includes(`id="${section}"`), `Missing redirect destination section: ${target}`);
  }
}
console.log(`SEO checks passed: ${entries.length} pages with unique titles, correct canonicals, real HTML and matching sitemap.`);
