/**
 * Whether a blog post is published yet, so a page can link to a post that
 * hasn't launched and have the link appear on its own once it does.
 *
 * The signal is the blog's RSS feed, which leaves drafts out. The post's own
 * address is no signal: a draft that has been merged already has a page there,
 * so checking it would switch the link on before the launch. Pages read the
 * feed at most once an hour. If the feed can't be read, the post counts as
 * unpublished and the page shows no link, as it did before.
 */
const BLOG_ORIGIN = process.env.NEXT_BLOG_ORIGIN || "https://blog.prisma.io";
const FEED_URL = `${BLOG_ORIGIN}/blog/rss.xml`;
const ONE_HOUR = 60 * 60;

/** The Prisma ORM 8 launch post, at its address on prisma.io. */
export const PRISMA_ORM_8_POST = "/blog/prisma-orm-8";

/**
 * Whether the feed lists the post at this path. It matches the item's guid,
 * which is the path alone, so `/blog/prisma-orm-8` doesn't also match
 * `/blog/prisma-orm-8-nestjs`.
 */
export function feedListsPost(feed: string, path: string): boolean {
  return feed.includes(`>${path}</guid>`);
}

export async function isBlogPostPublished(path: string): Promise<boolean> {
  try {
    const response = await fetch(FEED_URL, {
      next: { revalidate: ONE_HOUR },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    return feedListsPost(await response.text(), path);
  } catch {
    return false;
  }
}
