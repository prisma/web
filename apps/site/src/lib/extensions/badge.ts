/** The README badge for a listed extension, served from apps/site/public/badges. */
export const BADGE_PATH = "/badges/prisma-extension.svg";

/**
 * The Markdown an author pastes into their README: the badge, linking to the
 * extension's page in the directory. Absolute URLs, because a README renders
 * on GitHub and npm, not on prisma.io.
 */
export function badgeMarkdown(slug: string, origin = "https://www.prisma.io"): string {
  return `[![Prisma extension](${origin}${BADGE_PATH})](${origin}/extensions/${slug})`;
}
