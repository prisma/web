/**
 * No redirect may lead to another redirect. Each address is resolved through
 * the redirect tables in the order a www.prisma.io request meets them, with
 * Next's own path matcher, so pattern rules count as well as literal ones.
 *
 * A literal source is checked as written, and a source that lists its pages,
 * such as `/cli/:page(debug|format)`, with each page in the list. A wildcard such as `/orm/:path+`
 * stands for many addresses, so it is checked with every docs page it can
 * carry: the current pages, and the unversioned address each Prisma ORM 7 page
 * had before it moved under /v7. `/orm/:path+` is also checked with the
 * Prisma ORM 6 pages. A wildcard combined with any other page retired before
 * that move is not covered.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createRedirectResolver,
  isPattern,
  loadRequestOrderedTables,
  toSitePath,
  type Hop,
  type OrderedRule,
  // @ts-expect-error Node's TypeScript test runner requires the explicit extension.
} from "./redirect-tables.ts";
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { parseNextRedirects } from "./fix-internal-links.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8");

const blogZone = {
  file: "apps/blog/next.config.mjs",
  base: "/blog",
  rules: parseNextRedirects(read("apps/blog/next.config.mjs")) as OrderedRule[],
};
const resolve = createRedirectResolver([...loadRequestOrderedTables({ markdown: true }), blogZone]);
const htmlZones = [...loadRequestOrderedTables({ markdown: false }), blogZone];

/** Every redirect a request for `from` goes through, up to a loop guard. */
function hops(from: string): Hop[] {
  const found: Hop[] = [];
  let current: string | null = from;
  while (current !== null && found.length < 10) {
    const hop: Hop | null = resolve(current);
    if (!hop) break;
    found.push(hop);
    current = toSitePath(hop.location);
  }
  return found;
}

/** `from -> a -> b` for each address that takes more than one redirect. */
function chains(addresses: Iterable<string>): string[] {
  const out: string[] = [];
  for (const from of addresses) {
    const found = hops(from);
    // A temporary redirect may change its target or go away, so an address that
    // passes through one keeps following it instead of copying its target.
    if (found.length < 2 || found.some((hop) => hop.status === 307)) continue;
    out.push([from, ...found.map((hop) => hop.location)].join(" -> "));
  }
  return out;
}

const pages = new Set<string>();
const walk = (dir: string, url: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const group = /^\(.*\)$/.test(entry.name);
      walk(path.join(dir, entry.name), group ? url : `${url}/${entry.name}`);
    } else if (entry.name === "index.mdx") pages.add(url);
    else if (entry.name.endsWith(".mdx")) pages.add(`${url}/${entry.name.slice(0, -4)}`);
  }
};
walk(path.join(repoRoot, "apps/docs/content/docs"), "/docs");

/** The address each Prisma ORM 7 page had before it moved under /v7. */
const movedAddresses = new Set(
  [...pages]
    .filter((page) => /\/v7(\/|$)/.test(page))
    .map((page) => page.replace("/v7", ""))
    .filter((address) => !pages.has(address) && resolve(address)),
);
// Old addresses in the "Prisma 7 URL cutover" block that have no /v7 page of
// the same name, such as /orm/prisma-schema.
const docsConfig = read("apps/docs/next.config.mjs");
const cutoverStart = docsConfig.indexOf("── Prisma 7 URL cutover");
const cutover = docsConfig.slice(cutoverStart, docsConfig.indexOf("// ────", cutoverStart));
for (const { source } of parseNextRedirects(`async redirects()${cutover}`))
  if (!isPattern(source) && !/\/v7(\/|$)/.test(source)) movedAddresses.add(`/docs${source}`);

/** The address each Prisma ORM 6 page had before it moved under /v6. */
const olderAddresses = [...pages]
  .filter((page) => page.startsWith("/docs/orm/v6/"))
  .map((page) => page.replace("/v6", ""));

test("the pages and the moved addresses were loaded", () => {
  assert.ok(pages.size > 500, `got ${pages.size} pages`);
  assert.ok(movedAddresses.size > 150, `got ${movedAddresses.size} moved addresses`);
});

test("every literal redirect source reaches its destination in one redirect", () => {
  const sources = htmlZones.flatMap((zone) =>
    zone.rules
      .filter((rule) => !isPattern(rule.source))
      .map((rule) => `${zone.base}${rule.source}`),
  );
  assert.ok(sources.length > 1500, `got ${sources.length} sources`);
  const found = chains(sources);
  assert.deepEqual(found, [], `point these at the final address:\n${found.join("\n")}`);
});

test("every wildcard redirect reaches the page in one redirect, with its .md copy", () => {
  const found: string[] = [];
  let wildcards = 0;
  for (const zone of htmlZones) {
    for (const rule of zone.rules) {
      const source = /^([^:(]*\/):\w+[*+]$/.exec(rule.source);
      const destination = /^(\/[^:(]*\/):\w+[*+]$/.exec(rule.destination);
      if (!source || !destination) continue;
      const from = `${zone.base}${source[1]}`;
      const to = `${zone.base}${destination[1]}`;
      const addresses = [...pages, ...movedAddresses]
        // An address already under the alias would apply it twice.
        .filter((page) => page.startsWith(to) && page.length > to.length && !page.startsWith(from))
        .map((page) => from + page.slice(to.length));
      if (addresses.length > 0) wildcards++;
      found.push(...chains(addresses.flatMap((address) => [address, `${address}.md`])));
    }
  }
  assert.ok(wildcards >= 15, `got ${wildcards} wildcards that carry docs pages`);
  assert.deepEqual(
    found,
    [],
    `add an entry above the wildcard that goes straight to the final address:\n${found.join("\n")}`,
  );
});

/**
 * Every address a source with listed values matches, such as
 * `/orm/reference/:page((?:errors|connection-urls)(?:[.]md)?)`. Returns null
 * for a source that matches endless values (`:slug`, `:path*`, `.*`) or uses
 * other regex syntax.
 */
function listedAddresses(source: string): string[] | null {
  let at = 0;
  const join = (left: string[], right: string[]) => left.flatMap((l) => right.map((r) => l + r));
  const alternatives = (nested: boolean): string[] | null => {
    const all: string[] = [];
    let current = [""];
    while (at < source.length && !(nested && source[at] === ")")) {
      let next: string[] | null;
      const param = nested ? null : /^:\w+\(/.exec(source.slice(at));
      if (nested && source[at] === "|") {
        all.push(...current);
        current = [""];
        at++;
        continue;
      } else if (param || source.startsWith("(?:", at)) {
        at += param ? param[0].length : 3;
        next = alternatives(true);
        at++; // the closing parenthesis
        if (next && source[at] === "?") {
          next = [...next, ""];
          at++;
        }
      } else if (source.startsWith("[.]", at) || source.startsWith("\\.", at)) {
        at += source[at] === "[" ? 3 : 2;
        next = ["."];
      } else {
        next =
          /[\w\-/%&#~@]/.test(source[at]) || (!nested && source[at] === ".") ? [source[at]] : null;
        at++;
      }
      if (!next) return null;
      current = join(current, next);
    }
    return [...all, ...current];
  };
  return alternatives(false);
}

test("listed addresses are read from a source", () => {
  assert.deepEqual(listedAddresses("/:a(x|y/z)/b/:page((?:c|d)(?:[.]md)?)"), [
    "/x/b/c.md",
    "/x/b/c",
    "/x/b/d.md",
    "/x/b/d",
    "/y/z/b/c.md",
    "/y/z/b/c",
    "/y/z/b/d.md",
    "/y/z/b/d",
  ]);
  assert.equal(listedAddresses("/orm/:path+"), null);
  assert.equal(listedAddresses("/tags/:slug"), null);
});

test("every address listed in a redirect source reaches its page in one redirect", () => {
  const addresses = new Set<string>();
  for (const zone of htmlZones) {
    for (const rule of zone.rules) {
      if (!isPattern(rule.source)) continue;
      for (const address of listedAddresses(rule.source) ?? []) {
        const from = zone.base + address;
        addresses.add(from);
        if (!from.endsWith(".md")) addresses.add(`${from}.md`);
      }
    }
  }
  assert.ok(addresses.size > 1500, `got ${addresses.size} addresses`);
  const found = chains(addresses);
  assert.deepEqual(found, [], `point these at the final address:\n${found.join("\n")}`);
});

test("no redirect ends on a docs address without a page", () => {
  const addresses = new Set<string>();
  for (const zone of htmlZones)
    for (const rule of zone.rules)
      for (const address of isPattern(rule.source)
        ? (listedAddresses(rule.source) ?? [])
        : [rule.source])
        addresses.add(zone.base + address);
  for (const address of [...movedAddresses, ...olderAddresses]) {
    addresses.add(address);
    if (address.startsWith("/docs/orm/")) addresses.add(address.slice("/docs".length));
  }
  const dead: string[] = [];
  for (const from of addresses) {
    const last = hops(from).at(-1);
    const to = last && toSitePath(last.location);
    // Files such as /docs/llms/orm.txt have no MDX page.
    if (!to || !/^\/docs(\/|$)/.test(to) || /\.(txt|json|xml|md)$/.test(to)) continue;
    if (!pages.has(to)) dead.push(`${from} -> ${last.location}`);
  }
  assert.deepEqual(dead, [], `these end on a missing page:\n${dead.join("\n")}`);
});

test("the ORM 6 address of a page reaches it in one redirect without the /docs prefix", () => {
  assert.ok(olderAddresses.length > 150, `got ${olderAddresses.length} addresses`);
  const found = chains(
    olderAddresses
      .map((address) => address.replace("/docs/orm/", "/orm/"))
      .flatMap((address) => [address, `${address}.md`]),
  );
  assert.deepEqual(found, [], `add an entry in apps/site/next.config.mjs:\n${found.join("\n")}`);
});

test("retired /dataplatform addresses skip the /data-platform step", () => {
  assert.deepEqual(
    chains(
      htmlZones[1].rules
        .filter((rule) => rule.source.startsWith("/data-platform/") && !isPattern(rule.source))
        .map((rule) => rule.source.replace("/data-platform/", "/dataplatform/")),
    ),
    [],
  );
});
