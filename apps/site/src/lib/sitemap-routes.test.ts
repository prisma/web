import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

import { collectPageRoutes, isNoindexPageSource, readNoindexFlag } from "./sitemap-routes";

const APP_DIRECTORY = path.join(process.cwd(), "src", "app");

test("isNoindexPageSource finds robots index:false in page metadata", () => {
  assert.equal(isNoindexPageSource(`robots: { index: false, follow: false },`), true);
  assert.equal(isNoindexPageSource(`robots: { index: false },`), true);
  assert.equal(isNoindexPageSource(`robots: { follow: false, index: false },`), true);
  assert.equal(isNoindexPageSource(`robots: {\n    index: false,\n  },`), true);
});

test("isNoindexPageSource leaves indexable pages alone", () => {
  assert.equal(isNoindexPageSource(`export const metadata = { title: "Pricing" };`), false);
  assert.equal(isNoindexPageSource(`robots: { index: true, follow: false },`), false);
  assert.equal(isNoindexPageSource(`robots: { follow: false },`), false);
  // `index: false` outside a robots object is not a robots directive.
  assert.equal(isNoindexPageSource(`const tab = { index: false };`), false);
});

test("noindex pages in the app tree are flagged, indexable ones are not", async () => {
  const routes = await collectPageRoutes(APP_DIRECTORY);
  const byPath = new Map(routes.map((route) => [route.pathname, route]));

  for (const pathname of [
    "/brand/comparison",
    "/brand/prisms",
    "/brand/rays",
    "/demo/thank-you",
    "/demo/calculator-options",
    "/legal/dpa",
    "/newsletter/unsubscribe",
  ]) {
    assert.equal(byPath.get(pathname)?.noindex, true, `${pathname} should be noindex`);
  }

  // Their siblings stay in the sitemap.
  for (const pathname of ["/", "/pricing", "/brand", "/demo", "/legal/baa", "/newsletter"]) {
    assert.equal(byPath.get(pathname)?.noindex, false, `${pathname} should be indexable`);
  }
});

test("readNoindexFlag counts a page it cannot read as indexable and logs it", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  assert.equal(await readNoindexFlag(path.join(APP_DIRECTORY, "no-such-route", "page.tsx")), false);
  assert.equal(logged.mock.callCount(), 1);
});
