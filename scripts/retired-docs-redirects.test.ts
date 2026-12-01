/**
 * Docs URLs from earlier versions of the docs, which the "Docs pages removed in
 * earlier versions of the docs" block in apps/docs/next.config.mjs answers.
 *
 * `retired-docs-redirects.fixture.json` lists each historical URL with the page
 * it should land on. The test resolves every URL through the redirect tables in
 * the order a request meets them (apps/site's vercel.json and next.config.mjs,
 * then apps/docs's), with Next's own path matcher, so regex sources behave as
 * they do in production. Each URL has to reach its page in one permanent
 * redirect, and that page has to be one the docs sitemap lists: an MDX page
 * that is not `noindex` and not a compatibility stub.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fixture from "./retired-docs-redirects.fixture.json" with { type: "json" };
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { parseNextRedirects } from "./fix-internal-links.ts";
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { redirectedDocsPages } from "../apps/docs/src/lib/sitemap-policy.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(repoRoot, "apps/docs/package.json"));
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");
const { prepareDestination } = require("next/dist/shared/lib/router/utils/prepare-destination");

interface Rule {
  source: string;
  destination: string;
  permanent?: boolean;
}

function vercelRules(file: string): Rule[] {
  return JSON.parse(readFileSync(path.join(repoRoot, file), "utf8")).redirects ?? [];
}

function nextRules(file: string): Rule[] {
  const text = readFileSync(path.join(repoRoot, file), "utf8");
  return (parseNextRedirects(text) as Rule[]).map((rule) => ({
    ...rule,
    permanent: isPermanentInNextConfig(text, rule.source),
  }));
}

/** `parseNextRedirects` drops `permanent`; read it back from the entry's text. */
function isPermanentInNextConfig(text: string, source: string): boolean {
  const at = text.indexOf(`"${source}"`);
  const entry = text.slice(at, text.indexOf("}", at));
  return /\bpermanent:\s*true\b/.test(entry);
}

// The order a www.prisma.io request meets the tables. The docs app's own
// redirects() apply under its basePath only. `min` sits a little below each
// table's size, so a parser change that empties a table fails the suite.
const zones = [
  { file: "apps/site/vercel.json", base: "", min: 20 },
  { file: "apps/site/next.config.mjs", base: "", min: 80 },
  { file: "apps/docs/vercel.json", base: "", min: 1000 },
  { file: "apps/docs/next.config.mjs", base: "/docs", min: 200 },
].map(({ file, base, min }) => ({
  file,
  base,
  min,
  rules: (file.endsWith(".json") ? vercelRules(file) : nextRules(file)).map((rule) => ({
    rule,
    match: getPathMatch(`${base}${rule.source}`),
  })),
}));

/** The first redirect a request for `pathname` gets, or null if none applies. */
function redirectFor(pathname: string): { destination: string; permanent: boolean } | null {
  for (const zone of zones) {
    if (zone.base && pathname !== zone.base && !pathname.startsWith(`${zone.base}/`)) continue;
    for (const { rule, match } of zone.rules) {
      const params = match(pathname);
      if (!params) continue;
      const destination = rule.destination.startsWith("http")
        ? rule.destination
        : `${zone.base}${rule.destination}`;
      const { parsedDestination } = prepareDestination({
        appendParamsToQuery: false,
        destination,
        params,
        query: {},
      });
      const target = parsedDestination.hostname
        ? `${parsedDestination.protocol}//${parsedDestination.hostname}${parsedDestination.pathname}`
        : parsedDestination.pathname;
      return { destination: target, permanent: rule.permanent === true };
    }
  }
  return null;
}

/** The docs pages the sitemap lists (apps/docs/src/app/(docs)/sitemap.ts). */
function sitemapPages(): Set<string> {
  const contentRoot = path.join(repoRoot, "apps/docs/content/docs");
  const pages = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(file);
        continue;
      }
      if (!entry.name.endsWith(".mdx")) continue;
      const frontmatter = /^---\n([\s\S]*?)\n---/.exec(readFileSync(file, "utf8"))?.[1] ?? "";
      if (/^noindex:\s*true\b/m.test(frontmatter)) continue;
      const segments = path
        .relative(contentRoot, file)
        .replace(/\.mdx$/, "")
        .split(path.sep)
        .filter((segment) => !(segment.startsWith("(") && segment.endsWith(")")));
      if (segments.at(-1) === "index") segments.pop();
      const url = segments.length ? `/docs/${segments.join("/")}` : "/docs";
      if (!redirectedDocsPages.has(url)) pages.add(url);
    }
  };
  walk(contentRoot);
  return pages;
}

const pages = sitemapPages();
const redirects = Object.entries(fixture.redirects as Record<string, string>);

test("the fixture, the docs pages and the redirect tables were loaded", () => {
  assert.ok(redirects.length > 400, `expected the full fixture, got ${redirects.length} URLs`);
  assert.ok(pages.size > 500, `expected the docs pages, got ${pages.size}`);
  for (const zone of zones) {
    assert.ok(
      zone.rules.length >= zone.min,
      `expected the full ${zone.file} table, got ${zone.rules.length} rules`,
    );
  }
});

test("every historical URL reaches its current page in one permanent redirect", () => {
  const failures: string[] = [];
  for (const [from, to] of redirects) {
    const hop = redirectFor(from);
    if (!hop) failures.push(`${from}: no redirect (expected ${to})`);
    else if (hop.destination !== to)
      failures.push(`${from}: -> ${hop.destination} (expected ${to})`);
    else if (!hop.permanent) failures.push(`${from}: redirect is not permanent`);
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("every destination is a docs sitemap page that does not redirect again", () => {
  const failures: string[] = [];
  for (const to of new Set(redirects.map(([, destination]) => destination))) {
    if (!pages.has(to)) failures.push(`${to}: not a docs sitemap page`);
    const next = redirectFor(to);
    if (next) failures.push(`${to}: redirects again to ${next.destination}`);
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("URLs with no current page and URLs that never existed are not redirected", () => {
  const answered = (fixture.notFound as string[])
    .map((url) => [url, redirectFor(url)] as const)
    .filter(([, hop]) => hop !== null)
    .map(([url, hop]) => `${url} -> ${hop!.destination}`);
  assert.deepEqual(answered, [], answered.join("\n"));
});

test("no redirect answers a docs page, apart from the compatibility stubs", () => {
  // Redirects run before the filesystem, so a pattern that matched a live page
  // would hide it. The stubs in sitemap-policy.ts are meant to be redirected.
  const shadowed = [...pages]
    .map((url) => [url, redirectFor(url)] as const)
    .filter(([, hop]) => hop !== null)
    .map(([url, hop]) => `${url} -> ${hop!.destination}`);
  assert.deepEqual(shadowed, [], shadowed.join("\n"));
});
