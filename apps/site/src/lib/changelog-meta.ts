// Product areas and the index's entry model. No filesystem access, so this is
// safe to import from the client index component. The entries themselves are
// built server-side in app/changelog/page.tsx from the changelog content.

import type { ChangelogHighlight } from "./changelog-headings";

/** Product areas. The id is the `?product=` value on /changelog. */
export type ChangelogCategory = "compute" | "orm" | "postgres" | "studio" | "platform";

export type ChangelogEntry = {
  slug: string;
  /** ISO date, "2026-12-04". */
  date: string;
  /** "4 December 2026", formatted on the server so the HTML never depends on
   *  the reader's locale or time zone. */
  dateLabel: string;
  /** "December 2026": entries are grouped under it. */
  monthLabel: string;
  title: string;
  /** One or two sentences, shown when an entry has fewer than two highlights. */
  description: string;
  /** Every product area the entry's tags name. An entry about a Compute feature
   *  backed by Prisma Postgres is in both, so both filters list it. */
  categories: ChangelogCategory[];
  /** The entry's headline changes, each linking to its section. */
  highlights: ChangelogHighlight[];
  href: string;
};

export const CATEGORY_LABEL: Record<ChangelogCategory, string> = {
  compute: "Compute",
  postgres: "Postgres",
  orm: "ORM",
  studio: "Studio",
  platform: "Platform",
};

// The one order products appear in everywhere on the changelog: the filter,
// each release's pills, and the descriptions. Platform-wide entries (no
// product tag) come last and show under "All releases" only.
export const PRODUCT_ORDER: ChangelogCategory[] = [
  "compute",
  "postgres",
  "orm",
  "studio",
  "platform",
];

// How many of the latest releases the index shows in full (with highlights);
// older ones are listed compactly.
export const CHANGELOG_DETAILED_COUNT = 4;

/** Slugs that can show in full: the latest few overall and per product filter. */
export function detailedSlugs(
  entries: { slug: string; categories: ChangelogCategory[] }[],
  count = CHANGELOG_DETAILED_COUNT,
): Set<string> {
  const slugs = new Set(entries.slice(0, count).map((e) => e.slug));
  for (const id of FILTER_ORDER) {
    for (const e of entries.filter((entry) => entry.categories.includes(id)).slice(0, count)) {
      slugs.add(e.slug);
    }
  }
  return slugs;
}

export const FILTER_ORDER: ChangelogCategory[] = PRODUCT_ORDER.filter((id) => id !== "platform");

/** An entry's areas in PRODUCT_ORDER, for display. */
export function sortCategories(categories: ChangelogCategory[]): ChangelogCategory[] {
  return [...categories].sort((a, b) => PRODUCT_ORDER.indexOf(a) - PRODUCT_ORDER.indexOf(b));
}

export function isFilterCategory(value: string | null | undefined): value is ChangelogCategory {
  return FILTER_ORDER.includes(value as ChangelogCategory);
}

// Derive product areas from an entry's tags. Entries carry free-form tags
// (e.g. "Prisma ORM", "Prisma Postgres", "Pulse"), not a single category, and
// one entry often spans several products, so every area a tag names is kept.
// Pulse/Accelerate are data-platform products, grouped under Postgres. The
// result is ordered most specific first, and the index lists them in that order.
// An entry whose tags name no product is platform-wide.
const AREA_PATTERNS: [ChangelogCategory, RegExp][] = [
  ["studio", /studio/],
  ["compute", /compute|composer/],
  ["postgres", /postgres|accelerate|pulse|data platform/],
  ["orm", /\borm\b|client|migrate|schema/],
];

export function categoriesForTags(tags: string[] = []): ChangelogCategory[] {
  const areas = AREA_PATTERNS.filter(([, pattern]) =>
    tags.some((tag) => pattern.test(tag.toLowerCase())),
  ).map(([area]) => area);
  return areas.length > 0 ? areas : ["platform"];
}

/** The most specific of an entry's areas. */
export function categoryForTags(tags: string[] = []): ChangelogCategory {
  return categoriesForTags(tags)[0];
}

// Older ORM entries are titled "Prisma ORM v6.15.0: AI guardrails prevent
// database resets". In a compact list the product already shows beside the
// title, so the prefix is split off: the version joins the product label
// ("ORM 6.15.0") and the rest becomes the title, sentence-cased unless it opens
// with a command or API name ("prisma init ...", "omit API ...").
const ORM_RELEASE_TITLE = /^Prisma ORM v(\d+\.\d+\.\d+):\s*(.+)$/;

export function splitReleaseTitle(title: string): { title: string; ormVersion?: string } {
  const match = ORM_RELEASE_TITLE.exec(title);
  if (!match) return { title };
  const rest = match[2];
  const keepCase = /^(prisma |omit )/.test(rest);
  return {
    title: keepCase ? rest : rest[0].toUpperCase() + rest.slice(1),
    ormVersion: match[1],
  };
}
