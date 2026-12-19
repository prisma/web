import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import { ChangelogFeedLinks } from "@/components/sections/changelog-feed-links";
import { ChangelogIndex } from "@/components/sections/changelog-index";
import { SpectralHeaderBackdrop } from "@/components/brand/spectral-header-backdrop";
import { CtaBurst } from "@/components/sections/cta-burst";
import {
  extractPreview,
  formatChangelogDate,
  formatChangelogMonth,
  getChangelogEntries,
} from "@/lib/changelog";
import { extractHighlights } from "@/lib/changelog-headings";
import { categoriesForTags, detailedSlugs, type ChangelogEntry } from "@/lib/changelog-meta";
import { getBaseUrl } from "@/lib/url";

const pageMetadata = createPageMetadata({
  title: "Changelog",
  description:
    "New features, improvements, and fixes across Prisma Compute, Prisma Postgres, Prisma ORM, and Prisma Studio.",
  path: "/changelog",
  ogKicker: "Changelog",
});

export const metadata: Metadata = {
  ...pageMetadata,
  alternates: {
    ...pageMetadata.alternates,
    types: {
      ...pageMetadata.alternates?.types,
      "application/rss+xml": [
        { url: new URL("/changelog/rss.xml", getBaseUrl()).toString(), title: "Prisma Changelog" },
      ],
    },
  },
};

// First sentence of a long meta description, for entries without highlights.
function firstSentence(text: string) {
  const match = /^(.+?[.!?])(\s|$)/.exec(text);
  return match ? match[1] : text;
}

// /changelog: the blog post template's header over a month-by-month list of
// releases. Entries are built here from the changelog content (the same files
// the entry pages, /changelog.md and /changelog/rss.xml read) and handed to the
// index, a client component only because the product filter is.
export default function ChangelogPage() {
  const entries: ChangelogEntry[] = getChangelogEntries().map((entry) => {
    const description = entry.frontmatter.metaDescription ?? extractPreview(entry.content) ?? "";
    return {
      slug: entry.slug,
      date: entry.frontmatter.date,
      dateLabel: formatChangelogDate(entry.frontmatter.date),
      monthLabel: formatChangelogMonth(entry.frontmatter.date),
      title: entry.frontmatter.headline ?? entry.frontmatter.title,
      description: firstSentence(description),
      categories: categoriesForTags(entry.frontmatter.tags),
      highlights: extractHighlights(entry.content),
      href: `/changelog/${entry.slug}`,
    };
  });
  // Only releases that can show in full need their highlights and summary on
  // the client; the rest are listed compactly, so leave those fields empty
  // rather than serialising them into the page.
  const full = detailedSlugs(entries);
  const indexEntries = entries.map((e) =>
    full.has(e.slug) ? e : { ...e, description: "", highlights: [] },
  );
  const latest = entries[0];

  return (
    <>
      <header className="relative overflow-hidden bg-white pb-12 pt-32 md:pb-14 md:pt-40">
        <SpectralHeaderBackdrop />
        {/* Same container as the blog post template, so the two line up. */}
        <div className="relative mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
          <h1 className="text-[clamp(2.5rem,5vw,3.75rem)] leading-[1.05]">Changelog</h1>
          <p className="mt-5 max-w-[60ch] text-pretty text-lg leading-relaxed text-muted-foreground">
            New features, improvements, and fixes across Prisma Compute, Prisma Postgres, Prisma
            ORM, and Prisma Studio. A new release most weeks.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {latest && (
              <p className="text-muted-foreground">
                Latest release{" "}
                <time dateTime={latest.date} className="text-foreground">
                  {latest.dateLabel}
                </time>
              </p>
            )}
            <span aria-hidden className="h-4 w-px bg-border-strong" />
            <ChangelogFeedLinks />
          </div>
        </div>
      </header>
      <ChangelogIndex entries={indexEntries} />
      <CtaBurst
        headline="Build on a platform that ships"
        headlineMaxWidth="max-w-[20ch]"
        body="Start free with the ORM, and add Postgres and Compute when you need them."
        primaryCta={{ label: "Get started free", href: "https://console.prisma.io" }}
        secondaryCta={{ label: "See pricing", href: "/pricing" }}
      />
    </>
  );
}
