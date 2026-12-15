import path from "node:path";
import { changelogSource } from "@/lib/changelog-source";
import { getBaseUrl } from "@/lib/url";
import { isLandingPath } from "@/lib/landing-routes";
import { extensions } from "@prisma-docs/ui/data/extensions";
import { loadTemplates } from "@/app/apps/_lib/manifest";
import { getAnswerEntries } from "./answer-page-content";
import { getDataguideSitemapPaths } from "./sitemap-dataguide";
import { getGitFileDates, getRouteLastModified } from "./sitemap-lastmod";
import { collectPageRoutes } from "./sitemap-routes";

type SitemapEntry = {
  url: string;
  lastModified?: string;
  changeFrequency?: "daily" | "weekly" | "monthly";
  priority?: number;
};

const HOST_SITEMAPS = ["/sitemap-site.xml", "/docs/sitemap.xml", "/blog/sitemap.xml"];
const SRC_DIRECTORY = path.join(process.cwd(), "src");
const APP_DIRECTORY = path.join(SRC_DIRECTORY, "app");

/** Escape XML-sensitive characters before writing values into sitemap markup. */
function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Build absolute URLs for the top-level sitemap index. */
export async function getHostSitemapUrls(baseUrl = getBaseUrl()): Promise<string[]> {
  // A sitemap index may not list another index, so the Data Guide's child
  // sitemaps go here, read from its own index (see `@/lib/sitemap-dataguide`).
  const pathnames = [...HOST_SITEMAPS, ...(await getDataguideSitemapPaths())];
  return pathnames.map((pathname) => new URL(pathname, baseUrl).toString());
}

/** Assign default sitemap metadata for a public pathname. */
function getEntryMetadata(pathname: string): Omit<SitemapEntry, "url"> {
  if (pathname === "/") {
    return {
      changeFrequency: "daily",
      priority: 1,
    };
  }

  return {
    changeFrequency: "weekly",
    priority: 0.8,
  };
}

/** Generate sitemap entries for all public pages in the site app. */
export async function getSiteSitemapEntries(baseUrl = getBaseUrl()): Promise<SitemapEntry[]> {
  const answers = getAnswerEntries();
  const [pageRoutes, changelogPages, templates] = await Promise.all([
    collectPageRoutes(APP_DIRECTORY),
    changelogSource.getPages(),
    // The app pages come from the Compute template manifest; an unreachable
    // manifest at build time leaves them out rather than failing the sitemap.
    // Read it once, at build: a revalidating read would make Next rebuild this
    // sitemap on the server, where there is no git history for the TSX route
    // dates below.
    loadTemplates("build"),
  ]);

  // TSX routes have no frontmatter date: use the last commit that changed the
  // page or its content files (see `@/lib/sitemap-lastmod`). The production
  // build fetches the commit's history when the build host has none (Vercel)
  // or a shallow one. Without git history the route gets no lastmod, never
  // the build date.
  const fileDates = getGitFileDates(SRC_DIRECTORY, {
    fetchHistory: process.env.NODE_ENV === "production",
    report: (message) => console.log(`sitemap-site.xml: ${message}`),
  });
  const pageLastModMap = new Map<string, string | undefined>();
  for (const { pathname, filePath } of pageRoutes) {
    pageLastModMap.set(
      pathname,
      getRouteLastModified(pathname, filePath, SRC_DIRECTORY, fileDates),
    );
  }

  // Changelog entries use their frontmatter date as lastmod
  const changelogLastModMap = new Map<string, string>();
  for (const page of changelogPages) {
    const date =
      page.data.date instanceof Date
        ? page.data.date.toISOString().split("T")[0]
        : String(page.data.date).split("T")[0];
    changelogLastModMap.set(page.url, date);
  }

  const allPathnames = [
    ...new Set([
      // A sitemap lists only pages search engines may index: pages whose
      // metadata sets `robots: { index: false }` stay out (see
      // lib/sitemap-routes.ts), and so do the paid-campaign landing pages,
      // which are noindex through a shared helper (see lib/landing-routes.ts).
      ...pageRoutes
        .filter((route) => !route.noindex && !isLandingPath(route.pathname))
        .map((route) => route.pathname),
      ...changelogPages.map((page) => page.url),
      ...extensions.map((entry) => `/extensions/${entry.slug}`),
      ...templates.map((template) => template.pagePath),
      ...answers.map((entry) => entry.url),
    ]),
  ];

  return allPathnames
    .sort((left, right) => left.localeCompare(right))
    .map((pathname) => ({
      url: new URL(pathname, baseUrl).toString(),
      lastModified:
        answers.find((entry) => entry.url === pathname)?.data.updatedAt ??
        changelogLastModMap.get(pathname) ??
        templates.find((template) => template.pagePath === pathname)?.publishedAt ??
        pageLastModMap.get(pathname),
      ...getEntryMetadata(pathname),
    }));
}

/** Render a sitemap index document. */
export function renderSitemapIndexXml(urls: string[]): string {
  const items = urls
    .map(
      (url) => `  <sitemap>
    <loc>${escapeXml(url)}</loc>
  </sitemap>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</sitemapindex>`;
}

/** Render a URL sitemap document. */
export function renderSitemapXml(entries: SitemapEntry[]): string {
  const items = entries
    .map(({ url, lastModified, changeFrequency, priority }) => {
      const metadata = [
        lastModified ? `    <lastmod>${escapeXml(lastModified)}</lastmod>` : null,
        changeFrequency ? `    <changefreq>${escapeXml(changeFrequency)}</changefreq>` : null,
        typeof priority === "number" ? `    <priority>${priority.toFixed(1)}</priority>` : null,
      ]
        .filter(Boolean)
        .join("\n");

      return `  <url>
    <loc>${escapeXml(url)}</loc>${metadata ? `\n${metadata}` : ""}
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</urlset>`;
}
