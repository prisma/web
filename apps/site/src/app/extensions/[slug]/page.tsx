import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import {
  extensions,
  getExtensionBySlug,
  isDatabase,
  isMiddleware,
} from "@prisma-docs/ui/data/extensions";
import {
  UTILITY_HEADER_ACTION,
  UTILITY_HEADER_ARROW,
  UtilityPageHeader,
} from "@/components/brand/utility-page-header";
import { highlightLines } from "@/components/extensions/highlight";
import { InstallTabs } from "@/components/extensions/detail/install-tabs";
import { LABEL, LINK_UNDERLINE } from "@/components/extensions/extension-card";
import { ExtensionTile } from "@/components/extensions/extension-tile";
import { NpmOutlineMark } from "@/components/extensions/npm-mark";
import { Github } from "@/components/icons/forma";
import { InlineCode } from "@/components/extensions/inline-code";
import { getExtensionKind, type ExtensionKind } from "@/components/extensions/kinds";
import { MONO } from "@/components/extensions/mono";
import { getUsageSnippets } from "@/components/extensions/usage-snippets";
import {
  EDIT_LISTING_URL,
  FactList,
  getFacts,
  getLinks,
} from "@/components/extensions/detail/facts";
import { SetupSteps } from "@/components/extensions/detail/setup-steps";
import { getMonthlyDownloads } from "@/lib/extensions/downloads";
import { createPageMetadata } from "@/lib/page-metadata";
import {
  createBreadcrumbStructuredData,
  createSoftwareApplicationStructuredData,
} from "@/lib/structured-data";
import { cn } from "@/lib/utils";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return extensions.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = getExtensionBySlug(slug);
  if (!entry) return {};
  const maintainer =
    entry.source === "official" ? "maintained by Prisma" : `maintained by ${entry.author.name}`;
  return createPageMetadata({
    title: `${entry.name} | Prisma 8 extension`,
    description: `${entry.tldr} ${entry.package} for Prisma ORM 8, ${maintainer}.`,
    path: `/extensions/${entry.slug}`,
    ogKicker: "Prisma 8 extension",
  });
}

/** The directory's type filter, named as a collection, for the breadcrumb. */
const KIND_PLURALS: Record<ExtensionKind, string> = {
  database: "Databases",
  "column-types": "Column types",
  middleware: "Middleware",
};

const BREADCRUMB_LINK = "transition-colors hover:text-foreground";

function BreadcrumbSeparator() {
  return (
    <li aria-hidden role="presentation" className="inline-flex items-center [&>svg]:size-3.5">
      <ChevronRight aria-hidden />
    </li>
  );
}

const PACKAGE_MANAGERS = [
  { manager: "npm", verb: "install" },
  { manager: "pnpm", verb: "add" },
  { manager: "yarn", verb: "add" },
  { manager: "bun", verb: "add" },
];

const TEXT_LINK = `font-medium text-foreground underline ${LINK_UNDERLINE}`;

const DOCS_EXTENSIONS = "https://www.prisma.io/docs/orm/extensions/using-extensions";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-heading text-xl font-semibold text-foreground sm:text-2xl">{children}</h2>
  );
}

// /extensions/[slug]: the utility page header (as on /extensions and
// /extensions/submit), then what the extension does and its setup steps, with
// the install command and the facts in the submit page's sidebar.
export default async function ExtensionPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const entry = getExtensionBySlug(slug);
  if (!entry) notFound();

  const snippets = getUsageSnippets(entry);
  const downloads = await getMonthlyDownloads(entry.package);
  const facts = getFacts(entry, downloads);
  const kind = getExtensionKind(entry);
  const isPack = entry.source === "official" && !isMiddleware(entry) && !isDatabase(entry);

  const structuredData = createSoftwareApplicationStructuredData({
    path: `/extensions/${entry.slug}`,
    name: `${entry.name} for Prisma 8`,
    description: entry.tldr,
  });

  const installCommands = PACKAGE_MANAGERS.map(({ manager, verb }) => {
    const command = `${manager} ${verb} ${entry.package}`;
    return { manager, command, tokens: highlightLines(command, "bash")[0] ?? [] };
  });

  return (
    <>
      <JsonLd id="extension-software-application" data={structuredData} />
      <JsonLd
        id="extension-breadcrumb"
        data={createBreadcrumbStructuredData([
          { name: "Extensions", path: "/extensions" },
          { name: KIND_PLURALS[kind], path: `/extensions?type=${kind}` },
          { name: entry.name, path: `/extensions/${entry.slug}` },
        ])}
      />

      <UtilityPageHeader
        eyebrow={
          // Eclipse's Breadcrumb (eclipse.prisma.io/docs/components/breadcrumb).
          <nav aria-label="Breadcrumb">
            <ol className="m-0 flex list-none flex-wrap items-center gap-1 break-words p-0 text-sm text-muted-foreground sm:gap-1.5">
              <li className="inline-flex items-center gap-1.5">
                <Link href="/extensions" className={BREADCRUMB_LINK}>
                  Extensions
                </Link>
              </li>
              <BreadcrumbSeparator />
              <li className="inline-flex items-center gap-1.5">
                <Link href={`/extensions?type=${kind}`} className={BREADCRUMB_LINK}>
                  {KIND_PLURALS[kind]}
                </Link>
              </li>
              <BreadcrumbSeparator />
              <li className="inline-flex items-center gap-1.5">
                <span aria-current="page" className="font-normal text-foreground">
                  {entry.name}
                </span>
              </li>
            </ol>
          </nav>
        }
        title={
          <span className="flex items-center gap-4">
            <ExtensionTile entry={entry} className="size-12 [&_img]:size-10" />
            <span className="min-w-0 break-words">{entry.name}</span>
          </span>
        }
        lead={entry.tldr}
      >
        {getLinks(entry).map((link) => {
          const Arrow = link.external ? ArrowUpRight : ArrowRight;
          return (
            <a
              key={link.label}
              href={link.href}
              rel={link.external ? "noopener noreferrer" : undefined}
              className={cn(UTILITY_HEADER_ACTION, link.mark && "gap-1.5")}
            >
              {link.mark === "github" ? (
                <Github aria-hidden className="size-[1.125rem]" />
              ) : link.mark === "npm" ? (
                <NpmOutlineMark className="size-[1.125rem] [stroke-width:1]" />
              ) : null}
              {link.label}
              <Arrow aria-hidden className={UTILITY_HEADER_ARROW} />
            </a>
          );
        })}
      </UtilityPageHeader>

      <section className="bg-white pb-20 pt-8 lg:pb-24 lg:pt-12">
        {/* The submit page's grid, its main column widened from 44rem to 52rem so the
            setup examples fit without scrolling sideways. */}
        <div className="mx-auto grid max-w-[88rem] gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,52rem)_minmax(0,22rem)] lg:justify-between lg:px-10 xl:grid-cols-[minmax(0,52rem)_minmax(0,24rem)]">
          <div className="flex min-w-0 flex-col gap-12">
            <div className="flex flex-col gap-4">
              <SectionTitle>What it does</SectionTitle>
              <p className="max-w-[70ch] leading-relaxed text-foreground">
                <InlineCode text={entry.description} />
              </p>
            </div>
            <div className="flex flex-col gap-6">
              <SectionTitle>Set it up</SectionTitle>
              <SetupSteps
                entry={entry}
                snippets={snippets}
                includeInstall={false}
                after={
                  isPack ? (
                    <>
                      Then run <code className={MONO}>npx prisma@latest db init</code>, or{" "}
                      <code className={MONO}>db update</code> on an existing database. The extension
                      ships its own migration for anything the database needs installed. Full
                      walkthrough in the{" "}
                      <a href={DOCS_EXTENSIONS} className={TEXT_LINK}>
                        extensions docs
                      </a>
                      .
                    </>
                  ) : null
                }
              />
            </div>
          </div>

          {/* The submit page's sidebar: label headings over plain text, no
              cards. On mobile the install block comes before the content and
              the details after it. */}
          <aside className="contents lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-10 lg:self-start">
            <div className="max-lg:-order-1">
              <h2 className={cn(LABEL, "mb-3")}>Install</h2>
              <InstallTabs commands={installCommands} />
            </div>
            <div>
              <h2 className={cn(LABEL, "mb-3")}>Details</h2>
              <FactList facts={facts} />
              <p className="mt-5 text-sm text-muted-foreground">
                Wrong or out of date?{" "}
                <a href={EDIT_LISTING_URL} className={TEXT_LINK} rel="noopener noreferrer">
                  <Github aria-hidden className="mr-1 inline-block size-4 align-[-0.1875em]" />
                  Edit the listing
                  <span className="sr-only"> on GitHub</span>
                </a>
                .
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
