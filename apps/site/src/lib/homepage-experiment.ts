/**
 * The homepage hero A/B test.
 *
 * Ended on 2026-12-05: version B got about half of control's Console sign-up
 * clicks, so every visitor now gets `control` (see `assignVariant`) and the
 * homepage no longer reports an exposure. Version B stays in the tree for
 * reuse and for `?ab=b` reviews.
 *
 * While it ran, `src/proxy.ts` picked a variant for each visitor to `/` and
 * kept it in a first-party cookie. `control` is served by `app/page.tsx` as before; `test`
 * is a rewrite to `TEST_PATH`, a second static build of the homepage with the
 * new hero. The URL stays `/` either way, so the variant is fixed before the
 * first byte and nothing swaps after load.
 *
 * The page reported the variant to PostHog as a `$feature_flag_called` event
 * for `FLAG_KEY` (see `ExperimentExposure`). That is the event PostHog
 * experiments read, and it is also what `recordExperimentExposure` in
 * `@prisma-docs/ui/lib/experiments` stores, so Console sign-up links carried
 * `exp_<FLAG_KEY>=<variant>` and the Console could credit the signup. With the
 * test ended, that module lists `FLAG_KEY` as retired and drops it from links.
 *
 * Variant keys match PostHog's defaults (`control`, `test`), so the experiment
 * created in PostHog needs no renaming.
 */

export const FLAG_KEY = "homepage-hero-infra";

/**
 * Off in a Composer build (`COMPOSER_BUILD=1`, inlined by
 * composer/next-config.mjs): the Composer gateway caches HTML by URL alone and
 * never caches a response that sets a cookie (composer/gateway/cache.ts). The
 * proxy skips assignment and the homepage skips its exposure report on this
 * one condition, so an unassigned visit is never counted as `control`.
 */
export function isExperimentEnabled() {
  return process.env.COMPOSER_BUILD !== "1";
}

export const VARIANTS = ["control", "test"] as const;
export type Variant = (typeof VARIANTS)[number];

/**
 * Holds the variant label only: no identifier, nothing about the visitor. Not
 * HttpOnly: the page reads it to label analytics events with the version the
 * visitor was shown (see `labelHomepageEvent`).
 */
export const COOKIE_NAME = "prisma_home_hero";
/**
 * While the test ran, long enough that a returning visitor kept their version.
 * Now only used to overwrite a leftover `test` cookie with `control`.
 */
export const COOKIE_MAX_AGE_SECONDS = 60 * 24 * 60 * 60;

/**
 * Where the `test` homepage is built. It is never a public URL: the proxy
 * rewrites `/` to it and redirects any direct request for it back to `/`. The
 * dynamic segment keeps it out of the sitemap (see `lib/sitemap-routes.ts`).
 */
export const TEST_PATH = "/variants/homepage-b";
export const TEST_PATH_PREFIX = "/variants/";

/**
 * `/?ab=control` or `/?ab=test` (or `a` / `b`) forces a version for that visit
 * only and stores nothing, for QA and reviews. No exposure is reported.
 */
export const QA_PARAM = "ab";

const QA_VALUES: Record<string, Variant> = {
  a: "control",
  b: "test",
  control: "control",
  test: "test",
};

/**
 * Crawlers and link-preview fetchers get the current homepage and no cookie.
 * The test page shares the homepage's URL and canonical, so this is not about
 * hiding it: it keeps search snippets stable while the test runs, and keeps
 * bot traffic out of the split. Visitors who run the page's JavaScript are
 * what PostHog counts, and those are people.
 */
const BOT_PATTERN =
  /bot\b|bot\/|crawl|spider|slurp|mediapartners|facebookexternalhit|embedly|preview|whatsapp|lighthouse|pagespeed|headlesschrome|curl\/|wget\/|python-requests|httpclient|axios\//i;

export function isBot(userAgent: string | null | undefined) {
  return !userAgent || BOT_PATTERN.test(userAgent);
}

/**
 * Whether a page load should report its exposure to PostHog: every load of
 * the homepage except a `?ab=` QA visit, whatever its value.
 */
export function shouldReportExposure(search: string) {
  return !new URLSearchParams(search).has(QA_PARAM);
}

export function parseVariant(value: string | null | undefined): Variant | null {
  if (!value) return null;
  const key = value.toLowerCase();
  // Own keys only: `?ab=__proto__` or `?ab=constructor` must not resolve.
  return Object.hasOwn(QA_VALUES, key) ? QA_VALUES[key] : null;
}

export type Assignment = {
  variant: Variant;
  /**
   * Write the cookie on this response. Now only to overwrite a cookie that
   * says anything but `control`, so a visitor who was in the test group sees
   * control from here on.
   */
  setCookie: boolean;
  /** Forced through `?ab=`. */
  forced: boolean;
};

/**
 * Pure so it can be tested: the proxy passes the request's cookie, `?ab=`
 * value and User-Agent.
 *
 * The test has ended, so this is no longer a split:
 * - `?ab=` still forces a version for reviews, for that visit only. It writes
 *   no cookie, so the next plain visit is control again.
 * - Crawlers get control and no cookie, as before.
 * - Everyone else gets control. A `test` cookie (or any other value) is
 *   overwritten with `control`; a visitor with no cookie gets none.
 */
export function assignVariant({
  cookie,
  qa,
  userAgent,
}: {
  cookie: string | null | undefined;
  qa: string | null | undefined;
  userAgent: string | null | undefined;
}): Assignment {
  const forced = parseVariant(qa);
  if (forced) return { variant: forced, setCookie: false, forced: true };

  if (isBot(userAgent)) return { variant: "control", setCookie: false, forced: false };

  return { variant: "control", setCookie: cookie != null && cookie !== "control", forced: false };
}
