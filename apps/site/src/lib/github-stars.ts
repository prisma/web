import { siteConfig } from "@/lib/config";

// prisma/prisma redirects here since the repository was renamed.
const REPO_API = "https://api.github.com/repos/prisma/orm";

const countFormat = new Intl.NumberFormat("en-US");

/**
 * The repository's current star count, or null when GitHub can't be reached,
 * rate-limits the request or answers with something unexpected.
 *
 * Revalidated hourly, so a page that calls it stays statically rendered and is
 * regenerated in the background at most once an hour (one unauthenticated
 * request per hour, well inside GitHub's limit of 60). The timeout keeps a slow
 * GitHub from holding up a build or a regeneration.
 */
export async function getGitHubStars(): Promise<number | null> {
  try {
    const response = await fetch(REPO_API, {
      headers: {
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
      },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { stargazers_count?: unknown };
    const stars = data.stargazers_count;
    return typeof stars === "number" && Number.isInteger(stars) && stars > 0 ? stars : null;
  } catch {
    return null;
  }
}

export function formatStarCount(stars: number): string {
  return countFormat.format(stars);
}

/**
 * siteConfig.proof with the stars entry showing the live count, exact rather
 * than rounded. When the count can't be fetched, the entry keeps its rounded
 * floor ("47,800+") so the line never shows a blank or a zero.
 */
export async function getLiveProof() {
  const stars = await getGitHubStars();
  return siteConfig.proof.map((entry) =>
    entry.id === "github-stars" && stars !== null
      ? { ...entry, stat: formatStarCount(stars) }
      : entry,
  );
}
