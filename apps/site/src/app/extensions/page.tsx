import Link from "next/link";
import { ArrowRight, ArrowUpRight, ListPlus, Puzzle } from "lucide-react";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { extensions } from "@prisma-docs/ui/data/extensions";
import { SpectralHeaderBackdrop } from "@/components/brand/spectral-header-backdrop";
import { MONO } from "@/components/extensions/mono";
import { NpmMark } from "@/components/extensions/npm-mark";
import { ExtensionsDirectory } from "@/components/extensions/directory";
import { FeaturedExtensions } from "@/components/extensions/featured";
import { LINK_UNDERLINE } from "@/components/extensions/extension-card";
import { createPageMetadata } from "@/lib/page-metadata";
import { createCollectionPageStructuredData } from "@/lib/structured-data";

const PAGE_TITLE = "Prisma 8 Extensions | Databases, column types, indexes, and middleware";
const PAGE_DESCRIPTION =
  "Every package that plugs into Prisma ORM 8: PostgreSQL, MongoDB, and SQLite support, pgvector, PostGIS, typed JSON, multi-tenancy, and caching, by Prisma and the community.";
const DOCS_EXTENSIONS = "https://www.prisma.io/docs/orm/extensions/using-extensions";
const DOCS_PUBLISH = "https://www.prisma.io/docs/orm/extensions#publish-your-own";
const NPM_KEYWORD_SEARCH = "https://www.npmjs.com/search?q=keywords:prisma-orm-extension";
const REGISTRY_SOURCE = "https://github.com/prisma/web/tree/main/packages/ui/src/data/extensions";
const INLINE_LINK = `text-foreground underline ${LINK_UNDERLINE}`;

/**
 * The header's two actions: plain semibold text with a small arrow. On hover
 * the page's cyan link underline appears and the arrow slides along.
 */
const HEADER_ACTION = `group/action inline-flex items-center gap-1 font-semibold text-foreground ${LINK_UNDERLINE} hover:underline focus-visible:underline`;
const HEADER_ARROW = "size-4 transition-transform group-hover/action:translate-x-0.5";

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
      <>
        The developer docs cover an extension&apos;s entry points, its name, and how to publish it.
      </>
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
        Every community extension lists the <code className={MONO}>prisma-orm-extension</code>{" "}
        keyword in its <code className={MONO}>package.json</code>.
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
        The form opens the pull request for you. Listings live in{" "}
        <a href={REGISTRY_SOURCE} className={INLINE_LINK} rel="noopener noreferrer">
          prisma/web
        </a>
        .
      </>
    ),
  },
];

// /extensions: the changelog's header over a marketplace-style directory.
export default function ExtensionsPage() {
  return (
    <>
      <JsonLd id="extensions-collection" data={structuredData} />

      <header className="relative overflow-hidden bg-white pb-12 pt-32 md:pb-14 md:pt-40">
        <SpectralHeaderBackdrop />
        {/* Same container as the changelog header, so the two line up. */}
        <div className="relative mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
          <h1 className="text-[clamp(2.5rem,5vw,3.75rem)] leading-[1.05]">Extensions</h1>
          <p className="mt-5 max-w-[60ch] text-pretty text-lg leading-relaxed text-muted-foreground">
            Databases, column types, indexes, query operations, and middleware for Prisma ORM 8.
            Each one is an npm package you install and register in your config.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link href="/extensions/submit" className={HEADER_ACTION}>
              Submit an extension
              <ArrowRight aria-hidden className={HEADER_ARROW} />
            </Link>
            <a href={DOCS_EXTENSIONS} className={HEADER_ACTION}>
              How extensions work
              <ArrowRight aria-hidden className={HEADER_ARROW} />
            </a>
          </div>
        </div>
      </header>

      <section className="bg-white pb-16 pt-8 lg:pt-12">
        <div className="mx-auto flex max-w-[88rem] flex-col gap-16 px-4 sm:px-6 lg:px-10">
          <ExtensionsDirectory
            entries={extensions}
            featured={<FeaturedExtensions entries={extensions} />}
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
