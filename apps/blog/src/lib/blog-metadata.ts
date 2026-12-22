import { formatTag } from "./format";

export const BLOG_HOME_TITLE = "Prisma Blog | Articles & Updates | Prisma, ORMs, Databases";

export const BLOG_HOME_DESCRIPTION =
  "Stay up to date with the latest from Prisma. Guides, announcements, and articles about Prisma, ORMs, databases, and the data access layer.";

/** The line under the title on /blog. Search results use the description above. */
export const BLOG_HOME_LEAD =
  "How we build Prisma, what we ship, and how to get more out of your database.";

/** The line under the title on a tag listing. */
export function blogTagLead(tag: string, count: number): string {
  return count === 1
    ? `One post tagged ${formatTag(tag)}.`
    : `All ${count} posts tagged ${formatTag(tag)}.`;
}

/** Suffix for every blog listing title except /blog itself. */
export const BLOG_TITLE_SUFFIX = " | Prisma Blog";

/**
 * Title for a blog listing route (paginated archive, tag, author, series and
 * the series index): `<label> | Prisma Blog`.
 *
 * /blog keeps BLOG_HOME_TITLE. The listings used to append that whole home
 * title, which pushed most of them past 70 characters, so search results cut
 * them off before the label ended.
 */
export function blogListingTitle(label: string): string {
  return `${label}${BLOG_TITLE_SUFFIX}`;
}

/**
 * Title for a series page: `<searchTitle or title> | Prisma Blog`. The page
 * heading keeps the series `title`; `searchTitle` only shortens the <title>
 * and the og/twitter titles of series whose name would run past 70
 * characters with the suffix.
 */
export function blogSeriesTitle(series: { title: string; searchTitle?: string }): string {
  return blogListingTitle(series.searchTitle ?? series.title);
}

/** Title for a paginated listing page. */
export function blogPageTitle(page: number): string {
  return blogListingTitle(`Page ${page}`);
}

/** Title for a tag listing, optionally a page of one. */
export function blogTagTitle(tag: string, page = 1): string {
  const label = `${formatTag(tag)} posts`;
  return blogListingTitle(page > 1 ? `${label}, page ${page}` : label);
}

/** Description for a tag listing. */
export function blogTagDescription(tag: string): string {
  return `Articles tagged ${formatTag(tag)} on the Prisma blog: guides, announcements, and updates from the team building Prisma ORM and Prisma Postgres.`;
}
