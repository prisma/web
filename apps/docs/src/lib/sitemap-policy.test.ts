import assert from "node:assert/strict";
import test from "node:test";
import { isSelfCanonicalDocsPage } from "./sitemap-policy";

const origin = "https://www.prisma.io";

test("pages without a canonical override stay in the sitemap", () => {
  assert.equal(
    isSelfCanonicalDocsPage({ url: "/orm/v6/more/troubleshooting/nuxt", data: {} }, origin),
    true,
  );
  assert.equal(isSelfCanonicalDocsPage({ url: "/", data: { canonical: "  " } }, origin), true);
});

test("a canonical naming the page itself keeps it in the sitemap", () => {
  for (const canonical of [
    "/orm/v6/more/troubleshooting/nuxt",
    "/docs/orm/v6/more/troubleshooting/nuxt",
    "https://www.prisma.io/docs/orm/v6/more/troubleshooting/nuxt",
  ]) {
    assert.equal(
      isSelfCanonicalDocsPage(
        { url: "/orm/v6/more/troubleshooting/nuxt", data: { canonical } },
        origin,
      ),
      true,
      canonical,
    );
  }
});

test("a canonical pointing at another URL drops the page from the sitemap", () => {
  for (const canonical of [
    "/orm/v7/more/troubleshooting/nuxt",
    "/docs/orm/v7/more/troubleshooting/nuxt",
    "https://www.prisma.io/docs/orm/v7/more/troubleshooting/nuxt",
  ]) {
    assert.equal(
      isSelfCanonicalDocsPage(
        { url: "/orm/v6/more/troubleshooting/nuxt", data: { canonical } },
        origin,
      ),
      false,
      canonical,
    );
  }
});
