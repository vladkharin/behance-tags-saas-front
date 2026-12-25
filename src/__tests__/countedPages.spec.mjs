import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { countedPages } from "../services/countedPages";
it("covers the sitemap and demo only", () => {
  const routes = Array.from(
    readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g),
    (m) => new URL(m[1]).pathname,
  );
  expect([...countedPages].sort()).toEqual([...routes, "/demo"].sort());
});
