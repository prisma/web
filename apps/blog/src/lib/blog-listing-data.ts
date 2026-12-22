/**
 * The blog's listing data, built once from the content source and shared by
 * every listing route (`/blog`, `/blog/page/N`, `/blog/tag/X`,
 * `/blog/tag/X/page/N`) and the sitemap.
 *
 * This is the code that used to live inline in `src/app/(blog)/page.tsx`, moved
 * out so the four routes agree on post order, card shape, and the tag list
 * without copying it.
 */
import { notFound } from "next/navigation";

import { blog, getPageTime, getPublishedPages, sortPagesNewestFirst } from "./source";
import { getSeriesMetadata, seriesRegistry } from "./series-registry";
import { withBlogBasePath, withBlogBasePathForImageSrc } from "./url";
import { isComparisonPost, isRoutableTag } from "./blog-listing";
import type { BlogCardItem } from "@/components/BlogGrid";
import type { SeriesShelfItem } from "@/components/SeriesShelf";

type BlogPage = ReturnType<typeof blog.getPages>[number];

/** One row of cards. */
const MAX_FEATURED = 4;

/** A post's place among the featured cards (1 to 4), if it has one. */
function getFeaturedRank(post: BlogPage): number | undefined {
  const { featured, title = "" } = post.data as { featured?: number; title?: string };
  return isComparisonPost({ slug: post.slugs.join("/"), title }) ? undefined : featured;
}

/**
 * Every published post (drafts are left out), newest first, with the featured
 * posts hoisted to the front in their own order for the cards on /blog.
 */
function getOrderedPages(): BlogPage[] {
  const byDate = sortPagesNewestFirst(getPublishedPages());
  const featured = byDate
    .filter((post) => getFeaturedRank(post) !== undefined)
    .sort((a, b) => (getFeaturedRank(a) ?? 0) - (getFeaturedRank(b) ?? 0))
    .slice(0, MAX_FEATURED);
  return [...featured, ...byDate.filter((post) => !featured.includes(post))];
}

/** How many posts at the front of the feed are featured. */
export function getFeaturedCount(): number {
  const count = getPublishedPages().filter((post) => getFeaturedRank(post) !== undefined).length;
  return Math.min(count, MAX_FEATURED);
}

function toItem(post: BlogPage): BlogCardItem {
  const data = post.data as {
    title?: string;
    date?: Date | string;
    updatedAt?: Date | string;
    metaDescription?: string;
    authors?: unknown;
    heroImagePath?: string;
    heroImageAlt?: string;
    series?: string;
    tags?: string[];
  };

  const time = getPageTime(post);

  let updatedAtISO: string | null = null;
  if (data.updatedAt) {
    const updated = new Date(data.updatedAt);
    if (!Number.isNaN(updated.getTime())) updatedAtISO = updated.toISOString();
  }

  const authors = Array.isArray(data.authors)
    ? data.authors.filter((name): name is string => typeof name === "string")
    : [];

  return {
    url: withBlogBasePath(post.url),
    title: data.title ?? "",
    date: time ? new Date(time).toISOString() : "",
    updatedAt: updatedAtISO,
    excerpt: data.metaDescription,
    author: authors[0] ?? null,
    authors,
    imageSrc: withBlogBasePathForImageSrc(data.heroImagePath ?? ""),
    imageAlt: data.heroImageAlt ?? data.title ?? "",
    seriesTitle: typeof data.series === "string" ? getSeriesMetadata(data.series).title : null,
    tags: data.tags,
  };
}

/** Every post as a card item, in feed order. */
export function getListingItems(): BlogCardItem[] {
  return getOrderedPages().map(toItem);
}

/**
 * The tags the chips offer, in first-appearance order across the feed — the
 * same order the client filter showed.
 *
 * Only routable tags survive, so a chip never links at a `/blog/tag/...` URL
 * that `generateStaticParams` did not build.
 */
export function getListingTags(items: BlogCardItem[]): string[] {
  return [
    ...new Set(
      items.flatMap((item) => item.tags ?? []).filter((tag): tag is string => Boolean(tag)),
    ),
  ].filter(isRoutableTag);
}

/**
 * What the listing pages' sidenav shows: every tag and series, with counts. Tags
 * run from most posts to fewest, so the menu does not reshuffle with each post.
 */
export function getListingNav(items: BlogCardItem[]) {
  const tagCounts = Object.fromEntries(
    getListingTags(items).map((tag) => [tag, getItemsForTag(items, tag).length]),
  );
  return {
    uniqueTags: Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a]),
    tagCounts,
    totalPosts: items.length,
    series: getSeriesShelfItems(),
  };
}

/** The newest post's date. Not simply the first item: /blog puts the featured posts first. */
export function getLatestDate(items: BlogCardItem[]): string | undefined {
  return items
    .map((item) => item.date)
    .sort()
    .at(-1);
}

/** The items carrying a given tag, newest first: a tag listing has no featured cards. */
export function getItemsForTag(items: BlogCardItem[], tag: string): BlogCardItem[] {
  return items
    .filter((item) => item.tags?.includes(tag))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Series that have at least one post, featured first. Powers the home shelf. */
export function getSeriesShelfItems(): SeriesShelfItem[] {
  const seriesCounts = new Map<string, number>();
  for (const post of getPublishedPages()) {
    const seriesKey = (post.data as { series?: string }).series;
    if (typeof seriesKey === "string") {
      seriesCounts.set(seriesKey, (seriesCounts.get(seriesKey) ?? 0) + 1);
    }
  }

  return Object.keys(seriesRegistry)
    .map((key) => {
      const meta = getSeriesMetadata(key);
      return {
        key,
        title: meta.title,
        description: meta.description,
        featured: meta.featured ?? false,
        count: seriesCounts.get(key) ?? 0,
      };
    })
    .filter((item) => item.count > 0)
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      // Featured series keep their registry order (the first one becomes the
      // home highlight card); the rest rank by part count.
      if (a.featured && b.featured) return 0;
      return b.count - a.count;
    });
}

/**
 * A tag listing, or a 404 when the tag is not one the chips offer.
 *
 * Lives here rather than in the route file because both `/blog/tag/[tag]` and
 * `/blog/tag/[tag]/page/[n]` need it, and a Next.js page module may only export
 * the fields the framework knows about.
 */
export function getTagListing(tag: string): { items: BlogCardItem[]; tagged: BlogCardItem[] } {
  const items = getListingItems();
  if (!getListingTags(items).includes(tag)) notFound();
  return { items, tagged: getItemsForTag(items, tag) };
}
