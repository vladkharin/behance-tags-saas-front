import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { JSDOM } from "jsdom";
import { getSitemapEntries, getPageMetadata, renderMetadata, renderSitemap, renderPage, renderLegacyGuideNginx, renderPublicCanonicalNginx } from "../dist-ssr/entry-server.js";

const dist = path.resolve("dist");
const template = await readFile(path.join(dist, "index.html"), "utf8");
const headPattern = /<!-- SEO_META_START -->[\s\S]*?<!-- SEO_META_END -->/;
if (!headPattern.test(template) || !template.includes('<div id="root"></div>')) {
  throw new Error("Prerender markers are missing from the built HTML template");
}

// React replaces this static snapshot with createRoot. Accepting input
// before that replacement would discard text and files on a slow connection.
function protectStaticForm(html, route) {
  if (!route.startsWith("/behance-")) return html;
  const { window } = new JSDOM(html);
  try {
    const { document } = window;
    for (const control of document.querySelectorAll("input, textarea, select, button")) {
      control.disabled = true;
    }
    const intro = document.querySelector("main .tg-intro");
    if (!intro) throw new Error("Missing tool introduction on " + route);
    intro.insertAdjacentHTML("afterend",
      '<div class="tg-startup" role="status" aria-live="polite">' +
      '<span>Загружаем инструмент. Поля откроются автоматически.</span>' +
      '<span>Если поля недоступны, проверьте соединение и обновите страницу.</span>' +
      '<noscript>Для работы формы включите JavaScript.</noscript></div>');
    return document.body.innerHTML;
  } finally {
    window.close();
  }
}

for (const entry of getSitemapEntries()) {
  const markup = protectStaticForm(await renderPage(entry.path), entry.path);
  if (!markup.includes("<h1") || !markup.includes("BeRanked")) {
    throw new Error(`Missing public page content: ${entry.path}`);
  }
  const head = renderMetadata(getPageMetadata(entry.path));
  const html = template
    .replace(headPattern, () => `<!-- SEO_META_START -->\n    ${head}\n    <!-- SEO_META_END -->`)
    .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`);
  const directory = path.join(dist, entry.path.slice(1));
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "index.html"), html);
  if (entry.path !== "/") {
    // Check $uri.html before directories to avoid a trailing-slash redirect.
    await writeFile(path.join(dist, `${entry.path.slice(1)}.html`), html);
  }
  console.log(`Prerendered ${entry.path}`);
}

const sitemap = renderSitemap();
await writeFile(path.join(dist, "sitemap.xml"), sitemap);
await writeFile(path.resolve("public/sitemap.xml"), sitemap);
await writeFile(path.resolve("deploy/nginx-legacy-guides.conf"), renderLegacyGuideNginx());
await writeFile(path.resolve("deploy/nginx-public-canonical.conf"), renderPublicCanonicalNginx());
console.log(`Generated sitemap with ${getSitemapEntries().length} canonical URLs`);

// App-only routes remain client-rendered, with their own noindex HTML shell.
for (const route of ["/auth", "/demo", "/admin", "/404"]) {
  const metadata = renderMetadata(getPageMetadata(route));
  const content = route === "/404" ? await renderPage(route) : "";
  const html = template
    .replace(headPattern, () => `<!-- SEO_META_START -->\n    ${metadata}\n    <!-- SEO_META_END -->`)
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
  await writeFile(path.join(dist, `${route.slice(1)}.html`), html);
  if (route !== "/404") {
    const directory = path.join(dist, route.slice(1));
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, "index.html"), html);
  }
}
