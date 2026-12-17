import type { ComponentProps } from "react";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { ArrowRight } from "@/components/icons/forma";
import { siteConfig } from "@/lib/config";
import { getContentSlugs } from "@/lib/content";
import { changelogMdxOptions, getChangelogSections } from "@/lib/changelog-mdx";
import {
  type ChangelogFrontmatter,
  formatChangelogDate,
  getChangelogEntry,
  getChangelogNeighbours,
  rewriteChangelogAssets,
} from "@/lib/changelog";

type Props = {
  params: Promise<{ slug: string }>;
};

// Components changelog MDX may use. PrismButton* are client components; RSC
// serializes the reference, so passing them straight through is fine.
const components = {
  PrismButton,
  PrismButtonOutline,
  // A table wider than a phone scrolls inside its own box, not with the page.
  table: (props: ComponentProps<"table">) => (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  ),
};

export async function generateStaticParams() {
  return getContentSlugs("changelog").map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = getChangelogEntry(slug);
  if (!entry) return {};
  const title = entry.frontmatter.headline ?? entry.frontmatter.title;
  const description =
    entry.frontmatter.metaDescription ??
    `${title}. New features, improvements, and fixes across Prisma ORM, Prisma Postgres, and the Prisma platform.`;
  return createPageMetadata({
    title: `${title} | Changelog`,
    description,
    path: `/changelog/${slug}`,
    ogKicker: "Changelog",
  });
}

function NeighbourLink({
  entry,
  label,
  align,
}: {
  entry: { slug: string; frontmatter: ChangelogFrontmatter };
  label: string;
  align: "start" | "end";
}) {
  return (
    <Link
      href={`/changelog/${entry.slug}`}
      className={`group flex flex-col gap-1 rounded-[1rem] border border-black/[0.08] p-5 transition-colors hover:border-black/20 ${
        align === "end" ? "text-right" : ""
      }`}
    >
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        {align === "start" && <ArrowRight className="size-4 rotate-180" aria-hidden />}
        {label}
        {align === "end" && <ArrowRight className="size-4" aria-hidden />}
      </span>
      <span className="text-balance leading-snug transition-colors group-hover:text-prism-cyan-700">
        {entry.frontmatter.headline ?? entry.frontmatter.title}
      </span>
    </Link>
  );
}

export default async function ChangelogEntryPage({ params }: Props) {
  const { slug } = await params;
  const entry = getChangelogEntry(slug);
  if (!entry) notFound();

  const { newer, older } = getChangelogNeighbours(slug);
  const sections = getChangelogSections(entry.content);

  return (
    <article className="bg-white px-4 pb-24 pt-32 sm:px-8 sm:pb-32 md:pt-40">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/changelog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowRight className="size-4 rotate-180" aria-hidden />
          All changelog entries
        </Link>

        <time
          dateTime={entry.frontmatter.date}
          className="mt-8 block text-sm font-semibold text-foreground/60"
        >
          {formatChangelogDate(entry.frontmatter.date)}
        </time>
        <h1 className="mt-3 text-balance text-3xl leading-[1.1] sm:text-4xl">
          {entry.frontmatter.headline ?? entry.frontmatter.title}
        </h1>

        {sections.length > 1 && (
          <nav aria-labelledby="changelog-toc" className="mt-8 border-y border-black/[0.08] py-5">
            <p id="changelog-toc" className="text-sm font-semibold text-foreground/60">
              In this entry
            </p>
            <ul className="mt-3 space-y-2">
              {sections.map((section) => (
                <li key={section.url}>
                  <a
                    href={section.url}
                    className="text-pretty leading-snug text-prism-cyan-700 underline-offset-[3px] hover:underline"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Restrained reading hierarchy for a long entry: a slightly larger lede
            paragraph, a hairline above each h2 so sections read as sections,
            quieter h3s for the per-product groups under Fixes, and inline code
            toned down from the preset's chip (see globals.css) so bullets full
            of identifiers do not shout. */}
        <div className="changelog-prose prose mt-10 max-w-none prose-headings:font-heading prose-headings:scroll-mt-28 prose-h2:mt-16 prose-h2:border-t prose-h2:border-black/[0.08] prose-h2:pt-10 prose-h2:text-2xl prose-h2:leading-snug prose-h3:mt-10 prose-h3:text-lg prose-h3:leading-snug prose-p:text-pretty prose-a:text-prism-cyan-700 prose-a:decoration-prism-cyan-700/40 prose-a:underline-offset-[3px] hover:prose-a:decoration-prism-cyan-700 prose-strong:font-semibold prose-strong:text-foreground prose-li:text-pretty prose-img:rounded-xl prose-img:border prose-img:border-black/[0.06] prose-hr:border-black/[0.08] [&>p:first-of-type]:text-lg [&>p:first-of-type]:leading-[1.65] [&>p:first-of-type]:text-foreground [&>p:first-of-type>strong]:font-medium">
          <MDXRemote
            source={rewriteChangelogAssets(entry.content)}
            components={components}
            options={{ mdxOptions: changelogMdxOptions }}
          />
        </div>

        {(newer || older) && (
          <nav
            aria-label="More changelog entries"
            className="mt-16 grid gap-4 border-t border-black/[0.08] pt-10 sm:grid-cols-2"
          >
            {older ? <NeighbourLink entry={older} label="Older entry" align="start" /> : <div />}
            {newer ? <NeighbourLink entry={newer} label="Newer entry" align="end" /> : null}
          </nav>
        )}
      </div>
    </article>
  );
}
