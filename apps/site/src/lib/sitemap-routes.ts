import type { Dirent } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/*
 * Page routes of the App Router tree, for sitemap-site.xml. Kept apart from
 * `@/lib/sitemap` so tests can walk the real tree without loading the MDX
 * collections that module needs.
 */

type SegmentDisposition = "include" | "omit" | "exclude";

const INTERCEPTING_ROUTE_PREFIXES = ["(.)", "(..)", "(...)", "(..)(..)"] as const;

/** Classify app segments for sitemap generation. */
function getSegmentDisposition(segment: string): SegmentDisposition {
  if (segment.startsWith("_") || segment.startsWith("@")) {
    return "exclude";
  }

  if (segment.startsWith("[") && segment.endsWith("]")) {
    return "exclude";
  }

  if (INTERCEPTING_ROUTE_PREFIXES.some((prefix) => segment.startsWith(prefix))) {
    return "exclude";
  }

  if (segment.startsWith("(") && segment.endsWith(")")) {
    return "omit";
  }

  return "include";
}

/** Convert an app directory segment into its public URL segment. */
function toRouteSegment(segment: string): string | null {
  if (getSegmentDisposition(segment) !== "include") {
    return null;
  }

  return segment;
}

export type PageRoute = {
  pathname: string;
  filePath: string;
  /** The page's metadata sets `robots: { index: false }`. */
  noindex: boolean;
};

/**
 * `robots: { ..., index: false, ... }` in a page's source. Site pages set
 * robots in their static `metadata` export; the sitemap route cannot import
 * page modules, so it reads the source instead.
 */
const NOINDEX_ROBOTS_PATTERN = /\brobots\s*:\s*\{[^{}]*\bindex\s*:\s*false\b/;

/** Whether a page's source sets `robots.index` to `false` in its metadata. */
export function isNoindexPageSource(source: string): boolean {
  return NOINDEX_ROBOTS_PATTERN.test(source);
}

/**
 * Whether the page at `filePath` is noindex. A page that cannot be read is
 * logged and counted as indexable, so it never fails the sitemap build.
 */
export async function readNoindexFlag(filePath: string): Promise<boolean> {
  try {
    return isNoindexPageSource(await readFile(filePath, "utf8"));
  } catch (error) {
    console.error(`Failed to read page source for sitemap: ${filePath}`, error);
    return false;
  }
}

/** Recursively collect public page routes from the App Router tree. */
export async function collectPageRoutes(
  directory: string,
  segments: string[] = [],
): Promise<PageRoute[]> {
  let entries: Dirent<string>[];

  try {
    entries = await readdir(directory, { encoding: "utf8", withFileTypes: true });
  } catch (error) {
    console.error(`Failed to read sitemap routes from ${directory}`, error);
    return [];
  }

  const routes = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        return collectPageRoutes(entryPath, [...segments, entry.name]);
      }

      if (!entry.isFile() || entry.name !== "page.tsx") {
        return [];
      }

      const routeSegments = segments
        .map(toRouteSegment)
        .filter((segment): segment is string => Boolean(segment));

      const hasUnsupportedSegment = segments.some(
        (segment) => getSegmentDisposition(segment) === "exclude",
      );

      if (hasUnsupportedSegment) {
        return [];
      }

      return [
        {
          pathname: routeSegments.length === 0 ? "/" : `/${routeSegments.join("/")}`,
          filePath: entryPath,
          noindex: await readNoindexFlag(entryPath),
        },
      ];
    }),
  );

  return routes.flat();
}
