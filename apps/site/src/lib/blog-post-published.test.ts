import assert from "node:assert/strict";
import test from "node:test";
import { feedListsPost, isBlogPostPublished, PRISMA_ORM_8_POST } from "./blog-post-published";

const item = (path: string) =>
  `<item><link>https://www.prisma.io${path}</link><guid isPermaLink="false">${path}</guid></item>`;

test("feedListsPost matches the post's path exactly, not a longer slug", () => {
  assert.equal(feedListsPost(item("/blog/prisma-orm-8"), PRISMA_ORM_8_POST), true);
  assert.equal(feedListsPost(item("/blog/prisma-orm-8-nestjs"), PRISMA_ORM_8_POST), false);
  assert.equal(feedListsPost("", PRISMA_ORM_8_POST), false);
});

test("isBlogPostPublished reads the blog feed and fails closed", async () => {
  const realFetch = globalThis.fetch;
  try {
    let url = "";
    globalThis.fetch = (async (input: string | URL | Request) => {
      url = String(input);
      return new Response(`<rss>${item("/blog/prisma-orm-8")}</rss>`);
    }) as typeof fetch;
    assert.equal(await isBlogPostPublished(PRISMA_ORM_8_POST), true);
    assert.match(url, /\/blog\/rss\.xml$/);

    // A draft is left out of the feed, so it doesn't count as published.
    globalThis.fetch = (async () =>
      new Response(`<rss>${item("/blog/prisma-orm-8-nestjs")}</rss>`)) as typeof fetch;
    assert.equal(await isBlogPostPublished(PRISMA_ORM_8_POST), false);

    globalThis.fetch = (async () => new Response("down", { status: 503 })) as typeof fetch;
    assert.equal(await isBlogPostPublished(PRISMA_ORM_8_POST), false);

    globalThis.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    assert.equal(await isBlogPostPublished(PRISMA_ORM_8_POST), false);
  } finally {
    globalThis.fetch = realFetch;
  }
});
