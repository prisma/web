import assert from "node:assert/strict";
import test from "node:test";
import { AD_LANDING_PATHS, LANDING_ROUTE_PREFIX, isLandingPath } from "./landing-routes";

// Covers the two branches `isLandingPath` feeds:
//   - SiteChrome drops the site header, banner and footer for landing paths.
//   - sitemap.ts filters landing paths out of the generated sitemap.
// A future edit to the prefix matching or the ad-landing list would silently
// regress one or both unless these cases stay honest.

test("isLandingPath: /lp prefix", () => {
  assert.equal(isLandingPath(LANDING_ROUTE_PREFIX), true);
  assert.equal(isLandingPath("/lp/providers"), true);
  assert.equal(isLandingPath("/lp/compute"), true);
  // A path that starts with the four letters but isn't under the prefix is
  // not a landing page: `/lptop` must not match the `/lp` family.
  assert.equal(isLandingPath("/lptop"), false);
});

test("isLandingPath: standalone ad landing paths", () => {
  // Every path registered as an ad landing — today just /hipaa — strips the
  // site chrome and stays out of the sitemap.
  for (const path of AD_LANDING_PATHS) {
    assert.equal(isLandingPath(path), true, `${path} should be a landing path`);
  }
  // Ad landings match exactly, not by prefix: a nested path under a landing
  // URL (/hipaa/anything) is not itself a landing page.
  assert.equal(isLandingPath("/hipaa/anything"), false);
  assert.equal(isLandingPath("/hipaa-faq"), false);
});

test("isLandingPath: other routes", () => {
  // The product pages, including the organic HIPAA page the ad page
  // summarises, keep the site chrome and stay in the sitemap.
  assert.equal(isLandingPath("/"), false);
  assert.equal(isLandingPath("/postgres"), false);
  assert.equal(isLandingPath("/postgres/hipaa"), false);
  assert.equal(isLandingPath("/pricing"), false);
});
