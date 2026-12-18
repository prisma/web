/**
 * Docs URLs from earlier versions of the docs, which the "Docs pages removed in
 * earlier versions of the docs" and "Prisma 7 URL cutover" blocks in
 * apps/docs/next.config.mjs answer.
 *
 * `retired-docs-redirects.fixture.json` lists each historical URL with the page
 * it should land on. The test resolves every URL through the redirect tables in
 * the order a request meets them (apps/site's vercel.json and next.config.mjs,
 * then apps/docs's), with Next's own path matcher, so regex sources behave as
 * they do in production. Each URL has to reach its page in one permanent
 * redirect, and that page has to be one the docs sitemap lists: an MDX page
 * that is not `noindex` and not a compatibility stub.
 *
 * `PRISMA_7_CUTOVER` below does the same for the Prisma 7 URLs that moved to
 * /v7 when Prisma 8 became the default docs version.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fixture from "./retired-docs-redirects.fixture.json" with { type: "json" };
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { createRedirectResolver, loadRequestOrderedTables } from "./redirect-tables.ts";
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { redirectedDocsPages } from "../apps/docs/src/lib/sitemap-policy.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// The tables as deployed, in the order a www.prisma.io request meets them. The
// docs app's own redirects() apply under its basePath only. `min` sits a
// little below each table's size, so a parser change that empties a table
// fails the suite.
const MIN_RULES: Record<string, number> = {
  "apps/site/vercel.json": 20,
  "apps/site/next.config.mjs": 80,
  "apps/docs/vercel.json": 1000,
  "apps/docs/next.config.mjs": 200,
};
const zones = loadRequestOrderedTables({ markdown: true });
const hop = createRedirectResolver(zones);
const { getPathMatch } = createRequire(path.join(repoRoot, "apps/docs/package.json"))(
  "next/dist/shared/lib/router/utils/path-match",
);

/** The first redirect a request for `pathname` gets, or null if none applies. */
function redirectFor(pathname: string): { destination: string; permanent: boolean } | null {
  const first = hop(pathname);
  return first && { destination: first.location, permanent: first.status === 308 };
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
  assert.equal(zones.length, Object.keys(MIN_RULES).length);
  for (const zone of zones) {
    assert.ok(
      zone.rules.length >= MIN_RULES[zone.file],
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

/**
 * Every source in the "Prisma 7 URL cutover" block apart from the
 * /cli/{migrate,dev,db,console} entries (seven: an exact entry and a `:path+`
 * wildcard for each, except /cli/dev, which is the current `dev` page and has
 * only the wildcard), with the page it reaches. An old URL
 * goes to the Prisma 8 page only where that page covers the same single topic;
 * otherwise it goes to its /v7 twin. For a wildcard, one URL under its prefix
 * stands in here, and the "pre-v7 URL of every Prisma 7 page" test below
 * covers every page. Each URL's `.md` copy has to reach the page's `.md` copy
 * the same way.
 */
const PRISMA_7_CUTOVER: Record<string, string> = {
  // Prisma 8 pages on the same single topic.
  "/docs/orm/prisma-client/queries/relation-queries": "/docs/orm/fundamentals/relations-and-joins",
  "/docs/orm/prisma-client/queries/transactions": "/docs/orm/fundamentals/transactions",
  "/docs/orm/prisma-client/type-safety": "/docs/orm/fundamentals/types",
  "/docs/prisma-orm/quickstart/prisma-postgres": "/docs/prisma-postgres/quickstart/prisma-orm",
  "/docs/prisma-orm/add-to-existing-project/prisma-postgres":
    "/docs/prisma-orm/add-to-existing-project/postgresql",
  // The Prisma 8 upgrade guide.
  "/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-8":
    "/docs/guides/upgrade-prisma-orm",
  // Pages whose topic Prisma 8 merges into a broader page, splits across
  // several or rebuilds (Prisma Migrate): their /v7 twin.
  "/docs/orm/prisma-client": "/docs/orm/v7/prisma-client",
  "/docs/orm/prisma-client/queries/crud": "/docs/orm/v7/prisma-client/queries/crud",
  "/docs/orm/prisma-client/queries/select-fields":
    "/docs/orm/v7/prisma-client/queries/select-fields",
  "/docs/orm/prisma-client/queries/filtering-and-sorting":
    "/docs/orm/v7/prisma-client/queries/filtering-and-sorting",
  "/docs/orm/prisma-client/queries/pagination": "/docs/orm/v7/prisma-client/queries/pagination",
  "/docs/orm/prisma-client/queries/aggregation-grouping-summarizing":
    "/docs/orm/v7/prisma-client/queries/aggregation-grouping-summarizing",
  "/docs/orm/prisma-client/using-raw-sql": "/docs/orm/v7/prisma-client/using-raw-sql",
  "/docs/orm/prisma-schema": "/docs/orm/v7/prisma-schema/overview",
  "/docs/orm/prisma-schema/overview": "/docs/orm/v7/prisma-schema/overview",
  "/docs/orm/prisma-schema/overview/data-sources":
    "/docs/orm/v7/prisma-schema/overview/data-sources",
  "/docs/orm/prisma-schema/overview/location": "/docs/orm/v7/prisma-schema/overview/location",
  "/docs/orm/prisma-schema/data-model/models": "/docs/orm/v7/prisma-schema/data-model/models",
  "/docs/orm/prisma-schema/data-model/relations": "/docs/orm/v7/prisma-schema/data-model/relations",
  "/docs/orm/prisma-migrate": "/docs/orm/v7/prisma-migrate",
  "/docs/orm/prisma-migrate/getting-started": "/docs/orm/v7/prisma-migrate/getting-started",
  "/docs/orm/prisma-migrate/understanding-prisma-migrate/mental-model":
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/mental-model",
  "/docs/orm/prisma-migrate/workflows/development-and-production":
    "/docs/orm/v7/prisma-migrate/workflows/development-and-production",
  "/docs/orm/prisma-migrate/workflows/customizing-migrations":
    "/docs/orm/v7/prisma-migrate/workflows/customizing-migrations",
  // Never a page; vercel.json answers it ahead of the /orm/prisma-migrate/:path+
  // wildcard. The Prisma 7 guide with that title, like the other Prisma Migrate URLs.
  "/docs/orm/prisma-migrate/workflows/expand-and-contract":
    "/docs/guides/v7/database/data-migration",
  // Page-to-page to the /v7 tree.
  "/docs/orm/prisma-client/using-raw-sql/raw-queries":
    "/docs/orm/v7/prisma-client/using-raw-sql/raw-queries",
  "/docs/orm/prisma-schema/data-model/indexes": "/docs/orm/v7/prisma-schema/data-model/indexes",
  "/docs/orm/prisma-migrate/workflows/baselining":
    "/docs/orm/v7/prisma-migrate/workflows/baselining",
  "/docs/orm/core-concepts/data-modeling": "/docs/orm/v7/core-concepts/data-modeling",
  "/docs/orm/core-concepts/supported-databases/cockroachdb":
    "/docs/v7/prisma-orm/quickstart/cockroachdb",
  "/docs/orm/more/releases": "/docs/orm/v7/more/releases",
  "/docs/orm/v7/core-concepts": "/docs/orm/v7/core-concepts/data-modeling",
  "/docs/orm/v7/prisma-schema": "/docs/orm/v7/prisma-schema/overview",
  "/docs/orm/v7/more": "/docs/orm/v7/more/releases",
  "/docs/orm/v7/reference/preview-features":
    "/docs/orm/v7/reference/preview-features/client-preview-features",
  "/docs/orm/reference/prisma-cli-reference": "/docs/orm/v7/reference/prisma-cli-reference",
  "/docs/orm/reference/prisma-client-reference": "/docs/orm/v7/reference/prisma-client-reference",
  "/docs/orm/reference/prisma-schema-reference": "/docs/orm/v7/reference/prisma-schema-reference",
  "/docs/orm/reference/prisma-config-reference": "/docs/orm/v7/reference/prisma-config-reference",
  "/docs/orm/reference/connection-urls": "/docs/orm/v7/reference/connection-urls",
  "/docs/orm/reference/environment-variables-reference":
    "/docs/orm/v7/reference/environment-variables-reference",
  "/docs/orm/reference/database-features": "/docs/orm/v7/reference/database-features",
  "/docs/orm/reference/system-requirements": "/docs/orm/v7/reference/system-requirements",
  "/docs/orm/reference/supported-databases": "/docs/orm/supported-databases",
  "/docs/orm/reference/errors": "/docs/orm/v7/reference/errors",
  "/docs/orm/reference/preview-features/cli-preview-features":
    "/docs/orm/v7/reference/preview-features/cli-preview-features",
  ...Object.fromEntries(
    ["cockroachdb", "mysql", "planetscale", "sql-server", "sqlite"].flatMap((db) => [
      [`/docs/prisma-orm/quickstart/${db}`, `/docs/v7/prisma-orm/quickstart/${db}`],
      [
        `/docs/prisma-orm/add-to-existing-project/${db}`,
        `/docs/v7/prisma-orm/add-to-existing-project/${db}`,
      ],
    ]),
  ),
  ...Object.fromEntries(
    ["generate", "validate", "format", "studio", "debug", "version"].map((command) => [
      `/docs/cli/${command}`,
      `/docs/cli/v7/${command}`,
    ]),
  ),
};

/** The text of the "Prisma 7 URL cutover" block in apps/docs/next.config.mjs. */
function cutoverBlock(): string {
  const text = readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8");
  const start = text.indexOf("── Prisma 7 URL cutover");
  const end = text.indexOf("// ────", start + 1);
  assert.ok(start !== -1 && end !== -1, "the Prisma 7 URL cutover block was not found");
  return text.slice(start, end);
}

test("every Prisma 7 cutover URL and its .md copy reach the page in one permanent redirect", () => {
  const failures: string[] = [];
  for (const [page, target] of Object.entries(PRISMA_7_CUTOVER)) {
    if (!pages.has(target)) failures.push(`${target}: not a docs sitemap page`);
    for (const [from, to] of [
      [page, target],
      [`${page}.md`, `${target}.md`],
    ]) {
      const hop = redirectFor(from);
      if (!hop) failures.push(`${from}: no redirect (expected ${to})`);
      else if (hop.destination !== to)
        failures.push(`${from}: -> ${hop.destination} (expected ${to})`);
      else if (!hop.permanent) failures.push(`${from}: redirect is not permanent`);
      const next = redirectFor(to);
      if (next) failures.push(`${to}: redirects again to ${next.destination}`);
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("old Accelerate pooling links go directly to the current guide", () => {
  const target = "/docs/postgres/database/connection-pooling";
  assert.ok(pages.has(target));
  for (const source of [
    "/docs/guides/database/accelerate/connection-pooling",
    "/docs/v6/accelerate/connection-pooling",
  ]) {
    for (const suffix of ["", ".md"]) {
      assert.deepEqual(redirectFor(source + suffix), {
        destination: target + suffix,
        permanent: true,
      });
      assert.equal(redirectFor(target + suffix), null);
    }
  }
  // The move notice stays reachable at its own address.
  for (const suffix of ["", ".md"]) {
    assert.equal(redirectFor("/docs/accelerate/connection-pooling" + suffix), null);
  }
});

test("moved pages reach their page in one redirect from their /v8 and /next copies", () => {
  // The version-segment wildcards would send these to the old unversioned
  // URL, which redirects again; exact entries above the wildcards prevent it.
  const failures: string[] = [];
  for (const version of ["v8", "next"]) {
    for (const [from, to] of [
      [`/docs/cli/${version}/migration-apply`, "/docs/cli/db-migrate"],
      [`/docs/cli/${version}/migration-apply.md`, "/docs/cli/db-migrate.md"],
      [`/docs/guides/${version}/runtimes/deno`, "/docs/orm/supported-versions#runtimes"],
      [`/docs/guides/${version}/runtimes/deno.md`, "/docs/orm/supported-versions.md#runtimes"],
    ]) {
      const first = hop(from);
      if (!first || first.location !== to || first.status !== 308)
        failures.push(`${from}: ${first ? `${first.status} ${first.location}` : "no redirect"}`);
      else if (hop(to.replace(/#.*$/, ""))) failures.push(`${to}: redirects again`);
    }
  }
  assert.ok(pages.has("/docs/cli/db-migrate"));
  assert.ok(pages.has("/docs/orm/supported-versions"));
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("/guides/upgrade-prisma-orm/v8 is a temporary redirect to the upgrade guide", () => {
  // prisma/orm#31151 links the Prisma 7 CLI's update notice here, and
  // a dedicated v8 page may take the URL later, so a browser must not cache
  // this redirect. The next.config.mjs entry is the only rule for the URL
  // (prisma/web#8889, which would have added a twin to vercel.json, was
  // closed).
  const failures: string[] = [];
  for (const [from, to] of [
    ["/docs/guides/upgrade-prisma-orm/v8", "/docs/guides/upgrade-prisma-orm"],
    ["/docs/guides/upgrade-prisma-orm/v8.md", "/docs/guides/upgrade-prisma-orm.md"],
  ]) {
    const first = hop(from);
    if (!first || first.location !== to || first.status !== 307)
      failures.push(`${from}: ${first ? `${first.status} ${first.location}` : "no redirect"}`);
    else if (hop(to)) failures.push(`${to}: redirects again`);
  }
  assert.ok(pages.has("/docs/guides/upgrade-prisma-orm"));
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("every entry in the Prisma 7 cutover block is permanent and pinned above", () => {
  // Browsers and crawlers cache a permanent redirect, so a destination change
  // here should be a deliberate edit of PRISMA_7_CUTOVER too.
  const block = cutoverBlock();
  assert.doesNotMatch(block, /permanent:\s*false/, "a Prisma 7 cutover entry is temporary");
  const sources = [...block.matchAll(/\bsource:\s*"([^"]+)"/g)].map(([, source]) => source);
  assert.ok(sources.length >= 60, `expected the full cutover block, got ${sources.length} entries`);
  const pinned = Object.keys(PRISMA_7_CUTOVER);
  const unpinned = sources.filter(
    (source) =>
      !pinned.some((from) => getPathMatch(`/docs${source}`, { sensitive: true })(from)) &&
      // The /cli/{migrate,dev,db,console} entries, which redirect-tables.test.ts
      // covers. /cli/dev has only its `:path+` wildcard: the bare URL is the
      // current `dev` page, which the docs-page tests above keep unredirected.
      !/^\/cli\/(?:migrate|dev|db|console)(?:\/|$)/.test(source),
  );
  assert.deepEqual(unpinned, [], `no PRISMA_7_CUTOVER entry exercises: ${unpinned.join(", ")}`);
});

test("the pre-v7 URL of every Prisma 7 page reaches a page in one permanent redirect", () => {
  // Each wildcard in the block maps a prefix onto its /v7 tree, so the old URL
  // of any page there, or of any /v7 URL another entry redirects, must not
  // stop at a /v7 URL that redirects again.
  const wildcards = [
    ...cutoverBlock().matchAll(
      /\bsource:\s*"([^"]+)\/:path\+",\s*destination:\s*"([^"]+)\/:path\+"/g,
    ),
  ].map(([, from, to]) => ({ from: `/docs${from}`, to: `/docs${to}` }));
  assert.ok(wildcards.length >= 7, `expected the cutover wildcards, found ${wildcards.length}`);

  // The HTML rules, so vercel.json's sources lose their `.md` capture.
  const literalSources = loadRequestOrderedTables({ markdown: false }).flatMap((zone) =>
    zone.rules
      .map((rule) => `${zone.base}${rule.source}`)
      .filter((source) => !source.includes(":")),
  );
  const failures: string[] = [];
  let checked = 0;
  for (const { from, to } of wildcards) {
    const targets = [...pages, ...literalSources].filter((url) => url.startsWith(`${to}/`));
    for (const target of new Set(targets)) {
      const old = `${from}${target.slice(to.length)}`;
      const hop = redirectFor(old);
      checked++;
      if (!hop) {
        failures.push(`${old}: no redirect`);
        continue;
      }
      if (!hop.permanent) failures.push(`${old}: redirect is not permanent`);
      if (hop.destination.startsWith("/docs") && !pages.has(hop.destination))
        failures.push(`${old}: -> ${hop.destination}, not a docs sitemap page`);
      const next = redirectFor(hop.destination);
      if (next) failures.push(`${old}: -> ${hop.destination} -> ${next.destination}`);
    }
  }
  assert.ok(checked > 100, `expected the Prisma 7 pages, checked ${checked}`);
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("URL history follows redirects before counting compatibility stubs as pages", async () => {
  const { resolveHistory } = await import("./docs-url-history");
  const sample = { first: "ref", last: "ref", months: 0 };
  const result = resolveHistory(
    new Map([
      ["/docs/postgres/iac/alchemy", sample],
      ["/docs/prisma-orm", sample],
    ]),
  );
  assert.deepEqual(
    result.map(({ status, hops, target }) => [status, hops, target]),
    [
      ["redirect", 1, "/docs/compute/alchemy"],
      ["redirect", 1, "/docs/prisma-postgres/quickstart/prisma-orm"],
    ],
  );
});
