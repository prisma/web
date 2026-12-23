import Link from "next/link";
import { ArrowRight, ArrowUpRight, ListPlus, Puzzle } from "lucide-react";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { extensions } from "@prisma-docs/ui/data/extensions";
import {
  UTILITY_HEADER_ACTION,
  UTILITY_HEADER_ARROW,
  UtilityPageHeader,
} from "@/components/brand/utility-page-header";
import { MONO } from "@/components/extensions/mono";
import { NpmMark } from "@/components/extensions/npm-mark";
import { ExtensionsDirectory } from "@/components/extensions/directory";
import { FeaturedExtensions } from "@/components/extensions/featured";
import { LINK_UNDERLINE } from "@/components/extensions/extension-card";
import { getMonthlyDownloadsFor } from "@/lib/extensions/downloads";
import { isBlogPostPublished, PRISMA_ORM_8_POST } from "@/lib/blog-post-published";
import { createPageMetadata } from "@/lib/page-metadata";
import { createCollectionPageStructuredData } from "@/lib/structured-data";

const PAGE_TITLE = "Prisma 8 Extensions | Databases, column types, indexes, and middleware";
const PAGE_DESCRIPTION =
  "Every package that plugs into Prisma ORM 8: PostgreSQL, MongoDB, MySQL, MariaDB, and SQLite support, pgvector, PostGIS, typed JSON, multi-tenancy, and caching, by Prisma and the community.";
const DOCS_EXTENSIONS = "https://www.prisma.io/docs/orm/extensions/using-extensions";
const DOCS_PUBLISH = "https://www.prisma.io/docs/orm/extensions#publish-your-own-extension";
const NPM_KEYWORD_SEARCH = "https://www.npmjs.com/search?q=keywords:prisma-orm-extension";

export const metadata = createPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: "/extensions",
  ogKicker: "Prisma 8 Extensions",
});

const structuredData = createCollectionPageStructuredData({
  path: "/extensions",
  name: "Prisma 8 Extensions",
  description: PAGE_DESCRIPTION,
  items: extensions.map((entry) => ({
    url: `/extensions/${entry.slug}`,
    name: entry.name,
    description: entry.tldr,
  })),
});

const BUILD_YOUR_OWN = [
  {
    title: "Build an extension",
    href: DOCS_PUBLISH,
    icon: Puzzle,
    external: false,
    body: (
      <>The Prisma ORM docs explain how to write an extension, name it, and publish it to npm.</>
    ),
  },
  {
    title: "Find more on npm",
    href: NPM_KEYWORD_SEARCH,
    icon: NpmMark,
    // npm red, shown while the row is hovered, like the extension logos.
    hover: "group-hover/item:text-[#cb3837]",
    external: true,
    body: (
      <>
        Search npm for the <code className={MONO}>prisma-orm-extension</code> keyword to find
        extensions that aren&apos;t listed here yet.
      </>
    ),
  },
  {
    title: "List yours here",
    href: "/extensions/submit",
    icon: ListPlus,
    external: false,
    body: (
      <>
        Fill in a short form and post the GitHub issue it prepares, or hand a prompt to your coding
        agent, which opens a pull request.
      </>
    ),
  },
];

// /extensions: the changelog's header over a marketplace-style directory.
export default async function ExtensionsPage() {
  const [downloads, launchPostLive] = await Promise.all([
    getMonthlyDownloadsFor(extensions.map((entry) => entry.package)),
    // The lead links "Prisma ORM 8" to its launch post once the post is published.
    isBlogPostPublished(PRISMA_ORM_8_POST),
  ]);

  return (
    <>
      <JsonLd id="extensions-collection" data={structuredData} />

      <UtilityPageHeader
        title="Extensions"
        lead={
          <>
            Extensions add to{" "}
            {launchPostLive ? (
              <a href={PRISMA_ORM_8_POST} className={`text-foreground underline ${LINK_UNDERLINE}`}>
                Prisma ORM 8
              </a>
            ) : (
              "Prisma ORM 8"
            )}
            : support for a database, new column types with their indexes and queries, and
            middleware. Each one is an npm package. How extensions work shows how to install one and
            add it to your project.
          </>
        }
      >
        <Link href="/extensions/submit" className={UTILITY_HEADER_ACTION}>
          Submit an extension
          <ArrowRight aria-hidden className={UTILITY_HEADER_ARROW} />
        </Link>
        <a href={DOCS_EXTENSIONS} className={UTILITY_HEADER_ACTION}>
          How extensions work
          <ArrowRight aria-hidden className={UTILITY_HEADER_ARROW} />
        </a>
      </UtilityPageHeader>

      <section className="bg-background pb-16 pt-8 lg:pt-12">
        <div className="mx-auto flex max-w-[88rem] flex-col gap-16 px-4 sm:px-6 lg:px-10">
          <ExtensionsDirectory
            entries={extensions}
            downloads={downloads}
            featured={
              <FeaturedExtensions entries={extensions} downloads={downloads} now={new Date()} />
            }
          />
        </div>
      </section>

      {/* Not a card: a strip across the page on the cool grey surface (Eclipse's
          canvas), with each title an always-underlined link and an
          arrow that says where it goes (↗ leaves the site). */}
      <section aria-labelledby="make-your-own" className="bg-surface py-12 sm:py-16">
        <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
          <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 sm:mb-6">
            <h2 id="make-your-own" className="font-heading text-xl font-semibold sm:text-2xl">
              Make your own
            </h2>
            <span className="text-sm text-muted-foreground">
              Build, publish, and list an extension
            </span>
          </div>
          <ul className="grid gap-8 md:grid-cols-3 md:gap-6">
            {BUILD_YOUR_OWN.map(({ title, href, icon: Icon, external, body, ...item }) => {
              const Arrow = external ? ArrowUpRight : ArrowRight;
              return (
                <li key={title} className="group/item flex gap-4">
                  <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground"
                  >
                    <Icon
                      className={`size-4 transition-colors ${"hover" in item ? item.hover : ""}`}
                    />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-semibold">
                      <a
                        href={href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className={`group/own inline-flex items-center gap-1 text-foreground underline ${LINK_UNDERLINE} hover:decoration-prism-cyan-500`}
                      >
                        {title}
                        <Arrow
                          aria-hidden
                          className="size-4 transition-transform group-hover/own:translate-x-0.5"
                        />
                        {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                      </a>
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
