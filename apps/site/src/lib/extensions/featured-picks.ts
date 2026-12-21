import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";

/**
 * Which extensions the directory features, and the order listings follow.
 *
 * A new listing is featured for its first two weeks. Slots new listings don't
 * fill go to the other extensions in turn: the turn moves on each Monday, and
 * each week starts three places further along a fixed order, so over enough
 * weeks every extension is featured as often as any other.
 */
export const FEATURED_COUNT = 3;
export const NEW_LISTING_DAYS = 14;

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

export function pickFeatured(entries: readonly ExtensionEntry[], now: Date): ExtensionEntry[] {
  // Newest first; if more than three are new, the three newest are featured.
  const fresh = entries
    .filter((entry) => isNewListing(entry, now))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.slug.localeCompare(b.slug))
    .slice(0, FEATURED_COUNT);
  const open = FEATURED_COUNT - fresh.length;
  const others = entries
    .filter((entry) => !fresh.includes(entry))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  if (open === 0 || others.length === 0) return fresh;

  const week = Math.floor((now.getTime() - ROTATION_START) / (7 * DAY));
  const start = (((week * FEATURED_COUNT) % others.length) + others.length) % others.length;
  const turn = Array.from(
    { length: Math.min(open, others.length) },
    (_, index) => others[(start + index) % others.length],
  );
  return [...fresh, ...turn];
}

/**
 * Most downloaded first. Extensions with no count from npm come after those
 * with one, and ties fall back to the name.
 */
export function byDownloads(downloads: Readonly<Record<string, number>>) {
  return (a: ExtensionEntry, b: ExtensionEntry) =>
    (downloads[b.package] ?? -1) - (downloads[a.package] ?? -1) || a.name.localeCompare(b.name);
}
