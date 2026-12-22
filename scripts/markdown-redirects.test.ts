/**
 * Every docs page has a Markdown copy at `<url>.md`. A redirected docs URL's
 * `.md` copy has to follow the same redirect, to the destination's `.md` copy:
 * redirects run before the `.md` rewrite, so a source that does not match
 * `.md` leaves `<old>.md` to the Markdown route, which answers 404.
 * apps/docs/markdown-redirects.mjs gives each rule that `.md` form, at config
 * time for next.config.mjs and committed into vercel.json.
 *
 * These tests resolve the deployed tables in request order with Next's own
 * matcher (scripts/redirect-tables.ts), cross-check the docs tables with
 * Vercel's own route converter and Next's own validator, and sweep every
 * fixture URL, redirect source and docs page in both forms.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import fixture from "./retired-docs-redirects.fixture.json" with { type: "json" };
import {
  MARKDOWN_ONLY_SUFFIX,
  MARKDOWN_SUFFIX,
  stripMarkdownSuffixes,
  withMarkdownSuffixes,
} from "../apps/docs/markdown-redirects.mjs";
import {
  createRedirectResolver,
  loadRequestOrderedTables,
  type Hop,
  type OrderedRule,
  type Zone,
  // @ts-expect-error Node's TypeScript test runner requires the explicit extension.
} from "./redirect-tables.ts";
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { parseNextRedirects } from "./fix-internal-links.ts";
import {
  isSelfCanonicalDocsPage,
  redirectedDocsPages,
  // @ts-expect-error Node's TypeScript test runner requires the explicit extension.
} from "../apps/docs/src/lib/sitemap-policy.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextRequire = createRequire(path.join(repoRoot, "apps/docs/package.json"));
const { getPathMatch } = nextRequire("next/dist/shared/lib/router/utils/path-match");
const { checkCustomRoutes } = nextRequire("next/dist/lib/load-custom-routes");
const { getTransformedRoutes } = createRequire(path.join(repoRoot, "packages/proxy/package.json"))(
  "@vercel/routing-utils",
);

const deployed: Zone[] = loadRequestOrderedTables({ markdown: true });
const html: Zone[] = loadRequestOrderedTables({ markdown: false });
const hop = createRedirectResolver(deployed);
const hopHtml = createRedirectResolver(html);

// apps/site's rules are outside this change. Its `/docs/1.:any*/:any2*` rule
// already carries any suffix, `.md` included, to v1.prisma.io.
const siteRules = new Set<OrderedRule>(
  deployed.filter((zone) => zone.file.startsWith("apps/site/")).flatMap((zone) => zone.rules),
);
const answeredBySite = (pathname: string) => {
  const result = hop(pathname);
  return result !== null && siteRules.has(result.rule);
};

const committedDocsVercel: OrderedRule[] = JSON.parse(
  readFileSync(path.join(repoRoot, "apps/docs/vercel.json"), "utf8"),
).redirects;
const rawDocsNext: OrderedRule[] = parseNextRedirects(
  readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8"),
);
const plainDocsVercel = stripMarkdownSuffixes(committedDocsVercel);

/** Every MDX page, noindex pages and compatibility stubs included. */
function docsPages(): Set<string> {
  const contentRoot = path.join(repoRoot, "apps/docs/content/docs");
  const pages = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name.endsWith(".mdx")) {
        const segments = path
          .relative(contentRoot, file)
          .replace(/\.mdx$/, "")
          .split(path.sep)
          .filter((segment) => !(segment.startsWith("(") && segment.endsWith(")")));
        if (segments.at(-1) === "index") segments.pop();
        pages.add(segments.length ? `/docs/${segments.join("/")}` : "/docs");
      }
    }
  };
  walk(contentRoot);
  return pages;
}

const pages = docsPages();
const stubs = [...(redirectedDocsPages as Set<string>)];
const md = (url: string) => (url === "/docs" ? "/docs/index.md" : `${url}.md`);
const isAbsolute = (url: string) => /^[a-z][a-z0-9+.-]*:\/\//i.test(url);
const inDocs = (pathname: string) => pathname === "/docs" || pathname.startsWith("/docs/");

interface Outcome {
  hops: Array<{ status: number; location: string }>;
  final: string;
  status: 200 | 404 | "elsewhere" | "loop";
}

/** Follows redirects the way a client would, from `pathname` to a response. */
function resolve(pathname: string, resolver: (pathname: string) => Hop | null = hop): Outcome {
  const hops: Outcome["hops"] = [];
  const seen = new Set<string>();
  let current = pathname;
  while (true) {
    if (seen.has(current) || hops.length >= 10) return { hops, final: current, status: "loop" };
    seen.add(current);
    if (current.length > 1 && current.endsWith("/")) {
      // Next's own trailing-slash redirect.
      current = current.slice(0, -1);
      hops.push({ status: 308, location: current });
      continue;
    }
    const next = resolver(current);
    if (!next) break;
    hops.push({ status: next.status, location: next.location });
    if (isAbsolute(next.location)) return { hops, final: next.location, status: "elsewhere" };
    current = next.location.split(/[?#]/)[0];
    if (!inDocs(current)) return { hops, final: next.location, status: "elsewhere" };
  }
  const page = current.endsWith(".md")
    ? current === "/docs/index.md"
      ? "/docs"
      : current.slice(0, -".md".length)
    : current;
  return { hops, final: current, status: pages.has(page) ? 200 : 404 };
}

const first = (pathname: string, resolver = hop) => {
  const result = resolver(pathname);
  return result && { status: result.status, location: result.location };
};

// ── Samples ──────────────────────────────────────────────────────────────────

const FILE_EXTENSION = /\.[A-Za-z][A-Za-z0-9]*$/;
const skipSource = (source: string) =>
  source.includes("#") ||
  source.endsWith("/") ||
  FILE_EXTENSION.test(source.split("/").at(-1)!) ||
  !inDocs(source);

/** The index of the parenthesis that closes the one at `open`. */
function closing(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === "[") i = text.indexOf("]", i + 1);
    else if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return i;
  }
  throw new Error(`unbalanced pattern: ${text}`);
}

/**
 * One literal value a custom pattern matches: its first top-level
 * alternative, with optional and repeated parts dropped and each character
 * class reduced to its first character.
 */
function literal(pattern: string): string {
  let alternative = pattern;
  for (let i = 0, depth = 0; i < pattern.length; i++) {
    if (pattern[i] === "\\") i++;
    else if (pattern[i] === "[") i = pattern.indexOf("]", i + 1);
    else if (pattern[i] === "(") depth++;
    else if (pattern[i] === ")") depth--;
    else if (pattern[i] === "|" && depth === 0) {
      alternative = pattern.slice(0, i);
      break;
    }
  }
  let out = "";
  for (let i = 0; i < alternative.length; i++) {
    let atom: string;
    let end = i;
    const char = alternative[i];
    if (char === "\\") atom = alternative[++end];
    else if (char === "[") {
      end = alternative.indexOf("]", i + 1);
      const body = alternative.slice(i + 1, end);
      atom = body[0] === "\\" ? body[1] : body[0];
    } else if (char === "(") {
      end = closing(alternative, i);
      atom = literal(alternative.slice(i + 1, end).replace(/^\?:/, ""));
    } else atom = char === "." ? "x" : char;
    const quantifier = alternative[end + 1];
    if (quantifier === "*" || quantifier === "?" || quantifier === "+") end++;
    if (quantifier !== "*" && quantifier !== "?") out += atom;
    i = end;
  }
  return out;
}

/** A concrete path a pattern source matches. */
function sampleFor(source: string): string {
  let out = "";
  for (let i = 0; i < source.length;) {
    const param = /^:(\w+)/.exec(source.slice(i));
    if (param || source[i] === "(") {
      const name = param?.[1];
      i += param ? param[0].length : 0;
      let value: string;
      if (source[i] === "(") {
        const end = closing(source, i);
        value = literal(source.slice(i + 1, end));
        i = end + 1;
        if (/[*+?]/.test(source[i] ?? "")) i++;
      } else {
        const modifier = /[*+?]/.test(source[i] ?? "") ? source[i++] : "";
        value =
          modifier === "*" || modifier === "+" ? "legacy/nested" : name === "page" ? "2" : "legacy";
      }
      out += value;
    } else out += source[i++];
  }
  return out;
}

const samples = new Map<string, string>();
const addSample = (url: string, kind: string) => {
  if (!samples.has(url)) samples.set(url, kind);
};
for (const from of Object.keys(fixture.redirects)) addSample(from, "fixture");
for (const url of fixture.notFound as string[]) addSample(url, "notFound");

const patternSamples: Array<{ base: string; rule: OrderedRule; sample: string }> = [];
for (const [base, rules] of [
  ["", plainDocsVercel],
  ["/docs", rawDocsNext],
] as const) {
  for (const rule of rules) {
    const source = `${base}${rule.source}`;
    if (skipSource(source)) continue;
    if (!/[:(]/.test(source)) {
      addSample(source, "literal source");
      continue;
    }
    const sample = sampleFor(source);
    patternSamples.push({ base, rule, sample });
    addSample(sample, "pattern source");
    // `/a/:p*` and `/a/:p?` (with or without a pattern) also answer the bare
    // prefix `/a`, so its `.md` form must be answered too.
    const prefix = /^([^:(]*)\/:\w+(?:\([^)]*\))?[*?]$/.exec(source)?.[1];
    if (prefix && inDocs(prefix)) addSample(prefix, "bare prefix");
  }
}
for (const page of pages) addSample(page, stubs.includes(page) ? "stub" : "page");

// The concrete URLs in the behaviour table of the change that introduced this.
const PROBES: Array<
  [url: string, hops: Array<[status: number, location: string]>, end: Outcome["status"]]
> = [
  [
    "/docs/reference/tools-and-interfaces/prisma-client/constructor.md",
    [[308, "/docs/orm/v7/reference/prisma-client-reference.md"]],
    200,
  ],
  [
    "/docs/getting-started/setup-prisma/add-to-existing-project/install-prisma-client-node-mysql.md",
    [[308, "/docs/v7/prisma-orm/add-to-existing-project/mysql.md"]],
    200,
  ],
  ["/docs/tags/alpine.md", [[308, "/docs/guides.md"]], 200],
  [
    "/docs/orm/prisma-client/deployment/traditional.md",
    [[308, "/docs/orm/v6/prisma-client/deployment/traditional.md"]],
    200,
  ],
  [
    "/docs/data-platform/platform-console/support.md",
    [[308, "/docs/console/more/support.md"]],
    200,
  ],
  ["/docs/orm/more/ai-tools/chatgpt.md", [[308, "/docs/ai/tools/chatgpt.md"]], 200],
  [
    "/docs/orm/prisma-client/queries/crud.md",
    [[308, "/docs/orm/v7/prisma-client/queries/crud.md"]],
    200,
  ],
  ["/docs/cli/generate.md", [[308, "/docs/cli/v7/generate.md"]], 200],
  [
    "/docs/prisma-orm/quickstart/prisma-postgres.md",
    [[308, "/docs/prisma-postgres/quickstart/prisma-orm.md"]],
    200,
  ],
  [
    "/docs/orm/prisma-schema/data-model/models.md",
    [[308, "/docs/orm/v7/prisma-schema/data-model/models.md"]],
    200,
  ],
  [
    "/docs/orm/more/troubleshooting/typescript-performance.md",
    [[308, "/docs/orm/v7/more/troubleshooting/typescript-performance.md"]],
    200,
  ],
  ["/docs/about/docs-components.md", [[308, "/docs/guides/making-guides.md#common-patterns"]], 200],
  ["/docs/cli/error-reference/P1001.md", [[307, "/docs/cli/error-reference.md#P1001"]], 200],
  [
    "/docs/management-api/endpoints/projects/get-projects.md",
    [[308, "/docs/rest-api/endpoints/projects/get-projects.md"]],
    200,
  ],
  ["/docs/guide.md", [[308, "/docs/guides.md"]], 200],
  ["/docs/postgres/introduction/backups", [[308, "/docs/postgres/database/backups"]], 200],
  ["/docs/postgres/introduction/backups.md", [[308, "/docs/postgres/database/backups.md"]], 200],
  ["/docs/postgres/introduction/backups/unknown", [], 404],
  ["/docs/orm/reference/errors.md", [[308, "/docs/orm/v7/reference/errors.md"]], 200],
  [
    "/docs/v8/add-to-existing-project.md",
    [[308, "/docs/prisma-orm/add-to-existing-project.md"]],
    404,
  ],
  ["/docs/tags/unknown.md", [[308, "/docs/index.md"]], 200],
  ["/docs/-abc123.md", [[308, "/docs/index.md"]], 200],
  [
    "/docs/prisma-orm/quickstart/postgresql/page/2.md",
    [[308, "/docs/prisma-orm/quickstart/postgresql.md"]],
    200,
  ],
  [
    "/docs/orm/next/overview.md",
    [
      [308, "/docs/orm/overview.md"],
      [308, "/docs/orm/v6/overview/introduction/what-is-prisma.md"],
    ],
    200,
  ],
  [
    "/docs/guides/general-guides/database-workflows/sql-views.md",
    [[308, "https://github.com/prisma/orm/issues/678"]],
    "elsewhere",
  ],
  ["/docs/about/prisma.md", [[308, "/company"]], "elsewhere"],
  ["/docs/1.34/x.md", [[308, "https://v1.prisma.io/docs/1.34/x.md"]], "elsewhere"],
  ["/docs/llm-full.txt.md", [], 404],
  ["/docs/orm/v7/reference/prisma-client-reference.md", [], 200],
  ["/docs/cli/dev/start.md", [[308, "/docs/cli/v7/dev/start.md"]], 200],
  ["/docs/cli/dev.md", [], 200],
  ["/docs/orm/reference.md", [], 200],
  ["/docs/guides/deployment/vercel.md", [], 200],
  ["/docs/guides/v8/deployment/vercel.md", [[308, "/docs/guides/deployment/vercel.md"]], 200],
  ["/docs/about/prisma-docs/whats-new-in-prisma-docs.md", [], 404],
  ["/docs/orm/more/foo-bar.md", [[308, "/docs/orm/v7/more/foo-bar.md"]], 404],
  ["/docs/CLI/generate.md", [], 404],
  // The HTML side: a bare `/a` of `/a/:p*` lands on the page itself.
  ["/docs/guide", [[308, "/docs/guides"]], 200],
  ["/docs/orm/latest", [[308, "/docs/orm"]], 200],
];
for (const [url] of PROBES) addSample(url.replace(/\.md$/, ""), "probe");

// ── Tests ────────────────────────────────────────────────────────────────────

test("the tables, the fixture, the pages and the samples were loaded", (t) => {
  const fixtureSize = Object.keys(fixture.redirects).length;
  assert.ok(fixtureSize > 400, `expected the full fixture, got ${fixtureSize} URLs`);
  assert.ok(pages.size > 700, `expected the docs pages, got ${pages.size}`);
  assert.ok(committedDocsVercel.length > 1000, `docs vercel.json: ${committedDocsVercel.length}`);
  assert.ok(rawDocsNext.length > 200, `docs next.config.mjs: ${rawDocsNext.length}`);
  assert.equal(stubs.length, 2);
  const kinds: Record<string, number> = {};
  for (const kind of samples.values()) kinds[kind] = (kinds[kind] ?? 0) + 1;
  t.diagnostic(`samples: ${JSON.stringify(kinds)}`);
  t.diagnostic(
    `docs vercel.json: ${committedDocsVercel.length} rules, ${plainDocsVercel.length} HTML rules`,
  );
  t.diagnostic(`docs next.config.mjs: ${rawDocsNext.length} rules`);
});

test("every generated pattern sample matches its own rule", () => {
  const misses = patternSamples
    .filter(
      ({ base, rule, sample }) =>
        !getPathMatch(`${base}${rule.source}`, { sensitive: true })(sample),
    )
    .map(({ rule, sample }) => `${rule.source}: ${sample}`);
  assert.deepEqual(misses, [], misses.join("\n"));
});

test("each historical URL's .md copy reaches its page's .md copy in one permanent redirect", () => {
  const failures: string[] = [];
  for (const [from, to] of Object.entries(fixture.redirects as Record<string, string>)) {
    const actual = { md: first(md(from)), html: first(from), destination: first(md(to)) };
    if (!isDeepStrictEqual(actual.md, { status: 308, location: md(to) }))
      failures.push(`${md(from)}: ${JSON.stringify(actual.md)} (expected 308 ${md(to)})`);
    if (!isDeepStrictEqual(actual.html, { status: 308, location: to }))
      failures.push(`${from}: ${JSON.stringify(actual.html)} (expected 308 ${to})`);
    if (actual.destination)
      failures.push(`${md(to)} redirects again: ${JSON.stringify(actual.destination)}`);
    if (!pages.has(to)) failures.push(`${to}: not a docs page`);
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("URLs with no page are not redirected in either form", () => {
  const answered = (fixture.notFound as string[])
    .flatMap((url) => [url, md(url)])
    .filter((url) => hop(url) !== null)
    .map((url) => `${url} -> ${hop(url)!.location}`);
  assert.deepEqual(answered, [], answered.join("\n"));
});

test("no redirect answers a docs page or its .md copy, apart from the compatibility stubs", () => {
  const shadowed = [...pages]
    .filter((page) => !stubs.includes(page))
    .flatMap((page) => [page, md(page)])
    .filter((url) => hop(url) !== null)
    .map((url) => `${url} -> ${hop(url)!.location}`);
  assert.deepEqual(shadowed, [], shadowed.join("\n"));

  for (const stub of stubs) {
    const htmlOutcome = resolve(stub);
    const mdOutcome = resolve(md(stub));
    assert.equal(htmlOutcome.status, 200, `${stub}: ${JSON.stringify(htmlOutcome)}`);
    assert.equal(mdOutcome.final, md(htmlOutcome.final), md(stub));
    assert.equal(mdOutcome.status, 200, md(stub));
  }
});

test("every HTML redirect keeps its destination and status", () => {
  const changed: string[] = [];
  for (const url of samples.keys()) {
    for (const candidate of [url, `${url}/x`, `${url}/x/y`]) {
      const now = first(candidate);
      const before = first(candidate, hopHtml);
      if (!isDeepStrictEqual(now, before))
        changed.push(`${candidate}: ${JSON.stringify(before)} -> ${JSON.stringify(now)}`);
    }
  }
  assert.deepEqual(changed, [], changed.slice(0, 20).join("\n"));
});

test("every sample's .md copy ends where its HTML ends, in the same hops", (t) => {
  const failures: string[] = [];
  const outcomes: Record<string, number> = {};
  const skipped: string[] = [];
  for (const url of samples.keys()) {
    if (answeredBySite(url)) {
      skipped.push(url);
      continue;
    }
    const h = resolve(url);
    const m = resolve(md(url));
    const describe = () => `${url}\n    html: ${JSON.stringify(h)}\n    md:   ${JSON.stringify(m)}`;
    outcomes[String(h.status)] = (outcomes[String(h.status)] ?? 0) + 1;
    if (h.status === "loop" || m.status === "loop") failures.push(`loop: ${describe()}`);
    else if (h.status === 200) {
      if (
        m.final !== md(h.final) ||
        m.status !== 200 ||
        m.hops.length !== h.hops.length ||
        m.hops.some((step, i) => step.status !== h.hops[i].status)
      )
        failures.push(`page: ${describe()}`);
    } else if (h.status === "elsewhere") {
      const elsewhere = m.hops
        .map((step, i) => [step.location, h.hops[i]?.location] as const)
        .filter(([location]) => isAbsolute(location) || !inDocs(location.split("#")[0]));
      if (
        m.status !== "elsewhere" ||
        m.final !== h.final ||
        elsewhere.some(([location, htmlLocation]) => location !== htmlLocation)
      )
        failures.push(`elsewhere: ${describe()}`);
    } else if (m.status !== 404) failures.push(`404: ${describe()}`);
  }
  t.diagnostic(`HTML outcomes over ${samples.size} samples: ${JSON.stringify(outcomes)}`);
  t.diagnostic(`answered by apps/site, not compared: ${skipped.join(", ")}`);
  assert.deepEqual(failures, [], failures.slice(0, 20).join("\n"));
});

// ── Vercel's route converter ─────────────────────────────────────────────────

const relative = (location: string) => {
  const url = new URL(location, "https://www.prisma.io");
  const origin = url.host === "www.prisma.io" ? "" : url.origin;
  const query = url.searchParams.toString();
  return `${origin}${decodeURIComponent(url.pathname)}${query && `?${query}`}${url.hash}`;
};

/**
 * The first hop the docs project's tables give on Vercel, which compiles them
 * with @vercel/routing-utils and fills `$n` from the match (an unmatched group
 * is empty). apps/site's tables are outside this change.
 */
function createVercelResolver(zones: Zone[]) {
  const vercelZones = zones
    .filter((zone) => zone.file.startsWith("apps/docs/"))
    .map((zone) => {
      const redirects = zone.rules.map((rule) => ({
        ...rule,
        source: `${zone.base}${rule.source}`,
        destination: isAbsolute(rule.destination)
          ? rule.destination
          : `${zone.base}${rule.destination}`,
      }));
      const converted = getTransformedRoutes({ redirects });
      assert.equal(converted.error, null, zone.file);
      assert.equal(converted.routes.length, redirects.length, zone.file);
      return {
        base: zone.base,
        routes: converted.routes.map(
          (route: { src: string; status: number; headers: { Location: string } }) => ({
            regex: new RegExp(route.src),
            status: route.status,
            location: route.headers.Location,
          }),
        ),
      };
    });
  return (pathname: string) => {
    for (const zone of vercelZones) {
      if (zone.base && pathname !== zone.base && !pathname.startsWith(`${zone.base}/`)) continue;
      for (const route of zone.routes) {
        const match = route.regex.exec(pathname);
        if (!match) continue;
        const location = route.location
          .replace(/\$(\d+)/g, (_: string, n: string) => match[Number(n)] ?? "")
          .replace(/\$([A-Za-z_]\w*)/g, (_: string, name: string) => match.groups?.[name] ?? "");
        return { status: route.status, location: relative(location) };
      }
    }
    return null;
  };
}

test("Vercel's route converter agrees with the resolver on every sample", (t) => {
  const { error, routes } = getTransformedRoutes({ redirects: committedDocsVercel });
  assert.equal(error, null);
  assert.equal(routes.length, committedDocsVercel.length);

  const vercelHop = createVercelResolver(deployed);
  const disagreements: string[] = [];
  let compared = 0;
  let withQuery = 0;
  for (const url of samples.keys()) {
    for (const candidate of [url, md(url)]) {
      if (answeredBySite(candidate)) continue;
      compared++;
      const expected = first(candidate);
      const actual = vercelHop(candidate);
      const normalised = expected && { ...expected, location: relative(expected.location) };
      if (normalised?.location.includes("?")) withQuery++;
      if (!isDeepStrictEqual(actual, normalised))
        disagreements.push(
          `${candidate}: vercel ${JSON.stringify(actual)}, next ${JSON.stringify(normalised)}`,
        );
    }
  }
  t.diagnostic(`compared ${compared} first hops, ${withQuery} with a query in the destination`);
  // The destination's own query is compared too (GitHub new-issue URLs).
  assert.ok(withQuery > 0, "no sample has a destination with a query");
  assert.deepEqual(disagreements, [], disagreements.slice(0, 20).join("\n"));
});

test("on Vercel, HTML redirects change only by dropping a bare prefix's trailing slash", (t) => {
  // Next's matcher drops an empty `:p*` from `/b/:p*`, so the resolver above
  // cannot see this: on Vercel, `/a` of `/a/:p*` went to `/b/` and then took a
  // trailing-slash redirect. The `:p(/.*|\.md|)` form sends it to `/b` directly.
  const before = createVercelResolver(html);
  const after = createVercelResolver(deployed);
  const bare = new Set<string>();
  for (const [url, kind] of samples) if (kind === "bare prefix") bare.add(url);

  const changed: string[] = [];
  const unexpected: string[] = [];
  for (const url of samples.keys()) {
    for (const candidate of [url, `${url}/x`, `${url}/x/y`]) {
      if (answeredBySite(candidate)) continue;
      const was = before(candidate);
      const now = after(candidate);
      if (isDeepStrictEqual(was, now)) continue;
      const describe = `${candidate}: ${JSON.stringify(was)} -> ${JSON.stringify(now)}`;
      if (
        bare.has(candidate) &&
        was !== null &&
        now !== null &&
        was.status === now.status &&
        was.location === `${now.location}/`
      )
        changed.push(candidate);
      else unexpected.push(describe);
    }
  }
  t.diagnostic(`one hop fewer on Vercel (${changed.length}): ${changed.join(", ")}`);
  assert.deepEqual(unexpected, [], unexpected.slice(0, 20).join("\n"));

  // On main (production, 2026-12-01) each of these gave the destination plus `/`.
  assert.deepEqual(before("/docs/guide"), { status: 308, location: "/docs/guides/" });
  assert.deepEqual(after("/docs/guide"), { status: 308, location: "/docs/guides" });
  assert.deepEqual(after("/docs/next/prisma-postgres"), {
    status: 308,
    location: "/docs/prisma-postgres",
  });
  assert.deepEqual(after("/docs/orm/v8/quickstart"), {
    status: 308,
    location: "/docs/prisma-orm/quickstart",
  });
  // A bare prefix with its own exact rule was never affected.
  assert.deepEqual(before("/docs/orm/latest"), after("/docs/orm/latest"));
  assert.deepEqual(after("/docs/orm/reference/errors"), {
    status: 308,
    location: "/docs/orm/v7/reference/errors",
  });
  assert.deepEqual(before("/docs/orm/reference/errors"), after("/docs/orm/reference/errors"));
});

/** Problems Next's own validator reports for `rules` as docs redirects. */
function nextErrors(rules: OrderedRule[]): string[] {
  const transformed = withMarkdownSuffixes(rules, { basePath: "/docs" }).map((rule) => ({
    ...rule,
    permanent: !!rule.permanent,
  }));
  // checkCustomRoutes reports problems on stderr and exits the process.
  const errors: string[] = [];
  const { exit } = process;
  const { error } = console;
  process.exit = ((code?: number) => {
    throw new Error(`checkCustomRoutes exited with ${code}: ${errors.join("\n")}`);
  }) as typeof process.exit;
  console.error = (...args: unknown[]) => void errors.push(args.join(" "));
  try {
    checkCustomRoutes(transformed, "redirect");
  } finally {
    process.exit = exit;
    console.error = error;
  }
  return errors;
}

test("Next accepts the transformed docs redirects", () => {
  assert.deepEqual(nextErrors(rawDocsNext), []);
});

test("shapes the tables do not use yet: off-site carried tails and a root with a query", () => {
  // Written once for vercel.json (no basePath) and once for next.config.mjs.
  const shapes = (prefix: string, root: string): OrderedRule[] => [
    {
      source: `${prefix}/off/:slug`,
      destination: "https://example.com/help/:slug",
      permanent: true,
    },
    {
      source: `${prefix}/off-any/:path*`,
      destination: "https://example.com/any/:path*",
      permanent: true,
    },
    {
      source: `${prefix}/off-opt/:slug?`,
      destination: "https://example.com/opt/:slug?",
      permanent: false,
    },
    {
      source: `${prefix}/off-id/:id(\\d+)`,
      destination: "https://example.com/id/:id",
      permanent: true,
    },
    { source: `${prefix}/old-root`, destination: `${root}?ref=legacy#intro`, permanent: true },
  ];
  const expected: Array<[url: string, status: number, location: string]> = [
    ["/docs/off/guide.md", 308, "https://example.com/help/guide"],
    ["/docs/off-any/a/b.md", 308, "https://example.com/any/a/b"],
    ["/docs/off-opt/x.md", 307, "https://example.com/opt/x"],
    ["/docs/off-id/12.md", 308, "https://example.com/id/12"],
    ["/docs/old-root.md", 308, "/docs/index.md?ref=legacy#intro"],
  ];
  assert.deepEqual(nextErrors(shapes("", "/")), []);
  for (const zone of [
    { file: "apps/docs/vercel.json", base: "", rules: shapes("/docs", "/docs") },
    { file: "apps/docs/next.config.mjs", base: "/docs", rules: shapes("", "/") },
  ] satisfies Zone[]) {
    const deployedZone = {
      ...zone,
      rules: withMarkdownSuffixes(zone.rules, { basePath: zone.base }),
    };
    const nextHop = createRedirectResolver([deployedZone]);
    const vercelHop = createVercelResolver([deployedZone]);
    for (const [url, status, location] of expected) {
      const fromNext = nextHop(url);
      const actual = fromNext && { status: fromNext.status, location: relative(fromNext.location) };
      assert.deepEqual(actual, { status, location }, `${zone.file}: ${url}`);
      assert.deepEqual(vercelHop(url), actual, `${zone.file}: ${url} on Vercel`);
    }
  }
});

test("the tables follow the convention", () => {
  assert.deepEqual(
    committedDocsVercel,
    withMarkdownSuffixes(stripMarkdownSuffixes(committedDocsVercel), { basePath: "" }),
    "apps/docs/vercel.json is out of date: run `pnpm --filter docs redirects:md`",
  );
  assert.deepEqual(
    stripMarkdownSuffixes(withMarkdownSuffixes(rawDocsNext, { basePath: "/docs" })),
    rawDocsNext,
  );
  const markdownSources = [...plainDocsVercel, ...rawDocsNext]
    .filter((rule) => rule.source.endsWith(".md"))
    .map((rule) => rule.source);
  assert.deepEqual(
    markdownSources,
    [],
    "every redirect already answers its .md form; remove these separate .md rules",
  );
  const reserved = [...plainDocsVercel, ...rawDocsNext]
    .filter((rule) => /:md(?!\w)/.test(rule.source) || /:md(?!\w)/.test(rule.destination))
    .map((rule) => rule.source);
  assert.deepEqual(reserved, [], "the :md parameter is reserved for markdown-redirects.mjs");
  const twins = committedDocsVercel.length - plainDocsVercel.length;
  assert.ok(twins <= 10, `${twins} separate .md rules; the suffix should cover nearly every rule`);
  assert.ok(committedDocsVercel.some((rule) => rule.source.endsWith(MARKDOWN_SUFFIX)));
  assert.ok(committedDocsVercel.some((rule) => rule.source.endsWith(MARKDOWN_ONLY_SUFFIX)));
  // Production matches case-sensitively.
  assert.equal(hop("/docs/CLI/generate.md"), null);
});

test("the named URLs get exactly the expected redirects", () => {
  const failures: string[] = [];
  for (const [url, hops, end] of PROBES) {
    const outcome = resolve(url);
    const actual = {
      hops: outcome.hops.map(({ status, location }) => [status, location]),
      end: outcome.status,
    };
    if (!isDeepStrictEqual(actual, { hops, end }))
      failures.push(
        `${url}: ${JSON.stringify(actual)} (expected ${JSON.stringify({ hops, end })})`,
      );
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

/**
 * Every redirect that answers `page` or its `.md` copy: each deployed table on
 * its own with Next's matcher, so a rule a later table holds is not hidden by
 * an earlier one, and the docs tables as Vercel compiles them.
 */
function redirectsAnswering(page: string, vercelHop = createVercelResolver(deployed)): string[] {
  const answered: string[] = [];
  for (const url of [page, md(page)]) {
    for (const zone of deployed) {
      const result = createRedirectResolver([zone])(url);
      if (result) answered.push(`${url}: ${zone.file} -> ${result.status} ${result.location}`);
    }
    const onVercel = vercelHop(url);
    if (onVercel) answered.push(`${url}: on Vercel -> ${onVercel.status} ${onVercel.location}`);
  }
  return answered;
}

test("the current /cli/dev and /orm/reference pages answer at their own URLs", () => {
  // Older permanent redirects sent both URLs to Prisma 7 pages: /cli/dev to the
  // Prisma 7 `prisma dev` command (an exact entry next to /cli/dev/:path+ in
  // next.config.mjs) and /orm/reference to the Prisma 7 CLI reference
  // (vercel.json). Each URL now holds a current page, so no table may answer
  // it, in either form, with Next's matcher or on Vercel.
  const vercelHop = createVercelResolver(deployed);
  const answered: string[] = [];
  for (const page of ["/docs/cli/dev", "/docs/orm/reference"]) {
    assert.ok(pages.has(page), `${page}: not a docs page`);
    assert.ok(!stubs.includes(page), `${page}: listed as a compatibility stub`);
    answered.push(...redirectsAnswering(page, vercelHop));
  }
  assert.deepEqual(answered, [], answered.join("\n"));

  // The Prisma 7 `prisma dev` subcommands keep their own pages under /cli/v7/dev.
  for (const [from, to] of [
    ["/docs/cli/dev/start", "/docs/cli/v7/dev/start"],
    ["/docs/cli/dev/start.md", "/docs/cli/v7/dev/start.md"],
  ]) {
    assert.deepEqual(resolve(from), {
      hops: [{ status: 308, location: to }],
      final: to,
      status: 200,
    });
    assert.deepEqual(vercelHop(from), { status: 308, location: to }, `${from} on Vercel`);
  }
});

test("the current Vercel deployment guide answers at its own URL and is in the sitemap", () => {
  // A redirect added in #7519, when the URL was a 404, sent
  // /guides/deployment/vercel to /guides/integrations/vercel-deployment, the
  // guide to deploying apps through Vercel's API on behalf of your users. Since
  // #8646 the URL holds the guide to deploying your own Next.js app with Prisma
  // ORM to Vercel, a different topic, so no table may answer it, in either form,
  // with Next's matcher or on Vercel, and the docs sitemap lists it.
  const page = "/docs/guides/deployment/vercel";
  const vercelHop = createVercelResolver(deployed);
  assert.ok(pages.has(page), `${page}: not a docs page`);
  const answered = redirectsAnswering(page, vercelHop);
  assert.deepEqual(answered, [], answered.join("\n"));

  // The filters in apps/docs/src/app/(docs)/sitemap.ts: not a compatibility
  // stub, not noindex, and its own canonical.
  assert.ok(!stubs.includes(page), `${page}: listed as a compatibility stub`);
  const mdx = readFileSync(path.join(repoRoot, "apps/docs/content", `${page}.mdx`), "utf8");
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(mdx)?.[1] ?? "";
  assert.doesNotMatch(frontmatter, /^noindex:\s*true\b/m, `${page}: noindex`);
  const canonical = /^canonical:\s*["']?([^"'\n]*)/m.exec(frontmatter)?.[1];
  assert.ok(
    isSelfCanonicalDocsPage(
      { url: page.slice("/docs".length), data: { canonical } },
      "https://www.prisma.io",
    ),
    `${page}: canonical points at another URL`,
  );

  // Its version aliases reach it in one permanent redirect, in both forms.
  for (const alias of [
    "/docs/guides/v8/deployment/vercel",
    "/docs/guides/next/deployment/vercel",
  ]) {
    for (const [from, to] of [
      [alias, page],
      [md(alias), md(page)],
    ]) {
      assert.deepEqual(
        resolve(from),
        { hops: [{ status: 308, location: to }], final: to, status: 200 },
        from,
      );
      assert.deepEqual(vercelHop(from), { status: 308, location: to }, `${from} on Vercel`);
    }
  }

  // The Vercel app deployment guide keeps its own URL too.
  const integration = "/docs/guides/integrations/vercel-deployment";
  assert.ok(pages.has(integration), `${integration}: not a docs page`);
  assert.deepEqual(redirectsAnswering(integration, vercelHop), []);
});
