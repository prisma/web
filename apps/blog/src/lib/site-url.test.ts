import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { baseOptions } from "@/app/(blog)/layout";
import { getSiteOrigin, toSiteUrl } from "./site-url";

const KEYS = ["NEXT_PUBLIC_SITE_ORIGIN", "COMPOSER_BUILD", "NODE_ENV"] as const;
const env = process.env as Record<string, string | undefined>;
const saved = KEYS.map((key) => [key, env[key]] as const);

function restore() {
  for (const [key, value] of saved) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
}

beforeEach(() => {
  for (const key of KEYS) delete env[key];
});
afterEach(restore);

test("production links go to www.prisma.io, because the blog also answers on blog.prisma.io", () => {
  env.NODE_ENV = "production";
  assert.equal(toSiteUrl("/pricing"), "https://www.prisma.io/pricing");
  assert.equal(toSiteUrl("/"), "https://www.prisma.io/");
});

test("behind the Composer gateway links stay on the reader's address", () => {
  env.NODE_ENV = "production";
  env.COMPOSER_BUILD = "1";
  assert.equal(getSiteOrigin(), "");
  assert.equal(toSiteUrl("/docs"), "/docs");
});

test("the configured origin wins, including an empty one", () => {
  env.NODE_ENV = "production";
  env.NEXT_PUBLIC_SITE_ORIGIN = "";
  assert.equal(toSiteUrl("/pricing"), "/pricing");
  env.COMPOSER_BUILD = "1";
  env.NEXT_PUBLIC_SITE_ORIGIN = "https://preview.example/";
  assert.equal(toSiteUrl("/pricing"), "https://preview.example/pricing");
});

test("local development stays off production", () => {
  env.NODE_ENV = "development";
  assert.equal(toSiteUrl("/pricing"), "http://localhost:3000/pricing");
});

test("full URLs pass through unchanged", () => {
  for (const url of ["https://console.prisma.io/login", "//cdn.example/x", "mailto:a@b.c"])
    assert.equal(toSiteUrl(url), url);
});

test("no header link leaves the reader's address when the origin is empty", () => {
  env.NEXT_PUBLIC_SITE_ORIGIN = "";
  const urls = baseOptions().links.flatMap((link) => [
    ...("url" in link ? [link.url] : []),
    ...("sub" in link ? link.sub.map((item) => item.url) : []),
    ...("footer" in link && link.footer ? [link.footer.url] : []),
  ]);
  assert.ok(urls.includes("/pricing"));
  // The data guide is a separate site, linked in full from the shared nav data.
  assert.deepEqual(
    urls.filter((url) => url.startsWith("https://www.prisma.io")),
    ["https://www.prisma.io/dataguide"],
  );
});
