import type { MetadataRoute } from "next";
import { source } from "@/lib/source";
import { getBaseUrl, withDocsBasePath } from "@/lib/urls";
import { isSelfCanonicalDocsPage, redirectedDocsPages } from "@/lib/sitemap-policy";

export const revalidate = 3600;

function isLegacyPage(url: string) {
  return (
    url.startsWith("/v6") ||
    url.startsWith("/orm/v6") ||
    url === "/v7" ||
    url.startsWith("/v7/") ||
    url.startsWith("/orm/v7") ||
    url.startsWith("/cli/v7") ||
    url.startsWith("/guides/v7")
  );
}

function getPriority(url: string, slugCount: number) {
  if (isLegacyPage(url)) return 0.4;
  if (slugCount === 0) return 1.0;
  if (slugCount === 1) return 0.8;
  return 0.5;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const url = (path: string): string => new URL(withDocsBasePath(path), baseUrl).toString();

  return Promise.all(
    source
      .getPages()
      .filter((page) => !(page.data as { noindex?: boolean }).noindex)
      .filter((page) => !redirectedDocsPages.has(withDocsBasePath(page.url)))
      .filter((page) =>
        isSelfCanonicalDocsPage(
          { url: page.url, data: page.data as { canonical?: string } },
          baseUrl,
        ),
      )
      .map(async (page) => {
        const lastModified = (await pageContent(page.data)).lastModified;

        return {
          url: url(page.url),
          lastModified: lastModified ? new Date(lastModified) : undefined,
          changeFrequency: "weekly",
          priority: getPriority(page.url, page.slugs.length),
        } as MetadataRoute.Sitemap[number];
      }),
  );
}
import { pageContent } from "@prisma-docs/ui/lib/page-content";
