import { getHostSitemapUrls, renderSitemapIndexXml } from "@/lib/sitemap";

// Built once per deploy, with the Data Guide's sitemaps as its index lists
// them at build time (see `getDataguideSitemapPaths`).
export const dynamic = "force-static";

/** Render the sitemap index as static XML. */
export async function GET(): Promise<Response> {
  const xml = renderSitemapIndexXml(await getHostSitemapUrls());

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
