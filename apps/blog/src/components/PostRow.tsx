import { Avatar } from "@prisma-docs/ui/components/eclipse/avatar";
import { Badge } from "@prisma-docs/ui/components/eclipse/badge";
import { Card } from "@prisma-docs/ui/components/eclipse/card";
import { cn } from "@prisma-docs/ui/lib/cn";

import type { BlogCardItem } from "@/components/BlogGrid";
import { FeaturedWindow } from "@/components/FeaturedWindow";
import { getAuthorProfiles, getSmallAuthorImageSrc } from "@/lib/authors";
import { formatShortDate, formatTag } from "@/lib/format";
import { hasPublicImage, versionPublicImage } from "@/lib/public-image-version";
import { withBlogBasePathForImageSrc } from "@/lib/url";

/** Tags that say what kind of post it is, not what it is about. */
const KIND_TAGS = new Set(["announcement", "education", "case-study"]);

/**
 * The one tag a post shows, the same on every listing: its first tag that names
 * a subject (Prisma Postgres, ORM, Platform, AI), or its first tag when it only
 * says what kind of post it is.
 */
export function displayTag(tags: string[] = []): string | undefined {
  return tags.find((tag) => !KIND_TAGS.has(tag)) ?? tags[0];
}

function Topic({ post }: { post: BlogCardItem }) {
  const tag = displayTag(post.tags);
  return tag ? <Badge variant="secondary">{formatTag(tag)}</Badge> : null;
}

function PostDate({ post, className }: { post: BlogCardItem; className?: string }) {
  const date = formatShortDate(post.date);
  return date ? (
    <time dateTime={post.date} className={cn("text-sm text-muted-foreground", className)}>
      {date}
    </time>
  ) : null;
}

function portrait(imageSrc: string): string {
  const small = withBlogBasePathForImageSrc(getSmallAuthorImageSrc(imageSrc));
  return versionPublicImage(hasPublicImage(small) ? small : withBlogBasePathForImageSrc(imageSrc));
}

function Byline({ post }: { post: BlogCardItem }) {
  const authors = getAuthorProfiles(post.authors?.length ? post.authors : [post.author ?? ""]);
  if (authors.length === 0) return null;
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <div className="flex -space-x-1.5">
        {authors.map(({ name, imageSrc }) => (
          <Avatar
            key={name}
            aria-hidden
            size="sm"
            initials={name.slice(0, 1)}
            src={imageSrc ? portrait(imageSrc) : undefined}
          />
        ))}
      </div>
      {authors.map(({ name }) => name).join(", ")}
    </div>
  );
}

/**
 * A title's link, stretched over the row or card it is in (the nearest
 * `relative` parent). The whole area is clickable, while a screen reader hears
 * only the title.
 */
const stretchedLink =
  "text-inherit no-underline outline-none after:absolute after:inset-0 after:z-1 after:content-['']";

/** The card draws its link's focus ring, since it clips what is inside it. */
const cardFocus = "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring";

/**
 * One post in the listing, as text: the date in a left column, then the title,
 * two lines of excerpt, and the topic and authors. The layout is the changelog's
 * release row. No cover: covers are drawn as cards, and only the featured
 * posts get a card (client, 2026-12-22).
 */
export function PostRow({ post }: { post: BlogCardItem }) {
  return (
    <article className="group relative grid gap-x-8 gap-y-2 py-7 min-[48rem]:grid-cols-[7.5rem_minmax(0,1fr)] sm:py-8">
      <PostDate post={post} className="tabular-nums min-[48rem]:pt-1" />
      <div className="min-w-0">
        <h3 className="m-0 max-w-[40rem] font-sans-display text-xl font-medium text-balance text-foreground decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] group-hover:underline">
          <a
            href={post.url}
            className={cn(
              stretchedLink,
              "after:-inset-x-3 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset",
            )}
          >
            {post.title}
          </a>
        </h3>
        {post.excerpt ? (
          <p className="mt-2 mb-0 line-clamp-2 max-w-[40rem] text-base text-pretty text-muted-foreground">
            {post.excerpt}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Topic post={post} />
          <Byline post={post} />
        </div>
      </div>
    </article>
  );
}

/**
 * The mountains behind the homepage's Prisma ORM card
 * (apps/site/public/brand/feature-orm.jpg), cropped to a wide strip.
 */
const MOUNTAINS = "/featured/mountains.webp";

/** The homepage's colour boost, in grey until the card is hovered or focused. Touch has no hover, so it is always in colour there. Dimmed in dark, where the pale sky glares. */
const photoColour =
  "dark:[--photo-light:0.65] [filter:grayscale(1)_saturate(1.45)_contrast(1.04)_brightness(var(--photo-light,1))] group-hover:[filter:grayscale(0)_saturate(1.45)_contrast(1.04)_brightness(var(--photo-light,1))] group-has-[a:focus-visible]:[filter:grayscale(0)_saturate(1.45)_contrast(1.04)_brightness(var(--photo-light,1))] [@media(hover:none)]:[filter:grayscale(0)_saturate(1.45)_contrast(1.04)_brightness(var(--photo-light,1))]";

/**
 * The featured posts at the top of /blog: equal Eclipse cards in a row, with one
 * mountain range running across all of them. Each card shows its own stretch, with
 * a small window about the post on it, and colours in on hover (client, 2026-12-22). Where four do not fit, the row
 * scrolls sideways, so the range stays in one piece.
 */
export function FeaturedPosts({ posts }: { posts: BlogCardItem[] }) {
  // The picture is as wide as the whole row, gaps (1rem) included, and each card
  // pulls it left by its own place in the row.
  const width = `calc(${posts.length * 100}% + ${posts.length - 1}rem)`;
  return (
    <div className="@container">
      <h2 className="sr-only">Featured</h2>
      <ul className="m-0 flex list-none gap-4 p-0 @max-4xl:-mx-4 @max-4xl:snap-x @max-4xl:snap-mandatory @max-4xl:scroll-px-4 @max-4xl:overflow-x-auto @max-4xl:px-4 @max-4xl:py-1 sm:@max-4xl:-mx-6 sm:@max-4xl:scroll-px-6 sm:@max-4xl:px-6 @4xl:grid @4xl:grid-cols-4">
        {posts.map((post, index) => (
          <li
            key={post.url}
            className="m-0 flex @max-4xl:w-[17rem] @max-4xl:shrink-0 @max-4xl:snap-start"
          >
            <Card className={cn("group relative overflow-hidden p-0", cardFocus)}>
              <article className="flex h-full flex-col">
                <div className="relative aspect-4/5 overflow-hidden">
                  <img
                    src={versionPublicImage(withBlogBasePathForImageSrc(MOUNTAINS))}
                    alt=""
                    width={2112}
                    height={686}
                    fetchPriority="high"
                    decoding="async"
                    className={cn(
                      "absolute inset-y-0 m-0 h-full max-w-none object-cover transition-[filter] duration-500 motion-reduce:transition-none",
                      photoColour,
                    )}
                    style={{ width, left: `calc(${index * -100}% - ${index}rem)` }}
                  />
                  <FeaturedWindow
                    slug={post.url.split("/").at(-1) ?? ""}
                    className="grayscale transition-[filter] duration-500 group-hover:grayscale-0 group-has-[a:focus-visible]:grayscale-0 [@media(hover:none)]:grayscale-0 motion-reduce:transition-none"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Topic post={post} />
                    <PostDate post={post} />
                  </div>
                  <h3 className="m-0 font-sans-display text-lg leading-snug font-medium text-balance text-foreground decoration-prism-cyan-400/60 decoration-2 underline-offset-4 group-hover:underline">
                    <a href={post.url} className={stretchedLink}>
                      {post.title}
                    </a>
                  </h3>
                  <div className="mt-auto pt-1">
                    <Byline post={post} />
                  </div>
                </div>
              </article>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
