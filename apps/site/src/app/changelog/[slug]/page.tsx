import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote, type MDXRemoteProps } from "next-mdx-remote/rsc";
import { rehypeCode, remarkGfm } from "fumadocs-core/mdx-plugins";
import { ChevronDown, Text as TextIcon } from "lucide-react";
import { GuideShareList } from "@/components/answer-pages/guide-share-list";
import { GuideToc } from "@/components/answer-pages/guide-toc";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { ArrowRight } from "@/components/icons/forma";
import { getContentSlugs } from "@/lib/content";
import {
  type ChangelogFrontmatter,
  changelogAnchor,
  formatChangelogDate,
  getChangelogEntry,
  getChangelogNeighbours,
  rewriteChangelogAssets,
} from "@/lib/changelog";
import { remarkChangelogHeadingIds, tableOfContents } from "@/lib/changelog-headings";
import { categoriesForTags } from "@/lib/changelog-meta";
import { ChangelogProductPills } from "@/components/sections/changelog-product-pills";
import { ChangelogCodeBlock, CopyLinkButton } from "@/components/sections/changelog-copy";
import { ChangelogKeyboardNav } from "@/components/sections/changelog-keyboard-nav";
import { getBaseUrl } from "@/lib/url";

type Props = {
  params: Promise<{ slug: string }>;
};

// next-mdx-remote ships no syntax highlighting of its own, so code blocks
// rendered plain `<pre><code>`. Reuse fumadocs' rehype-code (the docs app's
// pipeline: shiki, github-light/github-dark as `--shiki-*` CSS variables,
// consumed in globals.css) and fall back to plain text for fences like
// ```npm whose language shiki does not know. remarkChangelogHeadingIds gives
// each h2 and h3 the id the index's highlight links and the table of contents
// point at. Without remarkGfm a table renders as a paragraph of pipes.
const mdxOptions: NonNullable<MDXRemoteProps["options"]>["mdxOptions"] = {
  remarkPlugins: [remarkGfm, remarkChangelogHeadingIds],
  rehypePlugins: [[rehypeCode, { icon: false, tab: false, fallbackLanguage: "plaintext" }]],
};

// Section headings carry a copy-link button after their text (shown on hover
// or focus, always on touch screens), so a team member can share a link to
// one part of a release.
function sectionHeading(Tag: "h2" | "h3") {
  return function SectionHeading({ id, children, ...props }: React.ComponentProps<"h2">) {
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
  // It takes focus so the arrow keys can scroll it.
  table: (props: React.ComponentProps<"table">) => (
    <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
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
        className="hidden h-5 min-w-5 items-center justify-center rounded border border-border bg-white px-1 font-sans text-xs font-medium text-muted-foreground transition-colors group-hover:border-muted-foreground group-hover:text-foreground [@media(hover:hover)]:inline-flex"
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
  const toc = tableOfContents(entry.content).map(({ id, text }) => ({
    url: `#${id}`,
    title: text,
  }));
  const url = new URL(`/changelog/${slug}`, getBaseUrl()).toString();

  return (
    <article className="bg-white">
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
          {/* Below lg the rail is hidden, so the same contents sit in a
              collapsed list above the body, as on guides. */}
          {toc.length > 1 && (
            <details className="group mb-10 rounded-lg border border-stroke-neutral lg:hidden">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 px-4 py-3 text-sm font-medium text-fd-muted-foreground transition-colors duration-[120ms] ease-out hover:text-fd-foreground motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
                <TextIcon aria-hidden className="size-4" />
                On this page
                <ChevronDown
                  aria-hidden
                  className="ml-auto size-4 transition-transform duration-150 ease-out group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <div className="border-t border-stroke-neutral px-4 py-3">
                <GuideToc items={toc} />
              </div>
            </details>
          )}
          {/* Restrained reading hierarchy for a long entry: a slightly larger lede
            paragraph, a hairline above each h2 so sections read as sections,
            quieter h3s for the per-product groups under Fixes, and inline code
            toned down from the preset's chip (see globals.css) so bullets full
            of identifiers do not shout. */}
          <div className="changelog-prose prose max-w-none prose-headings:scroll-mt-28 prose-headings:text-balance prose-headings:font-heading prose-h2:mt-16 prose-h2:border-t prose-h2:border-border prose-h2:pt-10 prose-h2:text-2xl prose-h2:leading-snug prose-h3:mt-10 prose-h3:text-lg prose-h3:leading-snug prose-p:text-pretty prose-a:text-prism-cyan-700 prose-a:decoration-prism-cyan-700/40 prose-a:underline-offset-[3px] hover:prose-a:decoration-prism-cyan-700 prose-strong:font-semibold prose-strong:text-foreground prose-li:text-pretty prose-img:rounded-xl prose-img:border prose-img:border-border prose-hr:border-border [&>p:first-of-type]:text-lg [&>p:first-of-type]:leading-[1.65] [&>p:first-of-type]:text-foreground [&>p:first-of-type>strong]:font-medium">
            <MDXRemote
              source={rewriteChangelogAssets(entry.content)}
              components={components}
              options={{ mdxOptions }}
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
          <div className="sticky top-28 -ml-2 max-h-[calc(100vh-8rem)] overflow-y-auto pr-3 pl-2 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]">
            <GuideShareList url={url} text={title} />
            {toc.length > 1 && (
              <nav aria-label="On this page" className="mt-4 border-t border-stroke-neutral pt-5">
                <p className="m-0 mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-fd-muted-foreground">
                  <TextIcon aria-hidden className="size-4" />
                  On this page
                </p>
                <GuideToc items={toc} />
              </nav>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
