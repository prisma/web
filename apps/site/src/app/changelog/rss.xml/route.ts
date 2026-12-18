import { generateRSS } from "@prisma-docs/ui/lib/rss";
import { extractPreview, getChangelogEntries } from "@/lib/changelog";
import { getBaseUrl } from "@/lib/url";

export const revalidate = false;

// RSS 2.0 feed of changelog releases, newest first, from the same content as
// /changelog, the entry pages and /changelog.md. /changelog links it from its
// header and names it in a <link rel="alternate"> for feed readers.
export function GET() {
  const baseUrl = getBaseUrl();
  const rss = generateRSS(
    {
      title: "Prisma Changelog",
      baseUrl,
      description:
        "New features, improvements, and fixes across Prisma Compute, Prisma Postgres, Prisma ORM, and Prisma Studio.",
      copyright: `All rights reserved ${new Date().getFullYear()}, Prisma Data, Inc.`,
      author: { name: "Prisma Data, Inc." },
    },
    getChangelogEntries().map((entry) => ({
      id: `${baseUrl}/changelog/${entry.slug}`,
      url: `/changelog/${entry.slug}`,
      title: entry.frontmatter.headline ?? entry.frontmatter.title,
      description: entry.frontmatter.metaDescription ?? extractPreview(entry.content) ?? undefined,
      date: new Date(entry.frontmatter.date),
      categories: entry.frontmatter.tags?.filter((tag) => tag !== "Prisma"),
    })),
  );

  return new Response(rss, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
