import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@prisma-docs/ui/components/eclipse/pagination";
import { cn } from "@prisma-docs/ui/lib/cn";

import type { BlogCardItem } from "@/components/BlogGrid";
import { ListingNavigation } from "@/components/ListingNavigation";
import { ListingSidenav, ListingTopics, type ListingNavProps } from "@/components/ListingSidenav";
import { FeaturedPosts, PostRow } from "@/components/PostRow";
import { formatTag } from "@/lib/format";
import { tapTarget } from "@/lib/tap-target";
import { buildListingHref, getPaginationSequence, SHOW_ALL } from "@/lib/blog-listing";

/** Eclipse's small pager links, 32px wide and 44px tall to a finger. */
const pagerLink = cn(tapTarget, "pointer-coarse:min-w-8 pointer-coarse:after:-inset-y-2.5");

interface BlogListingProps extends Pick<ListingNavProps, "tagCounts" | "totalPosts" | "series"> {
  /** The posts for this page's list, already sliced. */
  items: BlogCardItem[];
  /** The row of featured cards. Page 1 of the unfiltered feed only. */
  featuredPosts?: BlogCardItem[];
  /** Every routable tag, for the topic navigation. */
  uniqueTags: string[];
  /** The tag this listing is filtered by, or `show-all`. */
  currentCategory?: string;
  currentPage: number;
  totalPages: number;
}

/**
 * The body of every listing page (/blog, /blog/page/N, /blog/tag/X and its
 * pages), laid out like /changelog: a sidenav of topics and series on the left,
 * and beside it the featured posts on /blog, the posts as rows under a ruled
 * heading, and Eclipse's pagination.
 *
 * A server component, so every post link is in the prerendered HTML. The links
 * are real URLs: pages are `/blog/page/N`, topics are `/blog/tag/<tag>`, and
 * the prev/next control is left out on the first and last page rather than
 * rendered as a dead link.
 *
 * The listing pages are light only; see LightOnly in BlogListingHero.
 */
export function BlogListing({
  items,
  featuredPosts = [],
  uniqueTags,
  currentCategory = SHOW_ALL,
  currentPage,
  totalPages,
  tagCounts,
  totalPosts,
  series,
}: BlogListingProps) {
  const tag = currentCategory === SHOW_ALL ? undefined : currentCategory;
  const paginationSequence = getPaginationSequence(totalPages, currentPage);

  const listName = tag ? `${formatTag(tag)} posts` : "All posts";

  const nav = { tags: uniqueTags, tag, currentPage, tagCounts, totalPosts, series };

  return (
    <ListingNavigation className="eclipse scroll-mt-16 bg-background text-foreground pt-8 lg:pt-12">
      <div className="mx-auto grid max-w-[88rem] gap-x-16 px-4 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-10">
        <div className="min-w-0 lg:hidden">
          <ListingTopics {...nav} />
        </div>
        <ListingSidenav {...nav} />

        {/* Named for the whole page of posts, since the heading below names only the
            list. ListingNavigation moves focus here after a page change. */}
        <section
          data-posts
          tabIndex={-1}
          aria-label={
            totalPages > 1 ? `${listName}, page ${currentPage} of ${totalPages}` : listName
          }
          className="min-w-0 outline-none"
        >
          {featuredPosts.length > 0 ? (
            <div className="mb-14 lg:mb-16">
              <FeaturedPosts posts={featuredPosts} />
            </div>
          ) : null}

          <div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3.5">
              <h2 className="m-0 font-sans-display text-2xl font-medium text-foreground">
                {featuredPosts.length > 0 ? "Latest" : listName}
              </h2>
              {totalPages > 1 ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  Page {currentPage} of {totalPages}
                </span>
              ) : null}
            </div>
            <ol className="m-0 list-none divide-y divide-(--border-weak) p-0">
              {items.map((post) => (
                <li key={post.url} className="m-0">
                  <PostRow post={post} />
                </li>
              ))}
            </ol>
          </div>

          {totalPages > 1 ? (
            <div className="mt-8">
              <Pagination>
                <PaginationContent className="max-sm:gap-0">
                  {currentPage > 1 ? (
                    <PaginationItem>
                      <PaginationPrevious
                        href={buildListingHref(tag, currentPage - 1)}
                        className={pagerLink}
                      />
                    </PaginationItem>
                  ) : null}
                  {paginationSequence.map((entry, index) => (
                    <PaginationItem key={`${entry}-${index}`}>
                      {entry === "ellipsis" ? (
                        <PaginationEllipsis />
                      ) : (
                        <PaginationLink
                          href={buildListingHref(tag, entry)}
                          isActive={entry === currentPage}
                          className={pagerLink}
                        >
                          {entry}
                        </PaginationLink>
                      )}
                    </PaginationItem>
                  ))}
                  {currentPage < totalPages ? (
                    <PaginationItem>
                      <PaginationNext
                        href={buildListingHref(tag, currentPage + 1)}
                        className={pagerLink}
                      />
                    </PaginationItem>
                  ) : null}
                </PaginationContent>
              </Pagination>
            </div>
          ) : null}
        </section>
      </div>
    </ListingNavigation>
  );
}
