import { DatabaseCrumb } from "@/components/database-switcher";
import { pageContent } from "@prisma-docs/ui/lib/page-content";
import { getPageImage, source } from "@/lib/source";
import { getPageTitleText } from "@/lib/page-title";
import { getBaseUrl, withDocsBasePath, withMarkdownPath } from "@/lib/urls";
import { resolveCanonicalUrl } from "@/lib/canonical";
import { getPageVersion, withVersionDescription, withVersionTitle } from "@/lib/version-metadata";
import { Badge } from "@prisma/eclipse";
import { notFound } from "next/navigation";
import { getMDXComponents } from "@/mdx-components";
import { PackedArticle } from "@/components/packed-article";
import { hasPackedArticle, packArticle } from "@/lib/pack-article";
import type { Metadata } from "next";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { CopyPromptButton, PageActions, PageActionsList } from "@/components/page-actions";
import { getPromptContent } from "@/lib/get-prompt-content";
import { getPageFooterItems } from "@/lib/page-footer-items";
import { cn } from "@prisma-docs/ui/lib/cn";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  EditOnGitHub,
  PageLastUpdate,
} from "@/components/layout/notebook/page";
import { TechArticleSchema, BreadcrumbSchema, FaqSchema } from "@/components/structured-data";

interface PageParams {
  slug?: string[];
}

export default async function Page({ params }: { params: Promise<PageParams> }) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();

  const content = await pageContent(page.data);
  const MDX = content.body;
  const mdxComponents = getMDXComponents({ a: createRelativeLink(source, page) });
  const lastModified = (content as { lastModified?: Date }).lastModified;

  const aiPromptSlug = (page.data as { aiPrompt?: string }).aiPrompt;
  const promptContent = aiPromptSlug ? await getPromptContent(aiPromptSlug) : null;
  const hideSidebar = (page.data as { hideSidebar?: boolean }).hideSidebar;
  const pageVersion = getPageVersion(page.url);

  // The landing page sends readers down chosen paths, so it has no
  // previous / next links.
  const footerItems = page.slugs.length === 0 ? {} : getPageFooterItems(source.pageTree, page.url);
  const hasFooterNav = Boolean(footerItems.previous || footerItems.next);

  return (
    <>
      {hideSidebar && (
        // Server-rendered so the sidebar never flashes in. Desktop-only: the
        // mobile drawer stays available behind the hamburger. Pages remain in
        // nav, search, sitemap, and llms.txt. The header shows search, Ask AI
        // and the theme toggle, which otherwise live in the sidebar.
        <style>{`@media (min-width: 768px){
#nd-notebook-layout{--fd-sidebar-col:0px !important}
#nd-sidebar,#nd-notebook-layout div:has(> #nd-sidebar){display:none !important}
#nd-subnav [data-no-sidebar-controls]{display:flex !important}
}`}</style>
      )}
      {/* The hidden llms.txt directive for AI agents lives in the root layout
          (src/app/layout.tsx) as the first child of <body> — agent-readiness
          audits require it near the top of the HTML, before the sidebar. */}
      <TechArticleSchema page={{ ...page, data: content }} />
      <BreadcrumbSchema page={page} />
      <FaqSchema page={page} />
      <DocsPage
        // The page's path above the title (section › group › folder), as
        // quiet links: where the page sits, and a way back up.
        // Not on the docs home, where the path would only say "Getting
        // started › Start" above "Get started with Prisma".
        breadcrumb={{
          enabled: page.slugs.length > 0,
          includeRoot: true,
          includeSeparator: true,
          // On pages whose examples come in several databases, the path ends
          // with the database they show: ORM › Data modeling › PostgreSQL.
          trailing: <DatabaseCrumb />,
        }}
        tableOfContent={{
          style: "normal",
          // Page actions as a quiet list at the top of the right column
          // (Supabase-style), so the title area stays calm. Below xl that
          // column is hidden and the pill row under the summary takes over.
          header: (
            <div className="mb-5 border-b pb-4" data-markdown-ignore>
              <PageActionsList
                markdownUrl={withMarkdownPath(page.url)}
                absoluteMarkdownUrl={new URL(withMarkdownPath(page.url), getBaseUrl()).toString()}
                canCopy={!page.url.startsWith("/rest-api/endpoints")}
                fullPrompt={promptContent?.fullPrompt}
              />
            </div>
          ),
        }}
        toc={content.toc}
        full={page.data.full}
        // Page actions in the page's top-right corner, on the breadcrumb row,
        // so the title keeps the full width. From xl the right column's list
        // takes over, except on full-width pages, which have no right column.
        actions={
          <div
            className={cn(
              "ms-auto flex flex-row flex-wrap items-center gap-2",
              !page.data.full && "xl:hidden",
            )}
            data-markdown-ignore
          >
            {promptContent && <CopyPromptButton fullPrompt={promptContent.fullPrompt} />}
            <PageActions
              markdownUrl={withMarkdownPath(page.url)}
              absoluteMarkdownUrl={new URL(withMarkdownPath(page.url), getBaseUrl()).toString()}
              canCopy={!page.url.startsWith("/rest-api/endpoints")}
            />
          </div>
        }
        // Resolved here rather than in the client footer: it is the only
        // consumer of the page tree's `description`, and keeping it on the
        // client meant shipping every page's description in the RSC payload
        // of every page. Same two cards, same subtitles.
        //
        // The landing page sends readers down chosen paths, so it has no
        // previous / next links (its "next" would just be the next sidebar
        // entry). Every page closes with one quiet line: edit link and date.
        footer={{
          items: footerItems,
          children: (
            <div
              // One hairline, not two: under previous / next the links' own
              // top rules already close the article, so the line only draws
              // its rule when there are none (the landing page).
              className={cn(
                "mt-6 flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2",
                !hasFooterNav && "border-t pt-5",
              )}
              data-markdown-ignore
            >
              <EditOnGitHub
                href={`https://github.com/prisma/docs/edit/main/apps/docs/content/docs/${page.path}`}
              />
              {lastModified && <PageLastUpdate date={lastModified} />}
            </div>
          ),
        }}
      >
        <div className="flex flex-row flex-wrap items-center gap-3 pt-2">
          <DocsTitle>{page.data.title}</DocsTitle>
          {/* Versioned trees (`/orm/v6`, `/cli/v7`, ...) repeat the title of
              their twin in every other tree, so the page carries the version
              as a visible signal next to — never inside — the <h1>. */}
          {pageVersion && (
            <Badge
              color="neutral"
              label={pageVersion.label}
              size="md"
              // `rounded-full!`: the eclipse badge ships `rounded-square`,
              // which tailwind-merge cannot collapse without the important
              // flag. Same pattern as the sidebar badges.
              className="shrink-0 rounded-full!"
              data-markdown-ignore
            />
          )}
        </div>
        <DocsDescription className={cn("mb-0", !page.data.full && "xl:mb-3")}>
          {page.data.description}
        </DocsDescription>
        <DocsBody>
          {hasPackedArticle(page.url) ? (
            packArticle(await MDX({ components: mdxComponents }), mdxComponents, (data) => (
              <PackedArticle data={data} />
            ))
          ) : (
            <MDX components={mdxComponents} />
          )}
        </DocsBody>
      </DocsPage>
    </>
  );
}

// Omit the generator in Composer: returning [] opts into ISR, which would
// accumulate all article HTML/RSC on Compute's 1 GB filesystem.
export const generateStaticParams =
  process.env.COMPOSER_BUILD === "1" ? undefined : async () => source.generateParams();

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();

  // Versioned pages share their frontmatter title and description with their
  // twin in every other version tree, so the version is folded into both. The
  // `| Prisma Documentation` template lives in the root layout and is untouched.
  const pageVersion = getPageVersion(page.url);
  const title = withVersionTitle(
    page.data.metaTitle ?? getPageTitleText(page.data.title, page.url),
    pageVersion,
  );
  const description = withVersionDescription(
    page.data.metaDescription ?? page.data.description,
    pageVersion,
  );
  const noindex = (page.data as { noindex?: boolean }).noindex;
  const canonical = resolveCanonicalUrl(page.url, (page.data as { canonical?: string }).canonical);

  return {
    title,
    description,
    ...(noindex && { robots: { index: false, follow: true } }),
    alternates: {
      canonical,
      // The page's Markdown rendition, for agents that look for one before
      // parsing the HTML. next.config.mjs sends the same URL in a Link header.
      types: {
        "text/markdown": withMarkdownPath(page.url, "md"),
      },
    },
    openGraph: {
      siteName: "Prisma",
      title,
      description,
      url: withDocsBasePath(page.url),
      images: withDocsBasePath(page.data.image ?? getPageImage(page).url),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
