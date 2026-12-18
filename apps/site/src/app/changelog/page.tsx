import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import { ChangelogFeedLinks } from "@/components/sections/changelog-feed-links";
import { ChangelogIndex } from "@/components/sections/changelog-index";
import { Texture } from "@/components/brand/texture";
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

// The hero background of /studio, at the same lightness: the shared product
// hero's spectral bloom (wash and beam fan, same values as
// product-hero.tsx) at half strength on white, fading to white above, with the
// grain at 0.03. Keep the two in step if either changes.
function HeaderBackdrop() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
        style={{ opacity: 0.5 }}
      >
        <div
          className="absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
          style={{
            background: [
              "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
              "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
              "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
            ].join(","),
          }}
        />
        <div className="absolute bottom-[-24rem] left-[10%] h-[60rem] w-36 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 blur-[64px]" />
        <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-44 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 blur-[72px]" />
        <div className="absolute bottom-[-28rem] right-[8%] h-[60rem] w-36 origin-bottom rotate-[28deg] bg-prism-red-300/50 blur-[64px]" />
        <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-white/60 to-white" />
      </div>
      <Texture opacity={0.03} blend="multiply" />
    </>
  );
}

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
        <HeaderBackdrop />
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
