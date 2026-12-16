import { describe, expect, it } from "vitest";
import { getSitemapEntries, renderPublicCanonicalNginx, SITE_URL } from "../seo/metadata";

describe("Build-time public canonical Nginx snippet", () => {
  it("redirects only the 76 aliases of the 26 published pages", () => {
    const entries = getSitemapEntries();
    const generated = renderPublicCanonicalNginx();
    const aliases = [...generated.matchAll(/^location = (\S+) \{/gm)].map(match => match[1]);
    expect(entries).toHaveLength(26);
    expect(aliases).toHaveLength(76);
    for (const path of [
      "/behance-tag-generator", "/behance-title-generator", "/behance-description-generator",
      "/behance-cover-checker", "/behance-project-audit", "/behance-competitor-analysis",
    ]) {
      expect(aliases.filter(alias => alias.startsWith(path))).toEqual([
        `${path}.html`, `${path}/`, `${path}/index.html`,
      ]);
    }
    expect(new Set(aliases).size).toBe(aliases.length);
    for (const { path } of entries) {
      const expected = path === "/" ? ["/index.html"] : [`${path}.html`, `${path}/`, `${path}/index.html`];
      expected.forEach(alias => expect(aliases).toContain(alias));
    }
    for (const prefix of ["/auth", "/admin", "/demo", "/assets", "/downloads", "/.well-known", "/404", "/guides/missing"]) {
      expect(aliases.some(alias => alias.startsWith(prefix))).toBe(false);
    }
    expect((generated.match(/^location /gm) || []).length).toBe(aliases.length);
  });

  it("keeps the home internal-index guard and fixed query-preserving destinations", () => {
    const generated = renderPublicCanonicalNginx();
    const blocks = [...generated.matchAll(/^location = (\S+) \{\n([\s\S]*?)^\}/gm)];
    for (const [, alias, block] of blocks) {
      const entry = getSitemapEntries().find(({ path }) => path === "/" ? alias === "/index.html" : [`${path}.html`, `${path}/`, `${path}/index.html`].includes(alias))!;
      const file = entry.path === "/" ? "/index.html" : `${entry.path}.html`;
      const fileGuard = `if (!-f $document_root${file}) { return 404; }`;
      const methodGuard = "if ($request_method !~ ^(GET|HEAD)$) { return 405; }";
      const redirect = `return 301 "${SITE_URL}${entry.path}$is_args$args";`;
      expect(block).toContain(fileGuard);
      expect(block).toContain(methodGuard);
      expect(block).toContain(redirect);
      expect(block.indexOf(fileGuard)).toBeLessThan(block.indexOf(methodGuard));
      expect(block.indexOf(methodGuard)).toBeLessThan(block.indexOf(redirect));
      if (alias === "/index.html") {
        expect(block).toContain('if ($request_uri ~ "^/index[.]html([?]|$)") {');
        expect(block).toMatch(/if \(\$request_uri[^\n]+\{\n\s+return 301[^\n]+\n\s+\}/);
      }
    }
    expect(generated).not.toMatch(/\$host\b|\$http_host\b|^\s*(?:rewrite|try_files)\b/m);
  });

  it.each([
    "/auth", "/demo", "/admin", "/404", "/assets/main.js", "/.well-known/test", "/unknown",
    "/behance-tag-generator/other", "/behance-tag-generator?tag=private", "/behance-tag-generator-extra",
    "/behance-title-generator/other", "/behance-title-generator?title=private", "/behance-title-generator-extra",
    "/behance-description-generator/other", "/behance-description-generator?text=private", "/behance-description-generator-extra",
    "/behance-cover-checker/other", "/behance-cover-checker?file=private", "/behance-cover-checker-extra",
    "/behance-project-audit/other", "/behance-project-audit?title=private", "/behance-project-audit-extra",
    "/behance-competitor-analysis/other", "/behance-competitor-analysis?link=private", "/behance-competitor-analysis-extra",
    "/tags/x.html", "/tags//x", "/tags/../auth", "/guides/a?x=1", "/guides/a#x", "/guides/a\n",
    "/guides/a;return", "/guides/a}", "/guides/теги", "https://example.test/guides/a",
  ])("rejects malformed or non-public build paths: %j", path => {
    expect(() => renderPublicCanonicalNginx([{ path: "/" }, { path }])).toThrow("fixed public paths");
  });

  it("refuses an ambiguous duplicate or missing homepage configuration", () => {
    expect(() => renderPublicCanonicalNginx([{ path: "/" }, { path: "/" }])).toThrow("unique paths");
    expect(() => renderPublicCanonicalNginx([{ path: "/guides" }])).toThrow("homepage");
    expect(() => renderPublicCanonicalNginx([])).toThrow("homepage");
  });
});
