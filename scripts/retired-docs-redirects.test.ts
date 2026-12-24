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
      ...["built-in-budgets", "built-in-lints"].flatMap((page) => [
        [`/docs/orm/${version}/middleware/${page}`, "/docs/orm/middleware/how-middleware-works"],
        [
          `/docs/orm/${version}/middleware/${page}.md`,
          "/docs/orm/middleware/how-middleware-works.md",
        ],
      ]),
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

test("an address with the wrong Prisma version reaches the page the unversioned one does", () => {
  const failures: string[] = [];
  for (const [from, unversioned, to] of [
    [
      "/docs/orm/v6/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-6",
      "/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-6",
      "/docs/guides/upgrade-prisma-orm/v6",
    ],
    [
      "/docs/orm/v7/overview/introduction/what-is-prisma",
      "/docs/orm/overview/introduction/what-is-prisma",
      "/docs/orm/v6/overview/introduction/what-is-prisma",
    ],
  ]) {
    assert.ok(pages.has(to), to);
    for (const md of ["", ".md"]) {
      if (hop(`${to}${md}`)) failures.push(`${to}${md}: destination redirects again`);
      for (const source of [from, unversioned]) {
        const first = hop(`${source}${md}`);
        if (!first || first.location !== `${to}${md}` || first.status !== 308)
          failures.push(
            `${source}${md}: ${first ? `${first.status} ${first.location}` : "no redirect"}`,
          );
      }
    }
  }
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

/**
 * Old ORM URLs that land on a Prisma 7 page that does not exist: links and
 * crawlers still request these under /docs/orm/v7/, and the same path without
 * the version (/docs/orm/<path>) used to reach that missing /v7 page through
 * the cutover wildcards. Each entry is the path after /docs/orm/v7/ and the
 * page it now reaches. Both spellings, and their `.md` copies, have to get
 * there in one permanent redirect. `V7_ONLY` marks a path whose unversioned
 * URL already has its own rule (or is a current page), which this list leaves
 * alone. A target may name a section (`#fragment`); the `.md` copy keeps the
 * fragment after the suffix. `prisma-schema/data-model` and
 * `prisma-client/setup-and-configuration/no-rust-engine` keep their own
 * unversioned rules, whose targets were corrected, and get a /v7-only rule
 * here. Some paths are malformed copies of real pages (an HTML-escaped
 * `&quot`, a `|` or an encoded `#` with link text after it, a trailing dot);
 * the percent-encoded spellings of those characters are checked as well.
 */
const V7_ONLY = true;
const MISSING_V7_PAGES: [path: string, target: string, v7Only?: boolean][] = [
  ["more/ai-tools/skills", "/docs/ai/tools/skills"],
  ["more/skills", "/docs/ai/tools/skills"],
  ["prisma-migrate/understanding-prisma-migrate/migrate-resolve", "/docs/cli/v7/migrate/resolve"],
  ["prisma-migrate/workflows/status", "/docs/cli/v7/migrate/status"],
  ["more/upgrades", "/docs/guides/upgrade-prisma-orm"],
  [
    "more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7",
    "/docs/guides/upgrade-prisma-orm/v7",
    V7_ONLY,
  ],
  ["prisma-client/deployment/pnpm-workspaces", "/docs/guides/v7/deployment/pnpm-workspaces"],
  ["guides/nestjs", "/docs/guides/v7/frameworks/nestjs"],
  ["prisma-client/upgrade-to-prisma-8", "/docs/orm/coming-from-prisma-orm-7"],
  ["reference/sql-query-builder", "/docs/orm/reference/sql-query-builder", V7_ONLY],
  ["core-concepts/supported-databases/neon", "/docs/orm/v6/overview/databases/neon"],
  [
    "prisma-client/deployment/serverless",
    "/docs/orm/v6/prisma-client/deployment/serverless",
    V7_ONLY,
  ],
  [
    "prisma-client/queries/case-sensitivity",
    "/docs/orm/v6/prisma-client/queries/case-sensitivity",
    V7_ONLY,
  ],
  ["prisma-client/queries/custom-models&quot", "/docs/orm/v6/prisma-client/queries/custom-models"],
  [
    "prisma-client/setup-and-configuration/no-rust-engine%233-install-the-driver-adapter",
    "/docs/orm/v6/prisma-client/setup-and-configuration/no-rust-engine",
  ],
  [
    "prisma-client/setup-and-configuration/no-rust-engine|Official",
    "/docs/orm/v6/prisma-client/setup-and-configuration/no-rust-engine",
  ],
  [
    "prisma-client/setup-and-configuration/no-rust-engine",
    "/docs/orm/v6/prisma-client/setup-and-configuration/no-rust-engine",
  ],
  [
    "prisma-migrate/workflows/team-development",
    "/docs/orm/v6/prisma-migrate/workflows/team-development",
    V7_ONLY,
  ],
  ["more/under-the-hood/telemetry", "/docs/orm/v6/tools/prisma-cli#telemetry"],
  [
    "core-concepts/supported-databases/supported-databases",
    "/docs/orm/v7/core-concepts/supported-databases",
  ],
  [
    "overview/databases/postgresql",
    "/docs/orm/v7/core-concepts/supported-databases/postgresql",
    V7_ONLY,
  ],
  [
    "prisma-client/setup-and-configuration/databases/postgresql",
    "/docs/orm/v7/core-concepts/supported-databases/postgresql",
  ],
  [
    "prisma-client/special-fields-and-types/native-types/postgresql",
    "/docs/orm/v7/core-concepts/supported-databases/postgresql#type-mappings",
  ],
  [
    "prisma-client/setup-and-configuration/driver-adapters/pg",
    "/docs/orm/v7/core-concepts/supported-databases/postgresql#using-driver-adapters",
  ],
  ["more/help-and-troubleshooting/nuxt-help", "/docs/orm/v7/more/troubleshooting/nuxt"],
  [
    "prisma-migrate/workflows/deploy",
    "/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate",
  ],
  [
    "prisma-migrate/workflows/deploy-to-production",
    "/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate",
  ],
  [
    "prisma-migrate/workflows/deploy-with-prisma-migrate",
    "/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate",
  ],
  [
    "prisma-migrate/workflows/deploying-database-changes",
    "/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate",
  ],
  [
    "prisma-migrate/workflows/deploying-to-production",
    "/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate",
  ],
  [
    "prisma-migrate/workflows/prisma-migrate-in-deployment",
    "/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate",
  ],
  ["prisma-client/deployment", "/docs/orm/v7/prisma-client/deployment/deploy-prisma", V7_ONLY],
  [
    "prisma-client/deployment/edge/deploy-to-cloudflare&quot",
    "/docs/orm/v7/prisma-client/deployment/edge/deploy-to-cloudflare",
  ],
  [
    "prisma-client/observability/open-telemetry",
    "/docs/orm/v7/prisma-client/observability-and-logging/opentelemetry-tracing",
  ],
  [
    "prisma-client/observability/telemetry",
    "/docs/orm/v7/prisma-client/observability-and-logging/opentelemetry-tracing",
  ],
  [
    "prisma-client/performance",
    "/docs/orm/v7/prisma-client/queries/advanced/query-optimization-performance",
  ],
  ["prisma-client/queries/delete-many", "/docs/orm/v7/prisma-client/queries/crud"],
  ["prisma-client/queries", "/docs/orm/v7/prisma-client/queries/crud", V7_ONLY],
  ["prisma-client/queries/retrieving-data", "/docs/orm/v7/prisma-client/queries/crud#read"],
  [
    "prisma-client/special-fields-and-types/connect-or-create",
    "/docs/orm/v7/prisma-client/queries/relation-queries",
  ],
  ["prisma-schema/relations/eager-loading", "/docs/orm/v7/prisma-client/queries/relation-queries"],
  [
    "prisma-client/queries/interactive-transactions",
    "/docs/orm/v7/prisma-client/queries/transactions",
  ],
  [
    "prisma-orm/setup-and-configuration/databases-connections",
    "/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections",
  ],
  [
    "more/connection-management",
    "/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management",
  ],
  [
    "prisma-client/setup-and-configuration/databases/pgbouncer",
    "/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer",
  ],
  ["prisma-client/setup", "/docs/orm/v7/prisma-client/setup-and-configuration/introduction"],
  [
    "prisma-client/setup-and-configuration",
    "/docs/orm/v7/prisma-client/setup-and-configuration/introduction",
    V7_ONLY,
  ],
  [
    "prisma-client/special-fields-and-types/decimal-and-floating-point-numbers",
    "/docs/orm/v7/prisma-client/special-fields-and-types",
  ],
  [
    "prisma-client/special-fields-and-types/working-with-bigint",
    "/docs/orm/v7/prisma-client/special-fields-and-types",
  ],
  [
    "prisma-client/special-fields-and-types/working-with-decimal",
    "/docs/orm/v7/prisma-client/special-fields-and-types",
  ],
  [
    "prisma-client/special-fields-and-functions/null-and-undefined",
    "/docs/orm/v7/prisma-client/special-fields-and-types/null-and-undefined",
  ],
  [
    "prisma-client/special-fields-and-operations/null-and-undefined",
    "/docs/orm/v7/prisma-client/special-fields-and-types/null-and-undefined",
  ],
  [
    "prisma-client/special-fields-and-types/working-with-null-and-undefined",
    "/docs/orm/v7/prisma-client/special-fields-and-types/null-and-undefined",
  ],
  [
    "prisma-schema/data-model/json-fields",
    "/docs/orm/v7/prisma-client/special-fields-and-types/working-with-json-fields",
  ],
  ["prisma-client/testing.", "/docs/orm/v7/prisma-client/testing/unit-testing"],
  [
    "prisma-client/queries/raw-database-access/prisma-sql",
    "/docs/orm/v7/prisma-client/using-raw-sql",
  ],
  ["prisma-client/queries/raw-sql", "/docs/orm/v7/prisma-client/using-raw-sql"],
  ["prisma-client/when-can-i-use-raw-sql", "/docs/orm/v7/prisma-client/using-raw-sql"],
  [
    "prisma-client/queries/raw-queries-access-the-database/raw-queries",
    "/docs/orm/v7/prisma-client/using-raw-sql/raw-queries",
  ],
  [
    "prisma-client/using-raw-sql/typedsql&quot",
    "/docs/orm/v7/prisma-client/using-raw-sql/typedsql",
  ],
  ["prisma-migrate/overview", "/docs/orm/v7/prisma-migrate"],
  [
    "prisma-migrate/understanding-prisma-migrate/about-prisma-migrate",
    "/docs/orm/v7/prisma-migrate",
  ],
  [
    "prisma-migrate/understanding-prisma-migrate/what-is-prisma-migrate",
    "/docs/orm/v7/prisma-migrate",
  ],
  ["prisma-schema/data-model/using-prisma-with-atlas", "/docs/orm/v7/prisma-migrate"],
  ["prisma-migrate/migrate-basics", "/docs/orm/v7/prisma-migrate/getting-started"],
  ["prisma-migrate/workflows/adding-migrations", "/docs/orm/v7/prisma-migrate/getting-started"],
  [
    "prisma-migrate/understanding-prisma-migrate/how-it-works",
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/mental-model",
  ],
  [
    "prisma-migrate/workflows/how-migrations-work",
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/mental-model",
  ],
  [
    "prisma-migrate/understanding-prisma-migrate",
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/mental-model",
    V7_ONLY,
  ],
  [
    "prisma-migrate/understanding-prisma-migrate/migration-histories&quot",
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/migration-histories",
  ],
  [
    "prisma-migrate/workflows/sql-migration-files",
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/migration-histories",
  ],
  [
    "prisma-migrate/understand-prisma-migrate/shadow-database",
    "/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database",
  ],
  [
    "prisma-migrate/workflows/developing-with-prisma-migrate",
    "/docs/orm/v7/prisma-migrate/workflows/development-and-production",
  ],
  [
    "prisma-migrate/workflows/production-and-testing-environments",
    "/docs/orm/v7/prisma-migrate/workflows/development-and-production",
  ],
  [
    "prisma-migrate/workflows/using-prisma-migrate-in-production",
    "/docs/orm/v7/prisma-migrate/workflows/development-and-production",
  ],
  [
    "prisma-migrate/workflows",
    "/docs/orm/v7/prisma-migrate/workflows/development-and-production",
    V7_ONLY,
  ],
  [
    "prisma-migrate/workflows/applying-migrations",
    "/docs/orm/v7/prisma-migrate/workflows/development-and-production",
  ],
  [
    "prisma-schema/data-model/native-database-types",
    "/docs/orm/v7/prisma-migrate/workflows/native-database-types",
  ],
  [
    "prisma-schema/data-model/native-types",
    "/docs/orm/v7/prisma-migrate/workflows/native-database-types",
  ],
  ["prisma-migrate/troubleshooting", "/docs/orm/v7/prisma-migrate/workflows/troubleshooting"],
  [
    "prisma-migrate/workflows/troubleshooting-development",
    "/docs/orm/v7/prisma-migrate/workflows/troubleshooting",
  ],
  ["prisma-schema/data-model/enums", "/docs/orm/v7/prisma-schema/data-model/models"],
  ["prisma-schema/data-model/scalars", "/docs/orm/v7/prisma-schema/data-model/models"],
  ["prisma-schema/data-model", "/docs/orm/v7/prisma-schema/data-model/models"],
  ["prisma-migrate/workflows/enums", "/docs/orm/v7/prisma-schema/data-model/models#defining-enums"],
  [
    "prisma-client/setup-and-configuration/introspection",
    "/docs/orm/v7/prisma-schema/introspection",
  ],
  ["prisma-schema/overview/introspection", "/docs/orm/v7/prisma-schema/introspection"],
  ["prisma-schema/overview&quot", "/docs/orm/v7/prisma-schema/overview"],
  ["prisma-schema/overview/getting-started", "/docs/orm/v7/prisma-schema/overview"],
  [
    "prisma-schema/overview/location%23multi-file-prisma-schema",
    "/docs/orm/v7/prisma-schema/overview/location",
  ],
  ["prisma-client/error-reference", "/docs/orm/v7/reference/error-reference"],
  ["reference/prisma-cli-reference&", "/docs/orm/v7/reference/prisma-cli-reference"],
  ["prisma-client/reference/client-reference", "/docs/orm/v7/reference/prisma-client-reference"],
  [
    "prisma-client/reference/prisma-client-reference",
    "/docs/orm/v7/reference/prisma-client-reference",
  ],
  [
    "reference/prisma-schema-reference%23model-field-scalar-types",
    "/docs/orm/v7/reference/prisma-schema-reference",
  ],
  ["more/ai-tools/agent-enrollment", "/docs/prisma-compute/agent-enrollment"],
  [
    "getting-started/prisma-orm/add-to-existing-project/postgresql",
    "/docs/v7/prisma-orm/add-to-existing-project/postgresql",
  ],
  ["getting-started/quickstart/postgresql", "/docs/v7/prisma-orm/quickstart/postgresql"],
  [
    "getting-started/setup-prisma/start-from-scratch/relational-databases-typescript-postgresql",
    "/docs/v7/prisma-orm/quickstart/postgresql",
  ],
  ["prisma-orm/quickstart/postgresql", "/docs/v7/prisma-orm/quickstart/postgresql"],
  ["getting-started/quickstart-prismaPostgres", "/docs/v7/prisma-postgres/quickstart/prisma-orm"],
  ["getting-started/quickstart/prisma-orm", "/docs/v7/prisma-postgres/quickstart/prisma-orm"],
];

/** The spellings a crawler may send for one path: `&` and `|` literal or encoded. */
function spellings(pathname: string): string[] {
  const variants = new Set([pathname]);
  if (pathname.includes("&")) variants.add(pathname.replaceAll("&", "%26"));
  if (pathname.includes("|")) {
    variants.add(pathname.replaceAll("|", "%7C"));
    variants.add(pathname.replaceAll("|", "%7c"));
  }
  return [...variants];
}

test("old ORM URLs that land on a missing /v7 page reach a page in one permanent redirect", () => {
  assert.equal(MISSING_V7_PAGES.length, 102);
  const failures: string[] = [];
  for (const [path, target, v7Only] of MISSING_V7_PAGES) {
    const [page, fragment] = target.split("#");
    if (!pages.has(page)) failures.push(`${page}: not a docs sitemap page`);
    const sources = [`/docs/orm/v7/${path}`, ...(v7Only ? [] : [`/docs/orm/${path}`])];
    for (const source of sources.flatMap(spellings)) {
      for (const suffix of ["", ".md"]) {
        const from = source + suffix;
        const to = page + suffix + (fragment ? `#${fragment}` : "");
        const first = hop(from);
        if (!first || first.location !== to || first.status !== 308)
          failures.push(`${from}: ${first ? `${first.status} ${first.location}` : "no redirect"}`);
        else if (hop(page + suffix)) failures.push(`${page + suffix}: redirects again`);
      }
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("truncated, made-up and ambiguous /v7 paths with no single matching page are not redirected", () => {
  const answered = [
    "prisma-client/setup-and-configurat",
    "prisma-migrate/wo",
    "prisma-schema/ove",
    "prisma-client/queries/filteri...",
    "prisma-migrate/workflows/gene...",
    "prisma-schema/data-model/unsupported-dat",
    "more/authentication",
    "more/help-and-troubleshooting/help-articles/prisma-nuked-on-ci",
    "prisma-client/queries/complex-queries",
    "more/under-the-hood/cli",
    "prisma-client/telemetry",
    "prisma-migrate/workflows/breaking-changes",
    "prisma-client/deployment/monorepo",
    "prisma-client/setup-and-configuration/prisma-orm-in-monorepos",
    "more/help-and-troubleshooting/help-articles/cockroachdb",
    "reference",
  ]
    .map((path) => `/docs/orm/v7/${path}`)
    .filter((url) => redirectFor(url) !== null);
  assert.deepEqual(answered, []);
});

test("the old data model URL reaches the Models page, not a referential-actions edge case", () => {
  for (const from of [
    "/docs/concepts/components/prisma-schema/data-model",
    "/docs/orm/prisma-schema/data-model",
  ]) {
    for (const suffix of ["", ".md"]) {
      assert.deepEqual(redirectFor(from + suffix), {
        destination: `/docs/orm/v7/prisma-schema/data-model/models${suffix}`,
        permanent: true,
      });
    }
  }
});

test("mistyped, retired and hidden docs URLs reach a current page, with their .md copies", () => {
  const connecting = "/docs/postgres/database/connecting-to-your-database";
  const cases: Array<[from: string, to: string, permanent: boolean]> = [
    [`/docs${connecting}`, connecting, true],
    ["/docs/docs/accelerate", "/docs/accelerate", true],
    ["/docs/accelerate/troubleshooting", "/docs/accelerate", true],
    ["/docs/postgres/integrations/northflank", connecting, true],
    // Temporary while the ParadeDB page is hidden (TODO(paradedb-hidden)).
    ["/docs/orm/extensions/paradedb", "/docs/orm/extensions", false],
    ...[
      "cockroachdb",
      "mongodb",
      "mysql",
      "planetscale",
      "postgresql",
      "prisma-postgres",
      "sql-server",
      "sqlite",
    ].map((name): [string, string, boolean] => [
      `/docs/v7/getting-started/prisma-orm/quickstart/${name}`,
      `/docs/v7/prisma-orm/quickstart/${name}`,
      true,
    ]),
  ];
  for (const [from, to, permanent] of cases) {
    assert.ok(pages.has(to), `${to} is a docs page`);
    for (const suffix of ["", ".md"]) {
      assert.deepEqual(redirectFor(from + suffix), { destination: to + suffix, permanent });
      assert.equal(redirectFor(to + suffix), null);
    }
  }
  assert.equal(redirectFor("/docs/v7/getting-started/prisma-orm/quickstart/oracle"), null);
});

test("ORM docs URLs without the /docs prefix reach their page", () => {
  const cases: Array<[from: string, to: string]> = [
    ["/orm/prisma-schema/data-model/models", "/docs/orm/v7/prisma-schema/data-model/models"],
    ["/orm/reference/prisma-cli-reference", "/docs/orm/v7/reference/prisma-cli-reference"],
    [
      "/orm/overview/databases/sql-server",
      "/docs/orm/v7/core-concepts/supported-databases/sql-server",
    ],
    ["/orm/reference/migration-api", "/docs/orm/reference/migration-api"],
    ["/orm/v6/overview/databases/sqlite", "/docs/orm/v6/overview/databases/sqlite"],
  ];
  for (const [from, to] of cases) {
    assert.ok(pages.has(to), `${to} is a docs page`);
    for (const suffix of ["", ".md"]) {
      assert.deepEqual(redirectFor(from + suffix), { destination: to + suffix, permanent: true });
      assert.equal(redirectFor(to + suffix), null);
    }
  }
  assert.equal(redirectFor("/orm"), null, "the /orm product page is not redirected");
  assert.equal(redirectFor("/extensions/paradedb"), null, "ParadeDB's listing opens");
});
