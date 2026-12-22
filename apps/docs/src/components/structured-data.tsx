import { getBaseUrl, withDocsBasePath } from "@/lib/urls";
import { absoluteCanonicalUrl, resolveCanonicalUrl } from "@/lib/canonical";
import { getPageVersion, withVersionDescription, withVersionTitle } from "@/lib/version-metadata";
import { formatSlugDisplayName } from "@/lib/breadcrumb-utils";
import { getPageTitleText } from "@/lib/page-title";
import type { InferPageType } from "fumadocs-core/source";
import type { source } from "@/lib/source";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import {
  createFaqPageJsonLd,
  extractFaqEntries,
  type FaqScope,
} from "@prisma-docs/ui/lib/faq-structured-data";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type DocsPage = InferPageType<typeof source>;

interface StructuredDataProps {
  page: DocsPage;
}

const sectionTitleCache = new Map<string, string | null>();

function toIsoDate(value: Date | string | undefined) {
  if (!value) return undefined;

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function getContentDirectory(_page: DocsPage) {
  return "content/docs";
}

function getSectionTitle(page: DocsPage, slugs: string[]) {
  if (slugs.length === 0) return undefined;

  const contentDirectory = getContentDirectory(page);
  const cacheKey = `${contentDirectory}:${slugs.join("/")}`;
  const cached = sectionTitleCache.get(cacheKey);

  if (cached !== undefined) {
    return cached ?? undefined;
  }

  const candidatePaths = [
    join(process.cwd(), contentDirectory, ...slugs, "meta.json"),
    join(process.cwd(), contentDirectory, "(index)", ...slugs, "meta.json"),
  ];

  for (const candidatePath of candidatePaths) {
    try {
      const meta = JSON.parse(readFileSync(candidatePath, "utf8")) as { title?: string };
      if (typeof meta.title === "string" && meta.title.trim().length > 0) {
        sectionTitleCache.set(cacheKey, meta.title);
        return meta.title;
      }
    } catch {}
  }

  sectionTitleCache.set(cacheKey, null);
  return undefined;
}

function getBreadcrumbName(page: DocsPage, slugs: string[], index: number) {
  if (index === slugs.length - 1) {
    return getPageTitleText(page.data.title, slugs[index] ?? "Docs");
  }

  return getSectionTitle(page, slugs.slice(0, index + 1)) ?? formatSlugDisplayName(slugs[index]);
}

/** The page's TechArticle JSON-LD; `undefined` fields are left out when serialized. */
export function getTechArticleSchema(page: DocsPage) {
  const baseUrl = getBaseUrl();
  const lastModified = (page.data as { lastModified?: Date | string }).lastModified;
  const datePublished = (page.data as { datePublished?: Date | string }).datePublished;

  // Same version label and canonical the page metadata uses, so the structured
  // data does not repeat a twin's headline or contradict `<link rel=canonical>`.
  const pageVersion = getPageVersion(page.url);
  const canonical = resolveCanonicalUrl(page.url, (page.data as { canonical?: string }).canonical);

  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: withVersionTitle(
      (page.data as any).metaTitle ?? getPageTitleText(page.data.title, page.url),
      pageVersion,
    ),
    description: withVersionDescription(
      (page.data as any).metaDescription ?? page.data.description,
      pageVersion,
    ),
    url: `${baseUrl}${withDocsBasePath(page.url)}`,
    // Only a page's own publish date: its last-change date is not when it was
    // first published, so the field is omitted when the page sets none.
    datePublished: toIsoDate(datePublished),
    dateModified: toIsoDate(lastModified),
    author: {
      "@type": "Organization",
      name: "Prisma Data, Inc.",
      url: "https://www.prisma.io",
    },
    publisher: {
      "@type": "Organization",
      name: "Prisma",
      url: "https://www.prisma.io",
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": absoluteCanonicalUrl(canonical, baseUrl),
    },
  };
}

export function TechArticleSchema({ page }: StructuredDataProps) {
  return <JsonLd id="tech-article-structured-data" data={getTechArticleSchema(page)} />;
}

export function BreadcrumbSchema({ page }: StructuredDataProps) {
  const baseUrl = getBaseUrl();
  const breadcrumbItems = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: baseUrl,
    },
  ];

  let currentPath = "";
  page.slugs.forEach((_, index) => {
    const slugs = page.slugs.slice(0, index + 1);
    currentPath = `/${slugs.join("/")}`;

    breadcrumbItems.push({
      "@type": "ListItem",
      position: index + 2,
      name: getBreadcrumbName(page, slugs, index),
      item: `${baseUrl}${withDocsBasePath(currentPath)}`,
    });
  });

  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  return <JsonLd id="breadcrumb-structured-data" data={schema} />;
}

/**
 * Pages that carry FAQPage JSON-LD, keyed by docs URL (without the /docs base
 * path), and where on the page their questions are. Each page shows these
 * questions as headings with the answer under them; the JSON-LD is read from
 * the page's Markdown rendition (its `.md` URL), so it repeats them word for
 * word. Answers that hold code, tables or tabs are left out. Enabled on these
 * pages first; others can be added once the output has been checked on them.
 */
export const DOCS_FAQ_STRUCTURED_DATA: Readonly<Record<string, FaqScope>> = {
  "/postgres/faq": { kind: "page" },
  "/compute/faq": { kind: "page" },
  "/postgres/import-from-existing-database": {
    kind: "page",
    // create-db's lifetime is whatever the tool prints when it creates the
    // database; the structured data does not repeat a fixed figure for it.
    exclude: ["Can I try it without an account?"],
  },
};

/** The page's FAQPage JSON-LD, or null when it is not enabled or has no questions. */
export async function getFaqSchema(page: DocsPage) {
  const scope = DOCS_FAQ_STRUCTURED_DATA[page.url];
  if (!scope) return null;

  // Loaded here rather than at the top: it pulls in the content source, which
  // the TechArticle and breadcrumb helpers (and their tests) do not need.
  const { getLLMText } = await import("@/lib/get-llm-text");
  const canonical = resolveCanonicalUrl(page.url, (page.data as { canonical?: string }).canonical);
  return createFaqPageJsonLd({
    url: absoluteCanonicalUrl(canonical, getBaseUrl()),
    name: getPageTitleText(page.data.title, page.url),
    entries: extractFaqEntries(await getLLMText(page), scope),
  });
}

export async function FaqSchema({ page }: StructuredDataProps) {
  const schema = await getFaqSchema(page);
  return schema ? <JsonLd id="faq-structured-data" data={schema} /> : null;
}
