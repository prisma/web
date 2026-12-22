import type { ReactNode } from "react";
import { buttonVariants } from "@prisma-docs/ui/components/eclipse/button";
import { cn } from "@prisma-docs/ui/lib/cn";

import { SearchField } from "@/components/search-toggle";
import type { SeriesShelfItem } from "@/components/SeriesShelf";
import { buildListingHref } from "@/lib/blog-listing";
import { formatTag } from "@/lib/format";
import { tapTarget } from "@/lib/tap-target";
import { withBlogBasePath } from "@/lib/url";

const SERIES_LIMIT = 5;
const SERIES_LIMIT_SMALL = 2;

type Topic = {
  label: string;
  href: string;
  active: boolean;
  current?: "page" | "true";
  count?: number;
};

export interface ListingNavProps {
  tags: string[];
  /** The tag this listing is filtered by, if any. */
  tag?: string;
  currentPage: number;
  /** How many posts carry each tag, and how many there are in all. */
  tagCounts?: Record<string, number>;
  totalPosts?: number;
  series?: SeriesShelfItem[];
}

function getTopics({ tags, tag, currentPage, tagCounts, totalPosts }: ListingNavProps): Topic[] {
  return [
    {
      label: "All posts",
      href: buildListingHref(undefined, 1),
      active: !tag,
      // "page" only where this link is the page itself; on /blog/page/N it is
      // the section, and the pager marks the page.
      current: tag ? undefined : currentPage === 1 ? "page" : "true",
      count: totalPosts,
    },
    ...tags.map((item) => {
      const active = item === tag;
      return {
        label: formatTag(item),
        href: buildListingHref(item, 1),
        active,
        current: active ? (currentPage === 1 ? ("page" as const) : ("true" as const)) : undefined,
        count: tagCounts?.[item],
      };
    }),
  ];
}

function NavGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <h2 className="mt-0 mb-2 pl-2 font-mono! text-xs font-medium text-muted-foreground uppercase">
        {label}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-[3px] p-0">{children}</ul>
    </>
  );
}

function NavRow({
  href,
  label,
  count,
  active,
  current,
}: {
  href: string;
  label: string;
  count?: number;
  active?: boolean;
  current?: "page" | "true";
}) {
  return (
    <li className="m-0">
      <a
        href={href}
        title={label}
        aria-current={current}
        className={cn(
          "flex h-7.5 items-center justify-between gap-3 rounded-md px-2.5 text-sm no-underline transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active
            ? "bg-secondary font-medium text-foreground"
            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        )}
      >
        <span className="min-w-0 truncate">{label}</span>
        {count === undefined ? null : (
          <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
        )}
      </a>
    </li>
  );
}

/**
 * The listing pages' sidenav, in Eclipse's navigation pattern
 * (https://eclipse.prisma.io/docs/typography, "How to use", and that site's own
 * sidebar): 30px rows 3px apart, mono group labels 8px above and 2px to the left
 * of the row text, `bg-secondary` on the current page. It stands where
 * /changelog has its filters. The rows bleed 10px so their text lines up with
 * the header above. Shown from lg up; ListingTopics replaces it below that.
 */
export function ListingSidenav(props: ListingNavProps) {
  const series = (props.series ?? []).slice(0, SERIES_LIMIT);

  return (
    <aside className="hidden lg:block">
      <div className="sticky top-28 -mx-2.5 space-y-8">
        <SearchField label="Search the blog" />
        <nav data-topics aria-label="Filter posts by topic">
          <NavGroup label="Topic">
            {getTopics(props).map((topic) => (
              <NavRow key={topic.label} {...topic} />
            ))}
          </NavGroup>
        </nav>

        {series.length > 0 ? (
          <nav aria-label="Series">
            <NavGroup label="Series">
              {series.map((item) => (
                <NavRow
                  key={item.key}
                  href={withBlogBasePath(`/series/${item.key}`)}
                  label={item.title}
                  count={item.count}
                />
              ))}
              <NavRow href={withBlogBasePath("/series")} label="All series" />
            </NavGroup>
          </nav>
        ) : null}
      </div>
    </aside>
  );
}

/**
 * The same navigation below lg, as on /changelog: the topics as one scrollable
 * row, here of Eclipse buttons, and a quiet line of links under it.
 */
export function ListingTopics(props: ListingNavProps) {
  const series = (props.series ?? []).slice(0, SERIES_LIMIT_SMALL);
  const link =
    "relative inline-block rounded-md py-1 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:after:-inset-y-2 text-foreground no-underline decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] hover:underline";

  return (
    <>
      <SearchField label="Search the blog" className="mb-4 lg:hidden" />
      <nav
        data-topics
        data-topic-chips
        aria-label="Filter posts by topic"
        className="relative -mx-4 -mt-2 mb-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden"
      >
        <ul className="m-0 flex w-max list-none gap-2 p-0">
          {getTopics(props).map((topic) => (
            <li key={topic.label} className="m-0">
              <a
                href={topic.href}
                aria-current={topic.current}
                className={cn(
                  buttonVariants({ variant: topic.active ? "default" : "outline" }),
                  tapTarget,
                  "no-underline",
                )}
              >
                {topic.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {series.length > 0 ? (
        <nav aria-label="Series" className="mb-8 lg:hidden">
          <ul className="m-0 flex list-none flex-wrap items-baseline gap-x-4 gap-y-1 p-0 text-sm">
            <li aria-hidden className="m-0 text-muted-foreground">
              Series
            </li>
            {series.map((item) => (
              <li key={item.key} className="m-0">
                <a href={withBlogBasePath(`/series/${item.key}`)} className={cn(tapTarget, link)}>
                  {item.title}
                </a>
              </li>
            ))}
            <li className="m-0">
              <a href={withBlogBasePath("/series")} className={cn(tapTarget, link)}>
                All series
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </>
  );
}
