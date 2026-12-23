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
  // Assert /hipaa directly, not via the registry: if AD_LANDING_PATHS is ever
  // emptied the loop below would quietly pass and SiteChrome would start
  // rendering the site header and footer on /hipaa again. The explicit case
  // catches that regression.
  assert.equal(isLandingPath("/hipaa"), true);

  // Every other path registered as an ad landing strips the chrome and stays
  // out of the sitemap too.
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
