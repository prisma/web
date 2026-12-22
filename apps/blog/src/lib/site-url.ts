const PRODUCTION_ORIGIN = "https://www.prisma.io";

/**
 * Where the blog's links to the rest of the website point: an origin, or "" to
 * stay on whatever address the reader is on.
 *
 * It cannot always be "". The blog also answers on blog.prisma.io, where a
 * root-relative `/pricing` would reach the blog itself and 404. Behind the
 * Composer gateway every host serves the whole website, so there it can.
 * Set `NEXT_PUBLIC_SITE_ORIGIN` at build time to choose, for example to an
 * empty string for a preview that is served through the site.
 */
export function getSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_ORIGIN;
  if (configured !== undefined) return configured.replace(/\/+$/, "");
  if (process.env.COMPOSER_BUILD === "1") return "";
  return process.env.NODE_ENV === "development" ? "http://localhost:3000" : PRODUCTION_ORIGIN;
}

/**
 * A link to a page of the website outside the blog. Full URLs pass through.
 * Render it in a plain `<a>`: next/link would put /blog in front of the path.
 */
export function toSiteUrl(href: string): string {
  return href.startsWith("/") && !href.startsWith("//") ? `${getSiteOrigin()}${href}` : href;
}
