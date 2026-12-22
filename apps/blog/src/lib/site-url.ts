const PRODUCTION_ORIGIN = "https://www.prisma.io";

/**
 * Where the blog's links to the rest of the website point: an origin, or "" to
 * stay on whatever address the reader is on.
 *
 * It is "" only where every address serves the whole website. The blog also
 * answers on blog.prisma.io, where a root-relative `/pricing` would reach the
 * blog itself and 404. `NEXT_PUBLIC_SITE_LINK_ORIGIN` sets it at build time.
 *
 * Two others look alike. `getBaseUrl()` (lib/url.ts) is the canonical address for
 * metadata and is never empty. `NEXT_SITE_ORIGIN` is read by the search API at run
 * time to build result links, and Composer sets it to the gateway's address.
 */
export function getSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_LINK_ORIGIN;
  if (configured !== undefined) return configured.replace(/\/+$/, "");
  return process.env.NODE_ENV === "development" ? "http://localhost:3000" : PRODUCTION_ORIGIN;
}

/**
 * A link to a page of the website outside the blog. Full URLs pass through.
 * Render it in a plain `<a>`: next/link would put /blog in front of the path.
 */
export function toSiteUrl(href: string): string {
  return href.startsWith("/") && !href.startsWith("//") ? `${getSiteOrigin()}${href}` : href;
}
