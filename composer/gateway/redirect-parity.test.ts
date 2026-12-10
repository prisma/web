import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { stringify } from "node:querystring";
import site from "../../apps/site/vercel.json" with { type: "json" };
import docs from "../../apps/docs/vercel.json" with { type: "json" };
import { createProxy } from "@prisma/proxy";
import { vercel, type VercelConfig } from "@prisma/proxy/vercel";
import { gatewaySites } from "./config.ts";
import {
  MARKDOWN_ONLY_SUFFIX,
  stripMarkdownSuffixes,
} from "../../apps/docs/markdown-redirects.mjs";
type Redirect = NonNullable<VercelConfig["redirects"]>[number];

// Compare against the framework's real path/condition/destination compiler,
// rather than deriving expected destinations with the gateway implementation.
const require = createRequire(new URL("../../apps/site/package.json", import.meta.url));
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");
const { prepareDestination } = require("next/dist/shared/lib/router/utils/prepare-destination");

function queryValues(url: URL) {
  return Object.fromEntries(
    [...new Set(url.searchParams.keys())].sort().map((key) => [key, url.searchParams.getAll(key)]),
  );
}

/**
 * A path segment that a parameter's custom pattern accepts, such as
 * `rest-api` for `(rest-api|management-api)` or `[experimental]` for
 * `(?:\[|%5[Bb])experimental(?:\]|%5[Dd])`: the first top-level alternative,
 * with each non-capturing group reduced to its first alternative, each
 * character class to its first character and each escape to its character.
 */
function sampleFor(pattern: string): string {
  const firstAlternative = (text: string) => {
    let depth = 0;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "\\") i++;
      else if (text[i] === "(" || text[i] === "[") depth++;
      else if (text[i] === ")" || text[i] === "]") depth--;
      else if (text[i] === "|" && depth === 0) return text.slice(0, i);
    }
    return text;
  };
  return firstAlternative(pattern)
    .replace(/\(\?:((?:\\.|[^()\\])*)\)/g, (_, group: string) => firstAlternative(group))
    .replace(
      /\\(.)|\[(\\.|[^\]])[^\]]*\]/g,
      (_, escaped?: string, first?: string) => escaped ?? first!.replace(/^\\/, ""),
    );
}

test("every imported Vercel redirect agrees with Next's destination compiler", async () => {
  const fetch = async () => new Response("no redirect");
  const origins = Object.fromEntries(
    ["site", "docs", "blog", "handbook", "eclipse", "test"].map((name) => [
      name,
      `http://${name}.test`,
    ]),
  );
  const aggregateProxy = createProxy(gatewaySites(new URL("../../apps/", import.meta.url), {}), {
    origins,
    fetch,
  });
  const rules: Redirect[] = [...site.redirects, ...docs.redirects];
  const compiled = rules.map((rule) => {
    // These two rules are aliases relative to the docs project's mount; the
    // rest of that table already contains full public paths and destinations.
    const mounted =
      docs.redirects.includes(rule as (typeof docs.redirects)[number]) &&
      !rule.source.startsWith("/docs")
        ? { ...rule, source: `/docs${rule.source}`, destination: `/docs${rule.destination}` }
        : rule;
    return { rule, mounted, matches: getPathMatch(mounted.source) };
  });
  let fragments = 0;
  let markdownForms = 0;
  for (const { rule, mounted, matches } of compiled) {
    // The docs rules also answer their `.md` form (apps/docs/markdown-redirects.mjs).
    // Build the sample from the plain HTML source, then exercise the `.md`
    // form as well wherever the rule answers it; a separate `.md` rule
    // answers only that form.
    const twin = mounted.source.endsWith(MARKDOWN_ONLY_SUFFIX);
    const [plain] = twin
      ? [{ ...mounted, source: mounted.source.slice(0, -MARKDOWN_ONLY_SUFFIX.length) }]
      : stripMarkdownSuffixes([mounted]);
    const pathname = plain.source
      .replace(
        /:([A-Za-z0-9_]+)\(((?:\\.|[^()\\]|\((?:\\.|[^()\\])*\))*)\)/g,
        (_, _name, pattern: string) => sampleFor(pattern),
      )
      .replace(/:([A-Za-z0-9_]+)([*+?]?)/g, (_, name: string, modifier: string) =>
        modifier === "*" || modifier === "+" ? "legacy/nested" : name === "page" ? "2" : "legacy",
      )
      .replace("(fullstack)", "fullstack");
    const forms = twin
      ? [`${pathname}.md`]
      : plain.source !== mounted.source
        ? [pathname, `${pathname}.md`]
        : [pathname];
    markdownForms += forms.filter((form) => form.endsWith(".md")).length;
    for (const [form, query] of forms.flatMap((form) =>
      ["", "?ref=one&ref=two&value=a%2Fb&empty="].map((query) => [form, query] as const),
    )) {
      const url = new URL(`https://web.example${form}${query}`);
      const params = matches(url.pathname);
      if (mounted.source.includes("#")) {
        // Fragments never reach an HTTP server. Preserve these pre-existing
        // rules without pretending they can match browser requests.
        assert.equal(params, false, rule.source);
        const isolated = createProxy(
          [{ name: "test", mount: "/", routing: vercel({ redirects: [mounted] }) }],
          { origins, fetch },
        );
        assert.equal((await isolated(new Request(url))).status, 200, rule.source);
        continue;
      }
      assert.ok(params, `fixture must exercise ${rule.source} with ${form}`);
      const inputQuery = Object.fromEntries(
        [...new Set(url.searchParams.keys())].map((key) => [key, url.searchParams.getAll(key)]),
      );
      const { parsedDestination } = prepareDestination({
        appendParamsToQuery: false,
        destination: mounted.destination,
        params,
        query: inputQuery,
      });
      const expected = new URL(
        `${parsedDestination.pathname}?${stringify(parsedDestination.query)}${parsedDestination.hash ?? ""}`,
        parsedDestination.origin ?? url.origin,
      );
      const isolated = createProxy(
        [{ name: "test", mount: "/", routing: vercel({ redirects: [mounted] }) }],
        { origins, fetch },
      );
      const actual = await isolated(new Request(url));
      assert.ok(actual.headers.get("location"), `gateway must match ${rule.source}`);
      const location = new URL(actual.headers.get("location")!);
      assert.equal(location.origin, expected.origin, rule.source);
      assert.equal(location.pathname, expected.pathname, rule.source);
      assert.equal(location.hash, expected.hash, rule.source);
      assert.deepEqual(queryValues(location), queryValues(expected), rule.source);
      assert.equal(actual.status, rule.statusCode ?? (rule.permanent ? 308 : 307), rule.source);
      // Exercise the complete tables too: overlapping wildcard rules must
      // retain their original first-match precedence.
      const first = compiled.find((candidate) => candidate.matches(url.pathname));
      assert.ok(first);
      const firstDestination = prepareDestination({
        appendParamsToQuery: false,
        destination: first.mounted.destination,
        params: first.matches(url.pathname),
        query: inputQuery,
      }).parsedDestination;
      const expectedFirst = new URL(
        `${firstDestination.pathname}?${stringify(firstDestination.query)}${firstDestination.hash ?? ""}`,
        firstDestination.origin ?? url.origin,
      );
      const aggregate = await aggregateProxy(new Request(url));
      assert.ok(aggregate.headers.get("location"), rule.source);
      const aggregateLocation = new URL(aggregate.headers.get("location")!);
      assert.equal(
        aggregateLocation.origin + aggregateLocation.pathname + aggregateLocation.hash,
        expectedFirst.origin + expectedFirst.pathname + expectedFirst.hash,
        rule.source,
      );
      assert.deepEqual(queryValues(aggregateLocation), queryValues(expectedFirst), rule.source);
      assert.equal(
        aggregate.status,
        first.rule.statusCode ?? (first.rule.permanent ? 308 : 307),
        rule.source,
      );
    }
    if (mounted.source.includes("#")) fragments++;
  }
  console.log(
    `Verified ${rules.length - fragments} reachable Vercel redirect rules (with ${markdownForms} .md forms) and ${fragments} unreachable fragment sources`,
  );
});

test("removed Compute [experimental] endpoint URLs redirect in every bracket spelling", async () => {
  // Crawlers request these URLs with the brackets percent-encoded, in either
  // case, as well as literally. The sample path above uses only the literal
  // form, so check each spelling against Next's matcher and the gateway.
  const origins = Object.fromEntries(
    ["site", "docs", "blog", "handbook", "eclipse", "test"].map((name) => [
      name,
      `http://${name}.test`,
    ]),
  );
  const aggregateProxy = createProxy(gatewaySites(new URL("../../apps/", import.meta.url), {}), {
    origins,
    fetch: async () => new Response("no redirect"),
  });
  const cases: Record<string, string> = {
    "get-branches-by-branch-id": "/docs/compute/branching",
    "post-environment-variables": "/docs/compute/environment-variables",
    "post-compute-services-by-compute-service-id-promote": "/docs/compute/deployments",
  };
  const docsRules = docs.redirects.filter((rule) => rule.source.startsWith("/docs"));
  for (const [endpoint, page] of Object.entries(cases)) {
    for (const section of ["rest-api", "management-api"]) {
      for (const segment of ["[experimental]", "%5Bexperimental%5D", "%5bexperimental%5d"]) {
        for (const suffix of ["", ".md"]) {
          const url = new URL(
            `https://web.example/docs/${section}/endpoints/${segment}/${endpoint}${suffix}`,
          );
          const first = docsRules.find((rule) => getPathMatch(rule.source)(url.pathname));
          assert.ok(first, `Next matches ${url.pathname}`);
          const { parsedDestination } = prepareDestination({
            appendParamsToQuery: false,
            destination: first.destination,
            params: getPathMatch(first.source)(url.pathname),
            query: {},
          });
          assert.equal(parsedDestination.pathname, `${page}${suffix}`, url.pathname);
          assert.equal(first.permanent, true, url.pathname);
          const response = await aggregateProxy(new Request(url));
          assert.equal(response.status, 308, url.pathname);
          assert.equal(
            new URL(response.headers.get("location")!).pathname,
            `${page}${suffix}`,
            url.pathname,
          );
        }
      }
    }
  }
  for (const pathname of [
    "/docs/rest-api/endpoints/%5Bexperimental%5D/get-unknown-endpoint",
    "/docs/rest-api/endpoints/experimental/get-versions",
  ]) {
    assert.equal(
      docsRules.some((rule) => getPathMatch(rule.source)(pathname)),
      false,
      `${pathname} stays unmatched`,
    );
  }
});
