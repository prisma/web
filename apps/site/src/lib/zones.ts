// Paths on www.prisma.io served by other apps: the docs and the blog through
// the multi-zone rewrites in next.config.mjs (DOCS_ORIGIN / BLOG_ORIGIN), and
// the Data Guide. Links to these must hard-navigate with a plain <a>. next/link
// fetches the RSC payload from this app's router instead, both to prefetch and
// to navigate. The click silently does nothing for another zone, and the
// prefetch of the Data Guide returns a 404.
export const CROSS_ZONE_PATHS = ["/docs", "/blog", "/dataguide"];

// next/link treats an absolute URL on the current origin as a local route.
const SITE_ORIGIN = "https://www.prisma.io";

export function isCrossZoneHref(href: string): boolean {
  const local = href.startsWith(`${SITE_ORIGIN}/`) ? href.slice(SITE_ORIGIN.length) : href;
  return CROSS_ZONE_PATHS.some(
    (path) => local === path || (/^[/?#]/.test(local.slice(path.length)) && local.startsWith(path)),
  );
}
