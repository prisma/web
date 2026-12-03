/**
 * Invariants for the repository's redirect tables (audit findings 1.1 and 1.2).
 *
 * These are cheap properties that a human reading one file at a time cannot
 * check, because the tables compose across five files and two products: Vercel
 * applies `vercel.json` at the edge, then the Next.js app applies its own
 * `redirects()` on top, and a destination written in one file is frequently a
 * source in another.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  hasTrailingSlashDestination,
  isPattern,
  loadRedirectRules,
  toSitePath,
  // @ts-expect-error Node's TypeScript test runner requires the explicit extension.
} from "./redirect-tables.ts";
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { applyRules, parseNextRedirects } from "./fix-internal-links.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rules = loadRedirectRules();

/** Every literal (non-pattern) source, as a www.prisma.io path. */
function literalSources() {
  const map = new Map<string, (typeof rules)[number]>();
  for (const rule of rules) {
    if (isPattern(rule.source)) continue;
    const source = toSitePath(rule.source);
    if (source && !map.has(source)) map.set(source, rule);
  }
  return map;
}

test("the tables were actually loaded", () => {
  // Guards against a parser change silently reducing this suite to a no-op.
  assert.ok(rules.length > 1000, `expected the full tables, got ${rules.length} rules`);
});

test("no redirect points at its own source (no loops)", () => {
  const loops = rules
    .filter((rule) => {
      const source = toSitePath(rule.source);
      const destination = toSitePath(rule.destination);
      return source !== null && destination !== null && source.toLowerCase() === destination.toLowerCase();
    })
    .map((rule) => `${rule.file}: ${rule.source} -> ${rule.rawDestination}`);

  assert.deepEqual(
    loops,
    [],
    `Vercel matches redirect sources case-sensitively (/docs/CLI/generate is a 404), but \`next start\` matches them case-insensitively, so there a rule that differs from its own destination only in case redirects forever:\n${loops.join("\n")}`,
  );
});

test("no destination is itself the source of another redirect (no chains)", () => {
  const sources = literalSources();

  const chains = rules
    .filter((rule) => {
      if (isPattern(rule.destination)) return false;
      const source = toSitePath(rule.source);
      const destination = toSitePath(rule.destination);
      if (destination === null) return false; // another host: terminal here
      if (source !== null && source.toLowerCase() === destination.toLowerCase()) return false;

      const next = sources.get(destination);
      if (!next) return false;
      // A rule whose source equals its destination is a no-op, not a hop.
      return toSitePath(next.source) !== toSitePath(next.destination);
    })
    .map((rule) => {
      const next = sources.get(toSitePath(rule.destination)!)!;
      return `${rule.file}: ${rule.source} -> ${rule.rawDestination} -> (${next.file}) ${next.rawDestination}`;
    });

  assert.deepEqual(
    chains,
    [],
    `each of these costs the crawler an extra round trip; point them at the final destination:\n${chains.join("\n")}`,
  );
});

test("no same-site destination ends in a slash", () => {
  // A trailing slash earns a second 308 from Next.js' own normalisation.
  // External destinations are left alone: the slash is part of their canonical
  // URL and we do not control the other host's normalisation.
  const offenders = rules
    .filter((rule) => toSitePath(rule.destination) !== null && hasTrailingSlashDestination(rule.rawDestination))
    .map((rule) => `${rule.file}: ${rule.source} -> ${rule.rawDestination}`);

  assert.deepEqual(offenders, [], offenders.join("\n"));
});

test("every /cli/* wildcard has an exact entry for its bare prefix, or the prefix is a current page", () => {
  // `:path*` matches the empty string, so `/cli/migrate` used to land on
  // `/cli/v7/migrate/` and pick up a trailing-slash redirect. `:path+` fixes
  // that but stops answering the bare prefix, so an exact entry must cover it.
  // `/cli/dev` is the exception: it is the current `dev` page (the Prisma
  // Composer command), so only its sub-paths go to the Prisma 7 command, and
  // no rule may answer the page itself.
  const docsConfig = readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8");
  const docsRules = parseNextRedirects(docsConfig) as Array<{ source: string; destination: string }>;
  const exact = new Set(docsRules.filter((rule) => !isPattern(rule.source)).map((rule) => rule.source));

  const wildcards = docsRules.filter((rule) => /^\/cli\/[^:]+\/:path[*+]$/.test(rule.source));
  assert.ok(wildcards.length >= 4, `expected the /cli/* wildcards, found ${wildcards.length}`);

  const prefixes = wildcards.map((rule) => rule.source.replace(/\/:path[*+]$/, ""));
  const currentPages = prefixes.filter(
    (prefix) => !exact.has(prefix) && docsPageExists(`/docs${prefix}`),
  );
  assert.deepEqual(currentPages, ["/cli/dev"], "bare /cli/* prefixes that are current pages");

  const ordered = rules.map((rule) => ({ ...rule, prefix: "" }));
  const shadowed = currentPages
    .map((prefix) => [prefix, applyRules(`/docs${prefix}`, ordered)] as const)
    .filter(([, destination]) => destination !== null)
    .map(([prefix, destination]) => `/docs${prefix} -> ${destination}`);
  assert.deepEqual(shadowed, [], `a redirect hides these current pages: ${shadowed.join(", ")}`);

  const missing = prefixes.filter((prefix) => !exact.has(prefix) && !currentPages.includes(prefix));
  assert.deepEqual(missing, [], `no exact redirect answers these bare prefixes: ${missing.join(", ")}`);
});

test("the /cli/* wildcards require at least one segment", () => {
  const docsConfig = readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8");
  const docsRules = parseNextRedirects(docsConfig) as Array<{ source: string; destination: string }>;

  const greedy = docsRules
    .filter((rule) => /^\/cli\/[^:]+\/:path\*$/.test(rule.source))
    .map((rule) => rule.source);

  assert.deepEqual(
    greedy,
    [],
    `:path* also matches the empty string and appends a trailing slash; use :path+ with an exact entry alongside it: ${greedy.join(", ")}`,
  );
});

/**
 * Docs URLs that moved or were renamed and kept getting requests after they
 * started to 404, with the page each one now answers with. Each must reach
 * that page in exactly one redirect, ahead of the section wildcards that used
 * to send them to a missing page.
 */
const MOVED_DOCS_PAGES: Array<[from: string, to: string]> = [
  ...(
    [
      ["connections/delete-connections", "connections/delete-connections-by-id"],
      ["databases-connections/delete-connections", "connections/delete-connections-by-id"],
      [
        "databases-connections/get-databases-id-connections",
        "databases-connections/get-databases-by-database-id-connections",
      ],
      [
        "databases-connections/post-databases-id-connections",
        "databases-connections/post-databases-by-database-id-connections",
      ],
      [
        "database-backups/get-databases-id-backups",
        "database-backups/get-databases-by-database-id-backups",
      ],
      [
        "database-usage/get-databases-id-usage",
        "database-usage/get-databases-by-database-id-usage",
      ],
      ["databases/delete-databases-id", "databases/delete-databases-by-database-id"],
      ["databases/get-databases-id", "databases/get-databases-by-database-id"],
      ["databases/patch-databases-id", "databases/patch-databases-by-database-id"],
      ["databases/get-projects-id-databases", "databases/get-projects-by-project-id-databases"],
      ["databases/post-projects-id-databases", "databases/post-projects-by-project-id-databases"],
      ["integrations/delete-integrations", "integrations/delete-integrations-by-id"],
      [
        "integrations/delete-workspaces-id-integrations-id",
        "integrations/delete-workspaces-by-workspace-id-integrations-by-client-id",
      ],
      [
        "integrations/get-workspaces-id-integrations",
        "integrations/get-workspaces-by-workspace-id-integrations",
      ],
      ["projects/delete-projects", "projects/delete-projects-by-id"],
      ["projects/patch-projects", "projects/patch-projects-by-id"],
      ["projects/post-projects-transfer", "projects/post-projects-by-id-transfer"],
    ] as const
  ).flatMap(([oldSlug, newSlug]): Array<[string, string]> => [
    [`/docs/management-api/endpoints/${oldSlug}`, `/docs/rest-api/endpoints/${newSlug}`],
    [`/docs/rest-api/endpoints/${oldSlug}`, `/docs/rest-api/endpoints/${newSlug}`],
  ]),
  ["/docs/postgres/extensions", "/docs/postgres/database/postgres-extensions"],
  ["/docs/cli/mcp", "/docs/ai/tools/mcp-server"],
  ["/docs/ai/tools/server", "/docs/ai/tools/mcp-server"],
  ["/docs/quickstart", "/docs/getting-started"],
  ["/docs/prisma-postgres", "/docs/postgres"],
  ["/docs/console/features/api-keys", "/docs/postgres/database/connecting-to-your-database"],
  ["/docs/orm/more/upgrades/to-v7", "/docs/guides/upgrade-prisma-orm/v7"],
  ["/docs/orm/v7/more/upgrades/to-v7", "/docs/guides/upgrade-prisma-orm/v7"],
  [
    "/docs/orm/v7/core-concepts/supported-databases/cockroachdb",
    "/docs/v7/prisma-orm/quickstart/cockroachdb",
  ],
  ["/docs/orm/v7/overview/databases/planetscale", "/docs/orm/v6/overview/databases/planetscale"],
  ["/postgres/npx-create-db", "/docs/postgres/npx-create-db"],
  ["/composer", "/docs/composer"],
];

/** True when a /docs URL is backed by an MDX page in apps/docs/content/docs. */
function docsPageExists(url: string): boolean {
  const slug = url.replace(/^\/docs\/?/, "");
  const contentRoot = path.join(repoRoot, "apps/docs/content/docs");
  return [slug, path.join("(index)", slug)].some(
    (base) =>
      existsSync(path.join(contentRoot, `${base}.mdx`)) ||
      existsSync(path.join(contentRoot, base, "index.mdx")),
  );
}

test("moved docs pages reach their current page in one redirect", () => {
  // The tables in the order they apply: vercel.json at the edge, then each
  // app's redirects(), first match wins. Paths already carry their basePath.
  const ordered = rules.map((rule) => ({ ...rule, prefix: "" }));

  const problems: string[] = [];
  for (const [from, to] of MOVED_DOCS_PAGES) {
    const first = applyRules(from, ordered);
    if (first !== to) {
      problems.push(`${from}: first redirect goes to ${first ?? "nothing"}, expected ${to}`);
      continue;
    }
    const next = applyRules(to, ordered);
    if (next !== null) problems.push(`${from}: ${to} redirects again, to ${next}`);
    if (!docsPageExists(to)) problems.push(`${from}: no docs page backs ${to}`);
  }

  assert.deepEqual(problems, [], problems.join("\n"));
});
