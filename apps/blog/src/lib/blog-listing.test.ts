import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import {
  buildListingHref,
  getPageSlice,
  getPaginationParams,
  getPaginationSequence,
  getTotalPages,
  isComparisonPost,
  isRoutableTag,
  PAGE_SIZE,
  parsePageParam,
} from "./blog-listing";

/** `n` stand-in items, so a slice can be identified by its contents. */
function items(n: number): string[] {
  return Array.from({ length: n }, (_, index) => `post-${index}`);
}

test("page 1 spends its first slots on the featured cards", () => {
  const slice = getPageSlice(items(30), 1, 3);

  assert.deepEqual(slice.featured, ["post-0", "post-1", "post-2"]);
  assert.equal(slice.posts.length, PAGE_SIZE - 3);
  assert.deepEqual(slice.posts[0], "post-3");
  assert.deepEqual(slice.posts.at(-1), `post-${PAGE_SIZE - 1}`);
});

test("page 2 picks up exactly where page 1 stopped", () => {
  const all = items(30);
  const first = getPageSlice(all, 1, 3);
  const second = getPageSlice(all, 2, 3);

  assert.deepEqual(second.featured, []);
  assert.equal(second.posts.length, PAGE_SIZE);
  assert.equal(second.posts[0], `post-${PAGE_SIZE}`);

  // No post is dropped between the two pages and none is shown twice.
  const shown = [...first.featured, ...first.posts, ...second.posts];
  assert.deepEqual(shown, all.slice(0, PAGE_SIZE * 2));
});

test("a listing without a featured card fills the whole page", () => {
  const slice = getPageSlice(items(30), 1);

  assert.deepEqual(slice.featured, []);
  assert.deepEqual(slice.posts, items(30).slice(0, PAGE_SIZE));
});

test("the last page holds the remainder", () => {
  const all = items(30);
  const total = getTotalPages(all.length);

  assert.equal(total, 3);
  assert.deepEqual(getPageSlice(all, total).posts, all.slice(24));
});

test("page counts round up and never drop below one", () => {
  assert.equal(getTotalPages(0), 1);
  assert.equal(getTotalPages(1), 1);
  assert.equal(getTotalPages(PAGE_SIZE), 1);
  assert.equal(getTotalPages(PAGE_SIZE + 1), 2);
  assert.equal(getTotalPages(298), 25);
});

test("listing hrefs carry the basePath and keep page 1 at the bare URL", () => {
  assert.equal(buildListingHref(undefined, 1), "/blog");
  assert.equal(buildListingHref(undefined, 2), "/blog/page/2");
  assert.equal(buildListingHref(undefined, 25), "/blog/page/25");
  assert.equal(buildListingHref("orm", 1), "/blog/tag/orm");
  assert.equal(buildListingHref("orm", 3), "/blog/tag/orm/page/3");
  // `show-all` is the "no filter" sentinel, not a tag.
  assert.equal(buildListingHref("show-all", 1), "/blog");
  assert.equal(buildListingHref("show-all", 2), "/blog/page/2");
});

test("generateStaticParams enumerates every page but the first", () => {
  assert.deepEqual(getPaginationParams(PAGE_SIZE), []);
  assert.deepEqual(getPaginationParams(PAGE_SIZE + 1), [{ n: "2" }]);
  assert.deepEqual(
    getPaginationParams(298).map((param) => param.n),
    Array.from({ length: 24 }, (_, index) => String(index + 2)),
  );
  // Every generated param resolves back to a page that exists.
  for (const { n } of getPaginationParams(298)) {
    const page = parsePageParam(n);
    assert.ok(page !== null && page >= 2 && page <= getTotalPages(298));
  }
});

test("only plain positive integers are page numbers", () => {
  assert.equal(parsePageParam("2"), 2);
  assert.equal(parsePageParam("25"), 25);
  // Duplicates of a real page under a second URL all 404 instead.
  assert.equal(parsePageParam("02"), null);
  assert.equal(parsePageParam("2.0"), null);
  assert.equal(parsePageParam("-1"), null);
  assert.equal(parsePageParam("0"), null);
  assert.equal(parsePageParam(""), null);
  assert.equal(parsePageParam("abc"), null);
  assert.equal(parsePageParam("1e3"), null);
});

test("the numbered sequence stays compact on a long archive", () => {
  assert.deepEqual(getPaginationSequence(3, 1), [1, 2, 3]);
  assert.deepEqual(getPaginationSequence(7, 4), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(getPaginationSequence(25, 1), [1, 2, "ellipsis", 25]);
  assert.deepEqual(getPaginationSequence(25, 13), [1, "ellipsis", 12, 13, 14, "ellipsis", 25]);
  assert.deepEqual(getPaginationSequence(25, 25), [1, "ellipsis", 24, 25]);
});

test("only slug-shaped tags become routes", () => {
  for (const tag of ["orm", "ai", "prisma-postgres", "case-study"]) {
    assert.ok(isRoutableTag(tag), tag);
  }
  for (const tag of ["Prisma ORM", "orm/", "orm-", "-orm", "ORM", "a b", ""]) {
    assert.ok(!isRoutableTag(tag), tag);
  }
});

test("comparison posts are recognised by slug or title", () => {
  const compares = (slug: string, title = "") => isComparisonPost({ slug, title });

  assert.ok(compares("railway-alternatives"));
  assert.ok(compares("prisma-vs-vercel"));
  assert.ok(compares("x", "App hosting platforms with managed Postgres compared (2026)"));
  assert.ok(compares("x", "Best hosting and managed Postgres for a startup"));
  assert.ok(!compares("prisma-compute-generally-available", "Prisma Compute is now GA"));
  assert.ok(!compares("moving-prismas-control-plane", "How We Moved Prisma's Control Plane"));
});

test("four posts are featured, in order, and none is a comparison", () => {
  const dir = new URL("../../content/blog/", import.meta.url);
  const featured = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name }) => {
      const source = readFileSync(new URL(`${name}/index.mdx`, dir), "utf8").split("\n---")[0];
      const rank = /^featured:\s*(\d)/m.exec(source)?.[1];
      const title = /^title:\s*(.*)$/m.exec(source)?.[1] ?? "";
      return rank ? [{ rank: Number(rank), slug: name, title: title.replace(/^["']+/, "") }] : [];
    });

  assert.deepEqual(featured.map(({ rank }) => rank).sort(), [1, 2, 3, 4]);
  assert.deepEqual(featured.filter(isComparisonPost), []);
});
