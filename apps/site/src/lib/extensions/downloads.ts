/**
 * npm download counts for listed extensions: the last 30 days, from npm's
 * public downloads API. Pages that show them refresh the figure once a day.
 * A package npm has no count for, or a failed request, gives null, and the
 * page leaves the figure out rather than showing zero.
 */
const DOWNLOADS_API = "https://api.npmjs.org/downloads/point/last-month/";
const ONE_DAY = 60 * 60 * 24;

export async function getMonthlyDownloads(packageName: string): Promise<number | null> {
  try {
    // The API takes the name as npm lists it, scope and slash included.
    const response = await fetch(`${DOWNLOADS_API}${packageName}`, {
      next: { revalidate: ONE_DAY },
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { downloads?: unknown };
    return typeof body.downloads === "number" ? body.downloads : null;
  } catch {
    return null;
  }
}

/** Counts for several packages, keyed by package name; failures are left out. */
export async function getMonthlyDownloadsFor(
  packageNames: readonly string[],
): Promise<Record<string, number>> {
  const counts = await Promise.all(packageNames.map((name) => getMonthlyDownloads(name)));
  return Object.fromEntries(
    packageNames.flatMap((name, index) => {
      const count = counts[index];
      return count === null ? [] : [[name, count]];
    }),
  );
}

const COMPACT = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const FULL = new Intl.NumberFormat("en");

/** "34.7K", "1.8M", "153": for cards. */
export const formatDownloadsCompact = (count: number) => COMPACT.format(count);

/** "34,716": where there is room for the exact figure. */
export const formatDownloadsFull = (count: number) => FULL.format(count);
