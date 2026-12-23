import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";

/**
 * Which extensions the directory features, and the order listings follow.
 *
 * A new listing is featured for its first two weeks. Slots new listings don't
 * fill go to the other extensions in turn: the turn moves on each Monday, and
 * each week starts three places further along a fixed order, so over enough
 * weeks every extension is featured as often as any other. A package that
 * ships several extensions takes one place at a time.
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

/** The first entries of a list, at most one for each package, leaving out packages already taken. */
function onePerPackage(
  entries: readonly ExtensionEntry[],
  count: number,
  taken: readonly ExtensionEntry[] = [],
): ExtensionEntry[] {
  const packages = new Set(taken.map((entry) => entry.package));
  const picks: ExtensionEntry[] = [];
  for (const entry of entries) {
    if (picks.length === count) break;
    if (packages.has(entry.package)) continue;
    packages.add(entry.package);
    picks.push(entry);
  }
  return picks;
}

export function pickFeatured(entries: readonly ExtensionEntry[], now: Date): ExtensionEntry[] {
  // Newest first; if more than three are new, the three newest are featured.
  const fresh = onePerPackage(
    entries
      .filter((entry) => isNewListing(entry, now))
      .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.slug.localeCompare(b.slug)),
    FEATURED_COUNT,
  );
  const open = FEATURED_COUNT - fresh.length;
  const others = entries
    .filter((entry) => !fresh.includes(entry))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  if (open === 0 || others.length === 0) return fresh;

  const week = Math.floor((now.getTime() - ROTATION_START) / (7 * DAY));
  const start = (((week * FEATURED_COUNT) % others.length) + others.length) % others.length;
  const turn = [...others.slice(start), ...others.slice(0, start)];
  return [...fresh, ...onePerPackage(turn, open, fresh)];
}

/**
 * Most downloaded first. Extensions with no count from npm come after those
 * with one, and ties fall back to the name.
 */
export function byDownloads(downloads: Readonly<Record<string, number>>) {
  return (a: ExtensionEntry, b: ExtensionEntry) =>
    (downloads[b.package] ?? -1) - (downloads[a.package] ?? -1) || a.name.localeCompare(b.name);
}
