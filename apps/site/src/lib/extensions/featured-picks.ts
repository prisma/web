import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";

/**
 * Which extensions the directory features, and the order listings follow.
 *
 * Being featured reads as a recommendation, so only Generally Available
 * extensions are, apart from our partners', which come first. A new one is
 * featured for its first two weeks. Slots new listings don't fill go to the
 * others in turn: the turn moves on each Monday, and
 * each week goes on where the last one stopped in a fixed order, so over enough
 * weeks every such package is featured as often as any other. A package that ships
 * several extensions takes one place at a time, and they share its turns.
 */
export const FEATURED_COUNT = 3;
export const NEW_LISTING_DAYS = 14;
/** Our partners' extensions, by slug, in the order they are shown. */
export const PARTNER_SLUGS: readonly string[] = ["cipherstash", "paradedb"];

const DAY = 24 * 60 * 60 * 1000;
/** A Monday, so each turn runs Monday to Sunday (UTC). */
const ROTATION_START = Date.UTC(2026, 0, 5);

function daysSinceListed(entry: ExtensionEntry, now: Date): number {
  return (now.getTime() - Date.parse(`${entry.addedAt}T00:00:00Z`)) / DAY;
}

export function isNewListing(entry: ExtensionEntry, now: Date): boolean {
  const days = daysSinceListed(entry, now);
  return days >= 0 && days < NEW_LISTING_DAYS;
}

/** The entries by package, in the order each package first appears. */
function byPackage(entries: readonly ExtensionEntry[]): ExtensionEntry[][] {
  const groups = new Map<string, ExtensionEntry[]>();
  for (const entry of entries) {
    groups.set(entry.package, [...(groups.get(entry.package) ?? []), entry]);
  }
  return [...groups.values()];
}

export function pickFeatured(listed: readonly ExtensionEntry[], now: Date): ExtensionEntry[] {
  const partners = PARTNER_SLUGS.flatMap(
    (slug) => listed.find((entry) => entry.slug === slug) ?? [],
  ).slice(0, FEATURED_COUNT);
  const places = FEATURED_COUNT - partners.length;
  const entries = listed.filter((entry) => entry.level === "ga" && !partners.includes(entry));
  // Newest first; if more than three are new, the three newest are featured.
  const newest = entries
    .filter((entry) => isNewListing(entry, now))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.slug.localeCompare(b.slug));
  const fresh = byPackage(newest)
    .map(([entry]) => entry)
    .slice(0, places);
  const taken = new Set(fresh.map((entry) => entry.package));
  const others = byPackage(
    entries
      .filter((entry) => !taken.has(entry.package))
      .sort((a, b) => a.slug.localeCompare(b.slug)),
  );
  const open = Math.min(places - fresh.length, others.length);

  const week = Math.floor((now.getTime() - ROTATION_START) / (7 * DAY));
  const turn = Array.from({ length: open }, (_, index) => {
    const place = Math.max(0, week) * open + index;
    const group = others[place % others.length];
    // Each time a package's turn comes round, its next extension takes it.
    return group[Math.floor(place / others.length) % group.length];
  });
  return [...partners, ...fresh, ...turn];
}

/**
 * Most downloaded first. Extensions with no count from npm come after those
 * with one, and ties fall back to the name.
 */
export function byDownloads(downloads: Readonly<Record<string, number>>) {
  return (a: ExtensionEntry, b: ExtensionEntry) =>
    (downloads[b.package] ?? -1) - (downloads[a.package] ?? -1) || a.name.localeCompare(b.name);
}
