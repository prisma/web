import {
  createBreadcrumbListJsonLd,
  createFaqPageJsonLd,
  extractFaqEntries,
} from "@prisma-docs/ui/lib/faq-structured-data";
import { getBaseUrl, toAbsoluteBlogUrl, toAbsoluteUrl, withBlogBasePath } from "@/lib/url";

/**
 * Posts that carry BreadcrumbList and FAQPage JSON-LD next to their
 * BlogPosting. Each has a visible "Frequently asked questions" section, and the
 * FAQPage is read from the post's own Markdown (the `.md` rendition), so it
 * repeats those questions and answers word for word. Enabled on these posts
 * first; others can be added once the output has been checked on them.
 */
export const POSTS_WITH_FAQ_STRUCTURED_DATA: ReadonlySet<string> = new Set([
  "app-hosting-platforms-with-managed-postgres-2026",
  "where-to-host-typescript-frontend-node-api-postgres",
  "prisma-vs-netlify",
  "neon-vs-prisma-postgres-app-hosting-in-one-place",
  "from-local-to-production-with-prisma-postgres",
  "choosing-hosting-and-postgres-after-your-first-100-users",
  "host-a-test-version-without-replacing-production",
]);

/** The heading every enabled post puts its FAQ under. */
export const POST_FAQ_HEADING = "Frequently asked questions";

export function createPostBreadcrumbJsonLd({ path, title }: { path: string; title: string }) {
  const baseUrl = getBaseUrl();
  return createBreadcrumbListJsonLd([
    { name: "Prisma", url: toAbsoluteUrl(baseUrl, "/") },
    { name: "Blog", url: toAbsoluteUrl(baseUrl, withBlogBasePath("/")) },
    { name: title, url: toAbsoluteBlogUrl(baseUrl, path) },
  ]);
}

export function createPostFaqJsonLd({
  path,
  title,
  markdown,
}: {
  path: string;
  title: string;
  markdown: string;
}) {
  return createFaqPageJsonLd({
    url: toAbsoluteBlogUrl(getBaseUrl(), path),
    name: title,
    entries: extractFaqEntries(markdown, { kind: "section", heading: POST_FAQ_HEADING }),
  });
}
