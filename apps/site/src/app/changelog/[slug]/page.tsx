import type { ComponentProps } from "react";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Text as TextIcon } from "lucide-react";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { ArrowRight } from "@/components/icons/forma";
import { getContentSlugs } from "@/lib/content";
import { changelogMdxOptions, getChangelogSections } from "@/lib/changelog-mdx";
import {
  type ChangelogFrontmatter,
  changelogAnchor,
  formatChangelogDate,
  getChangelogEntry,
  getChangelogNeighbours,
  rewriteChangelogAssets,
} from "@/lib/changelog";
import { categoriesForTags } from "@/lib/changelog-meta";
import { ChangelogProductPills } from "@/components/sections/changelog-product-pills";
import { ChangelogCodeBlock, CopyLinkButton } from "@/components/sections/changelog-copy";
import { ChangelogKeyboardNav } from "@/components/sections/changelog-keyboard-nav";
import { GuideShareList } from "@/components/answer-pages/guide-share-list";
import { GuideToc } from "@/components/answer-pages/guide-toc";
import { getBaseUrl } from "@/lib/url";

type Props = {
  params: Promise<{ slug: string }>;
};

// Section headings carry a copy-link button after their text (shown on hover
// or focus, always on touch screens), so a team member can share a link to
// one part of a release.
function sectionHeading(Tag: "h2" | "h3") {
  return function SectionHeading({ id, children, ...props }: ComponentProps<"h2">) {
    return (
      <Tag id={id} {...props} className="group/heading">
        {children}
        {id && (
          <CopyLinkButton
            href={`#${id}`}
            label="Copy link to this section"
            className="relative -top-[0.1em] ml-1.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/heading:opacity-100"
          />
        )}
      </Tag>
    );
  };
}

// Components changelog MDX may use. PrismButton* are client components; RSC
// serializes the reference, so passing them straight through is fine. Code
// blocks get a copy button.
const components = {
  PrismButton,
  PrismButtonOutline,
  h2: sectionHeading("h2"),
  h3: sectionHeading("h3"),
  pre: ChangelogCodeBlock,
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
    `${title}. New features, improvements, and fixes across Prisma Compute, Prisma Postgres, Prisma ORM, and Prisma Studio.`;
  return createPageMetadata({
    title: `${title} | Changelog`,
    description,
    path: `/changelog/${slug}`,
    ogKicker: "Changelog",
  });
}

// The arrow beside "Older entry" and "Newer entry". Where there's a mouse (so
// most likely a keyboard too) it's drawn as a key, hinting that ← and → move
// between releases; on touch screens it stays a plain arrow.
function KeyHint({ direction }: { direction: "left" | "right" }) {
  return (
    <>
      <ArrowRight
        aria-hidden
        className={`size-4 [@media(hover:hover)]:hidden ${direction === "left" ? "rotate-180" : ""}`}
      />
      <kbd
        aria-hidden
        className="hidden h-5 min-w-5 items-center justify-center rounded border border-border bg-card px-1 font-sans text-xs font-medium text-muted-foreground transition-colors group-hover:border-muted-foreground group-hover:text-foreground [@media(hover:hover)]:inline-flex"
      >
        {direction === "left" ? "←" : "→"}
      </kbd>
    </>
  );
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
      aria-keyshortcuts={align === "start" ? "ArrowLeft" : "ArrowRight"}
      className={`group flex flex-col gap-1 rounded-[1rem] border border-border p-5 transition-colors hover:border-muted-foreground ${
        align === "end" ? "text-right" : ""
      }`}
    >
      <span
        className={`inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground ${
          align === "end" ? "self-end" : ""
        }`}
      >
        {align === "start" && <KeyHint direction="left" />}
        {label}
        {align === "end" && <KeyHint direction="right" />}
      </span>
      <span className="text-balance leading-snug decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] group-hover:underline">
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
  const title = entry.frontmatter.headline ?? entry.frontmatter.title;
  const date = formatChangelogDate(entry.frontmatter.date);
  const categories = categoriesForTags(entry.frontmatter.tags);
  const sections = getChangelogSections(entry.content);
  const url = new URL(`/changelog/${slug}`, getBaseUrl()).toString();

  return (
    <article className="bg-background">
      <ChangelogKeyboardNav
        olderHref={older ? `/changelog/${older.slug}` : undefined}
        newerHref={newer ? `/changelog/${newer.slug}` : undefined}
      />
      {/* The blog post template's header: breadcrumb, title, one meta line,
          on the cool grey surface, in the same container. */}
      <header className="border-b border-border bg-surface pb-12 pt-32 md:pb-14 md:pt-40">
        <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
          <nav aria-label="Breadcrumb" className="text-[0.9375rem] text-muted-foreground">
            <Link
              href={`/changelog#${changelogAnchor(slug)}`}
              className="font-medium text-foreground decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] hover:underline"
            >
              Changelog
            </Link>
            <span aria-hidden className="mx-2">
              /
            </span>
            <span>{date}</span>
          </nav>
          <h1 className="mt-8 max-w-[24ch] text-balance text-[clamp(1.875rem,1rem+3vw,3.25rem)] leading-[1.1] md:mt-10">
            {title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <time dateTime={entry.frontmatter.date}>{date}</time>
            <ChangelogProductPills categories={categories} linked />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[88rem] gap-x-16 px-4 pb-24 pt-10 sm:px-6 sm:pb-32 md:pt-14 lg:grid-cols-[minmax(0,37.5rem)_16rem] lg:justify-start lg:gap-x-24 xl:gap-x-32 lg:px-10">
        <div className="min-w-0">
          {/* Below the desktop breakpoint there's no sidebar, so the same
              sections open the entry as a plain list. */}
          {sections.length > 1 && (
            <nav
              aria-labelledby="changelog-toc-inline"
              className="mb-10 border-b border-border pb-8 lg:hidden"
            >
              <p id="changelog-toc-inline" className="text-sm font-semibold text-foreground">
                On this page
              </p>
              <ul className="mt-3 space-y-2">
                {sections.map((section) => (
                  <li key={section.url}>
                    <a
                      href={section.url}
                      className="text-pretty text-[0.9375rem] leading-snug text-muted-foreground decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] hover:text-foreground hover:underline"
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
          <div className="changelog-prose prose max-w-none prose-headings:scroll-mt-28 prose-headings:text-balance prose-headings:font-heading prose-h2:mt-16 prose-h2:border-t prose-h2:border-border prose-h2:pt-10 prose-h2:text-2xl prose-h2:leading-snug prose-h3:mt-10 prose-h3:text-lg prose-h3:leading-snug prose-p:text-pretty prose-a:text-prism-cyan-700 dark:prose-a:text-prism-cyan-400 prose-a:decoration-prism-cyan-700/40 dark:prose-a:decoration-prism-cyan-400/40 prose-a:underline-offset-[3px] hover:prose-a:decoration-prism-cyan-700 dark:hover:prose-a:decoration-prism-cyan-400 prose-strong:font-semibold prose-strong:text-foreground prose-li:text-pretty prose-img:rounded-xl prose-img:border prose-img:border-border dark:prose-img:brightness-[0.82] prose-hr:border-border [&>p:first-of-type]:text-lg [&>p:first-of-type]:leading-[1.65] [&>p:first-of-type]:text-foreground [&>p:first-of-type>strong]:font-medium">
            <MDXRemote
              source={rewriteChangelogAssets(entry.content)}
              components={components}
              options={{ mdxOptions: changelogMdxOptions }}
            />
          </div>

          {(newer || older) && (
            <nav aria-label="More changelog entries" className="mt-20 grid gap-4 sm:grid-cols-2">
              {older ? <NeighbourLink entry={older} label="Older entry" align="start" /> : <div />}
              {newer ? <NeighbourLink entry={newer} label="Newer entry" align="end" /> : null}
            </nav>
          )}
        </div>

        {/* The guide pages' rail (components/answer-pages/answer-page.tsx):
            share links, a hairline, then "On this page". */}
        <aside className="hidden lg:block">
          <div
            data-toc-rail
            className="sticky top-28 -ml-2 max-h-[calc(100vh-8rem)] overflow-y-auto pr-3 pl-2 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]"
          >
            <GuideShareList url={url} text={title} />
            {sections.length > 1 && (
              <nav aria-label="On this page" className="mt-4 border-t border-stroke-neutral pt-5">
                <p className="m-0 mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-fd-muted-foreground">
                  <TextIcon aria-hidden className="size-4" />
                  On this page
                </p>
                <GuideToc items={sections} />
              </nav>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
