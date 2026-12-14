import assert from "node:assert/strict";
import test from "node:test";

import {
  BLOG_HOME_TITLE,
  blogListingTitle,
  blogPageTitle,
  blogSeriesTitle,
  blogTagTitle,
} from "./blog-metadata";

test("listing titles end with the short blog suffix", () => {
  assert.equal(blogListingTitle("Prisma 8"), "Prisma 8 | Prisma Blog");
  assert.equal(blogPageTitle(3), "Page 3 | Prisma Blog");
  assert.equal(blogTagTitle("orm"), "ORM posts | Prisma Blog");
  assert.equal(blogTagTitle("case-study", 2), "Case Study posts, page 2 | Prisma Blog");
});

test("the blog home keeps its own title", () => {
  assert.equal(BLOG_HOME_TITLE, "Prisma Blog | Articles & Updates | Prisma, ORMs, Databases");
  assert.ok(!blogPageTitle(2).includes(BLOG_HOME_TITLE));
});

test("a series title uses the short search title when one is set", () => {
  assert.equal(blogSeriesTitle({ title: "Prisma 8" }), "Prisma 8 | Prisma Blog");
  assert.equal(
    blogSeriesTitle({ title: "A much longer series name", searchTitle: "Short name" }),
    "Short name | Prisma Blog",
  );
});
