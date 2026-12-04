import { COOKIE_NAME, FLAG_KEY, parseVariant, type Variant } from "./homepage-experiment";

declare global {
  interface Window {
    /** The homepage variant this page load was shown, once the homepage reported it. */
    __prismaHomeHeroVariant?: Variant;
  }
}

/**
 * Keeps the variant for the rest of the page load. It lives on `window`, not
 * in this module, so the homepage component and instrumentation-client.ts
 * read the same value whichever bundle each ends up in.
 */
export function rememberHomepageVariant(variant: Variant) {
  window.__prismaHomeHeroVariant = variant;
}

/** The variant in a `document.cookie` string, if the proxy wrote one. */
export function variantFromCookies(cookies: string): Variant | null {
  for (const pair of cookies.split(";")) {
    const [name, value] = pair.trim().split("=");
    if (name !== COOKIE_NAME) continue;
    // Only the full keys are ever written, as in `assignVariant`.
    return value === "control" || value === "test" ? parseVariant(value) : null;
  }
  return null;
}

/**
 * The version this browser was given: the one this page load showed, or else
 * the proxy's cookie, which lasts across pages and visits.
 */
export function readHomepageVariant(): Variant | null {
  if (typeof window === "undefined") return null;
  return window.__prismaHomeHeroVariant ?? variantFromCookies(document.cookie);
}

const FEATURE_PROPERTY = `$feature/${FLAG_KEY}`;

type CaptureEvent = { event: string; properties?: Record<string, unknown> };

/**
 * Puts our version of the homepage on an event, in place of whatever
 * posthog-js put there. Run from `before_send`, so it covers every event the
 * site sends: the exposure, CTA clicks, command copies and pageviews.
 *
 * posthog-js evaluates `homepage-hero-infra` itself once a visitor consents
 * and stamps its own answer as `$feature/<flag>` on every event, overriding
 * any registered super property. That answer is a separate coin flip from the
 * proxy's, so about half the time it names the version the visitor did not
 * see. The proxy's cookie is the only source of truth.
 *
 * - With a known version, `$feature/<flag>` is set to it.
 * - Without one (no cookie yet, a crawler, a cookie from before it was
 *   readable), the SDK's guess is removed rather than kept.
 * - A `$feature_flag_called` for this flag carries our version, or is dropped
 *   if there is none, so the exposure count and the `exp_` sign-up link can
 *   only ever see the proxy's answer.
 */
export function labelHomepageEvent<T extends CaptureEvent>(
  event: T,
  variant: Variant | null,
): T | null {
  const properties = { ...event.properties };

  if (properties.$feature_flag === FLAG_KEY && event.event === "$feature_flag_called") {
    if (!variant) return null;
    properties.$feature_flag_response = variant;
  }

  if (variant) {
    properties[FEATURE_PROPERTY] = variant;
  } else {
    delete properties[FEATURE_PROPERTY];
    if (Array.isArray(properties.$active_feature_flags)) {
      properties.$active_feature_flags = properties.$active_feature_flags.filter(
        (flag) => flag !== FLAG_KEY,
      );
    }
  }

  return { ...event, properties };
}
