/**
 * npm download counts for listed extensions: the last 30 days, from npm's
 * public downloads API. Pages that show them refresh the figure once a day.
 * A package npm has no count for, or a failed request, gives null, and the
 * page leaves the figure out rather than showing zero.
 *
 * Each package is its own request: npm's bulk lookup refuses scoped names,
 * and most listings are scoped.
 */
import { NPM_PACKAGE_NAME } from "./submission";

const DOWNLOADS_API = "https://api.npmjs.org/downloads/point/last-month/";
const ONE_DAY = 60 * 60 * 24;

export async function getMonthlyDownloads(packageName: string): Promise<number | null> {
  // The name can come from the submission form, so only a valid npm name is
  // looked up, and it is encoded so it can't change the request's path.
  if (packageName.length > 214 || !NPM_PACKAGE_NAME.test(packageName)) return null;
  try {
    const response = await fetch(`${DOWNLOADS_API}${encodeURIComponent(packageName)}`, {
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
  const names = [...new Set(packageNames)];
  const counts = await Promise.all(names.map((name) => getMonthlyDownloads(name)));
  return Object.fromEntries(
    names.flatMap((name, index) => {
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
