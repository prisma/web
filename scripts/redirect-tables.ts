/**
 * Loads the repository's redirect tables and states the invariants they must
 * hold. Shared by `scripts/redirect-tables.test.ts`.
 *
 * The tables live in five files across three apps, in two formats, and they
 * compose at runtime: Vercel applies `vercel.json` at the edge, then the
 * Next.js app applies its own `redirects()`. Reasoning about them one file at a
 * time is what let a loop (audit 1.1) and a set of chains (audit 1.2) through,
 * so everything here is normalised to a full www.prisma.io path first.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripMarkdownSuffixes, withMarkdownSuffixes } from "../apps/docs/markdown-redirects.mjs";
// @ts-expect-error Node's TypeScript runner requires the explicit extension.
import { parseNextRedirects } from "./fix-internal-links.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export interface RedirectRule {
  /** Path as served on www.prisma.io, i.e. with the app's basePath applied. */
  source: string;
  destination: string;
  /** Destination exactly as written in the config, without any basePath. */
  rawDestination: string;
  file: string;
}

/** Vercel `redirects` arrays. Their sources already carry any basePath. */
const VERCEL_TABLES = ["apps/site/vercel.json", "apps/docs/vercel.json"];

/** `redirects()` in a Next config; paths are relative to the app's basePath. */
const NEXT_TABLES: Array<[file: string, basePath: string]> = [
  ["apps/site/next.config.mjs", ""],
  ["apps/docs/next.config.mjs", "/docs"],
  ["apps/blog/next.config.mjs", "/blog"],
];

/**
 * The HTML rules of every table. apps/docs/vercel.json writes each rule with
 * its `.md` suffix (apps/docs/markdown-redirects.mjs), so it is stripped here:
 * the checks below compare literal paths.
 */
export function loadRedirectRules(): RedirectRule[] {
  const rules: RedirectRule[] = [];

  for (const file of VERCEL_TABLES) {
    const json = JSON.parse(readFileSync(path.join(repoRoot, file), "utf8")) as {
      redirects?: Array<{ source: string; destination: string }>;
    };
    for (const rule of stripMarkdownSuffixes(json.redirects ?? [])) {
      if (rule.source && rule.destination) {
        rules.push({
          source: rule.source,
          destination: rule.destination,
          rawDestination: rule.destination,
          file,
        });
      }
    }
  }

  for (const [file, basePath] of NEXT_TABLES) {
    for (const rule of parseNextRedirects(readFileSync(path.join(repoRoot, file), "utf8"))) {
      rules.push({
        source: `${basePath}${rule.source}`,
        destination: rule.destination.startsWith("http")
          ? rule.destination
          : `${basePath}${rule.destination}`,
        rawDestination: rule.destination,
        file,
      });
    }
  }

  return rules;
}

export function isPattern(value: string): boolean {
  return value.includes(":") && !value.startsWith("http");
}

/**
 * The www.prisma.io path a source or destination denotes, or `null` when it
 * points at another host and is therefore outside these tables.
 */
export function toSitePath(value: string): string | null {
  let url: URL;
  try {
    url = value.startsWith("http") ? new URL(value) : new URL(`https://www.prisma.io${value}`);
  } catch {
    return null;
  }
  if (url.hostname !== "www.prisma.io" && url.hostname !== "prisma.io") return null;

  const { pathname } = url;
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

/** True when a destination is written with a trailing slash. */
export function hasTrailingSlashDestination(destination: string): boolean {
  const withoutQuery = destination.split(/[?#]/, 1)[0];
  return withoutQuery.length > 1 && withoutQuery.endsWith("/");
}

export interface OrderedRule {
  source: string;
  destination: string;
  permanent: boolean;
}

export interface Zone {
  file: string;
  /** The app's basePath: its rules apply to `base` and paths under `base/` only. */
  base: "" | "/docs";
  /** Sources and destinations as written, relative to `base`. */
  rules: OrderedRule[];
}

function vercelTable(file: string): OrderedRule[] {
  const json = JSON.parse(readFileSync(path.join(repoRoot, file), "utf8")) as {
    redirects?: OrderedRule[];
  };
  return (json.redirects ?? []).map(({ source, destination, permanent }) => ({
    source,
    destination,
    permanent: permanent === true,
  }));
}

function nextTable(file: string): OrderedRule[] {
  return parseNextRedirects(readFileSync(path.join(repoRoot, file), "utf8")) as OrderedRule[];
}

/**
 * The redirect tables in the order a www.prisma.io/docs request meets them:
 * apps/site's vercel.json and next.config.mjs, then apps/docs's vercel.json and
 * next.config.mjs (under basePath /docs). With `markdown: true` the docs
 * tables are as deployed: vercel.json as committed, next.config.mjs through
 * `withMarkdownSuffixes` as at config time. With `markdown: false` they hold
 * the HTML rules only.
 */
export function loadRequestOrderedTables({ markdown }: { markdown: boolean }): Zone[] {
  const docsVercel = vercelTable("apps/docs/vercel.json");
  const docsNext = nextTable("apps/docs/next.config.mjs");
  return [
    { file: "apps/site/vercel.json", base: "", rules: vercelTable("apps/site/vercel.json") },
    { file: "apps/site/next.config.mjs", base: "", rules: nextTable("apps/site/next.config.mjs") },
    {
      file: "apps/docs/vercel.json",
      base: "",
      rules: markdown ? docsVercel : stripMarkdownSuffixes(docsVercel),
    },
    {
      file: "apps/docs/next.config.mjs",
      base: "/docs",
      rules: markdown ? withMarkdownSuffixes(docsNext, { basePath: "/docs" }) : docsNext,
    },
  ];
}

export interface Hop {
  /**
   * Path, the destination's own query (normalised by URLSearchParams) and
   * fragment, with the origin only when the destination is another host.
   */
  location: string;
  status: 307 | 308;
  rule: OrderedRule;
}

/**
 * The first redirect a request for `pathname` gets from `zones`, or null. It
 * uses Next's own path matcher and destination compiler, case-sensitively as
 * Vercel and Next's routes manifest match in production.
 */
export function createRedirectResolver(zones: Zone[]): (pathname: string) => Hop | null {
  const require = createRequire(path.join(repoRoot, "apps/docs/package.json"));
  const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");
  const { prepareDestination } = require("next/dist/shared/lib/router/utils/prepare-destination");
  const compiled = zones.map((zone) => ({
    ...zone,
    matchers: zone.rules.map((rule) => ({
      rule,
      match: getPathMatch(`${zone.base}${rule.source}`, { sensitive: true }),
    })),
  }));

  return (pathname) => {
    for (const zone of compiled) {
      if (zone.base && pathname !== zone.base && !pathname.startsWith(`${zone.base}/`)) continue;
      for (const { rule, match } of zone.matchers) {
        const params = match(pathname);
        if (!params) continue;
        const destination = /^https?:\/\//.test(rule.destination)
          ? rule.destination
          : `${zone.base}${rule.destination}`;
        const { parsedDestination } = prepareDestination({
          appendParamsToQuery: false,
          destination,
          params,
          query: {},
        });
        const origin = parsedDestination.hostname
          ? `${parsedDestination.protocol}//${parsedDestination.hostname}`
          : "";
        const query = new URLSearchParams(parsedDestination.query).toString();
        return {
          location: `${origin}${parsedDestination.pathname}${query && `?${query}`}${parsedDestination.hash ?? ""}`,
          status: rule.permanent ? 308 : 307,
          rule,
        };
      }
    }
    return null;
  };
}
