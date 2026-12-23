/**
 * Paid-campaign landing pages live under one prefix so the rest of the site
 * can treat them as a group: the root layout drops the site header, footer and
 * announcement banner for them (components/site-chrome.tsx), the sitemap
 * leaves them out, and each page is `noindex`. They exist to convert an ad
 * click, not to rank, and the product pages they summarise stay the canonical
 * organic entry points.
 */
export const LANDING_ROUTE_PREFIX = "/lp";

/**
 * Standalone ad landing pages that live outside `/lp` for a short, memorable
 * URL (paid search and paid social routinely take the full URL as a signal of
 * relevance). They share the same chrome treatment as the `/lp` family:
 * site header, footer and banner are dropped; each page carries its own
 * minimal header and footer and is `noindex`. The organic product page that
 * the ad page summarises (e.g. `/postgres/hipaa`) stays the canonical entry
 * for search.
 */
export const AD_LANDING_PATHS: readonly string[] = ["/hipaa"];

export function isLandingPath(pathname: string): boolean {
  if (pathname === LANDING_ROUTE_PREFIX) return true;
  if (pathname.startsWith(`${LANDING_ROUTE_PREFIX}/`)) return true;
  return AD_LANDING_PATHS.includes(pathname);
}
