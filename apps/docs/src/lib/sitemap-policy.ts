import { resolveCanonicalUrl } from "./canonical";
import { withDocsBasePath } from "./urls";

// Source pages retained as compatibility stubs; public redirects win before
// rendering them. Their destination pages already have their own entries.
export const redirectedDocsPages = new Set([
  "/docs/cli/dev",
  "/docs/guides/deployment/vercel",
  "/docs/orm/reference",
  "/docs/postgres/iac/alchemy",
  "/docs/prisma-orm",
]);

/**
 * Whether a docs page is its own canonical. A page whose `canonical`
 * frontmatter points at another URL (an ORM v6 page that consolidates into its
 * v7 twin, for example) stays out of the sitemap, which should list only
 * canonical URLs; the twin it points at has its own entry.
 */
export function isSelfCanonicalDocsPage(
  page: { url: string; data: { canonical?: string } },
  baseUrl: string,
): boolean {
  const self = withDocsBasePath(page.url);
  const canonical = resolveCanonicalUrl(page.url, page.data.canonical);
  const origin = new URL(baseUrl).origin;
  return new URL(canonical, origin).href === new URL(self, origin).href;
}
