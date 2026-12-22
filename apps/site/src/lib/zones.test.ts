import assert from "node:assert/strict";
import test from "node:test";
import { SITE_FOOTER_LINKS } from "@prisma-docs/ui/data/site-footer";
import { SITE_RESOURCES } from "@prisma-docs/ui/data/site-nav";
import { isCrossZoneHref } from "./zones";

test("links to pages other apps serve are cross-zone, relative or absolute", () => {
  for (const path of ["/docs", "/docs/postgres", "/blog", "/dataguide", "/dataguide/intro"]) {
    assert.equal(isCrossZoneHref(path), true, path);
    assert.equal(isCrossZoneHref(`https://www.prisma.io${path}`), true, path);
    assert.equal(isCrossZoneHref(`${path}#top`), true, path);
  }
});

test("the site's own pages and other hosts are not cross-zone", () => {
  for (const href of [
    "/",
    "/postgres",
    "/docsearch",
    "https://www.prisma.io/pricing",
    "https://github.com/prisma/docs",
    "https://example.com/docs",
  ]) {
    assert.equal(isCrossZoneHref(href), false, href);
  }
});

test("the shared menu and footer link to the Data Guide as another app", () => {
  const dataGuide = [...SITE_RESOURCES, ...SITE_FOOTER_LINKS.resources].filter(({ label }) =>
    /^data guide$/i.test(label),
  );
  assert.equal(dataGuide.length, 2);
  for (const { href } of dataGuide) assert.equal(isCrossZoneHref(href), true, href);
});
