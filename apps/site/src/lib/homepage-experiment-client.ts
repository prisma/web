import { FLAG_KEY, type Variant } from "./homepage-experiment";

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

/**
 * `$feature/<flag>` for the variant this page load was shown, or nothing.
 * Registered as a PostHog super property by the homepage, and again by the
 * consent handler in instrumentation-client.ts: opting in or out resets the
 * SDK's super properties, and by then the visitor may have left the homepage.
 */
export function homepageVariantProperties(): Record<string, string> {
  const variant = typeof window === "undefined" ? undefined : window.__prismaHomeHeroVariant;
  return variant ? { [`$feature/${FLAG_KEY}`]: variant } : {};
}
