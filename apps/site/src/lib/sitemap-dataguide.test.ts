import assert from "node:assert/strict";
import test from "node:test";

import {
  DATAGUIDE_FALLBACK_SITEMAP_PATHS,
  DATAGUIDE_SITEMAP_INDEX_URL,
  getDataguideSitemapPaths,
  parseDataguideSitemapPaths,
} from "./sitemap-dataguide";

const INDEX_XML = `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://www.prisma.io/dataguide/sitemap/sitemap-0.xml</loc></sitemap></sitemapindex>`;

test("parseDataguideSitemapPaths lists each child sitemap path under /dataguide/", () => {
  assert.deepEqual(parseDataguideSitemapPaths(INDEX_XML), ["/dataguide/sitemap/sitemap-0.xml"]);
  assert.deepEqual(
    parseDataguideSitemapPaths(`<sitemapindex>
  <sitemap>
    <loc> https://www.prisma.io/dataguide/sitemap/sitemap-0.xml </loc>
    <lastmod>2026-11-30</lastmod>
  </sitemap>
  <sitemap><loc>https://www.prisma.io/dataguide/sitemap/sitemap-1.xml</loc></sitemap>
  <sitemap><loc>https://www.prisma.io/dataguide/sitemap/sitemap-1.xml</loc></sitemap>
</sitemapindex>`),
    ["/dataguide/sitemap/sitemap-0.xml", "/dataguide/sitemap/sitemap-1.xml"],
  );
});

test("parseDataguideSitemapPaths skips entries outside /dataguide/ and documents with none", () => {
  assert.deepEqual(
    parseDataguideSitemapPaths(
      `<sitemapindex><sitemap><loc>https://www.prisma.io/blog/sitemap.xml</loc></sitemap><sitemap></sitemap></sitemapindex>`,
    ),
    [],
  );
  assert.deepEqual(parseDataguideSitemapPaths("<!DOCTYPE html><html></html>"), []);
});

test("getDataguideSitemapPaths reads the Data Guide's index", async () => {
  const calls: string[] = [];
  const paths = await getDataguideSitemapPaths(async (input) => {
    calls.push(input);
    return new Response(INDEX_XML, { headers: { "content-type": "application/xml" } });
  });
  assert.deepEqual(paths, ["/dataguide/sitemap/sitemap-0.xml"]);
  assert.deepEqual(calls, [DATAGUIDE_SITEMAP_INDEX_URL]);
});

test("getDataguideSitemapPaths falls back and logs when the index cannot be read", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const failures: Array<() => Promise<Response>> = [
    async () => {
      throw new TypeError("fetch failed");
    },
    async () => new Response("Not Found", { status: 404 }),
    async () => new Response("<!DOCTYPE html><html></html>", { status: 200 }),
  ];
  for (const failure of failures) {
    assert.deepEqual(await getDataguideSitemapPaths(failure), DATAGUIDE_FALLBACK_SITEMAP_PATHS);
  }
  assert.equal(logged.mock.callCount(), failures.length);
});
