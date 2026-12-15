import { DATAGUIDE_ORIGIN } from "./dataguide-markdown";

/*
 * The Data Guide's sitemaps, for the host index at /sitemap.xml. The Data
 * Guide is its own deployment (see `@/lib/dataguide-markdown`) and publishes
 * its own sitemap index. A sitemap index may not list another index, so
 * /sitemap.xml lists the child sitemaps that index names, read once when
 * /sitemap.xml is built. Kept apart from `@/lib/sitemap` so tests can load it
 * without the MDX collections that module needs.
 */

/** The Data Guide's own sitemap index. */
export const DATAGUIDE_SITEMAP_INDEX_URL = `${DATAGUIDE_ORIGIN}/dataguide/sitemap/sitemap-index.xml`;

/** The child sitemap its index listed when this was written: used when the index cannot be read. */
export const DATAGUIDE_FALLBACK_SITEMAP_PATHS: readonly string[] = [
  "/dataguide/sitemap/sitemap-0.xml",
];

const SITEMAP_ELEMENT = /<sitemap\b[^>]*>([\s\S]*?)<\/sitemap>/g;
const LOC_ELEMENT = /<loc>\s*([^<]*?)\s*<\/loc>/;

function unescapeXml(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

/**
 * The Data Guide sitemap paths a sitemap index document lists: the path of
 * each `<sitemap><loc>` under `/dataguide/`, deduplicated. The host index
 * lists them on its own origin, like its other entries.
 */
export function parseDataguideSitemapPaths(xml: string): string[] {
  const paths = new Set<string>();
  for (const [, body] of xml.matchAll(SITEMAP_ELEMENT)) {
    const loc = LOC_ELEMENT.exec(body)?.[1];
    if (!loc) continue;
    let url: URL;
    try {
      url = new URL(unescapeXml(loc), DATAGUIDE_ORIGIN);
    } catch {
      continue;
    }
    if (url.pathname.startsWith("/dataguide/")) paths.add(url.pathname);
  }
  return [...paths];
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * The Data Guide's child sitemap paths, read from its index. An index that
 * cannot be fetched or lists no Data Guide sitemap is logged and falls back
 * to {@link DATAGUIDE_FALLBACK_SITEMAP_PATHS}, so it never fails the build.
 */
export async function getDataguideSitemapPaths(fetchIndex: Fetch = fetch): Promise<string[]> {
  try {
    // Read fresh, once, at build, like `loadTemplates("build")`: a
    // `next.revalidate` fetch would make Next rebuild /sitemap.xml on the server.
    const response = await fetchIndex(DATAGUIDE_SITEMAP_INDEX_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`responded ${response.status}`);
    const paths = parseDataguideSitemapPaths(await response.text());
    if (paths.length === 0) throw new Error("lists no Data Guide sitemap");
    return paths;
  } catch (error) {
    console.error(
      `sitemap.xml: could not read ${DATAGUIDE_SITEMAP_INDEX_URL}, listing ${DATAGUIDE_FALLBACK_SITEMAP_PATHS.join(", ")}`,
      error,
    );
    return [...DATAGUIDE_FALLBACK_SITEMAP_PATHS];
  }
}
