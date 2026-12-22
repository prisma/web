import { cn } from "@prisma-docs/ui/lib/cn";

import { LightOnly } from "@/components/LightOnly";
import { SpectralHeaderBackdrop } from "@/components/chrome/spectral-header-backdrop";
import { formatLongDate } from "@/lib/format";
import { tapTarget } from "@/lib/tap-target";
import { withBlogBasePath } from "@/lib/url";

/** The changelog's RSS glyph (apps/site/src/components/icons/forma.tsx). */
function RssIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      className={className}
    >
      <path d="M4.5 11.5a8 8 0 0 1 8 8" />
      <path d="M4.5 4.5a15 15 0 0 1 15 15" />
      <circle cx="5.5" cy="18.5" r="1" />
    </svg>
  );
}

/**
 * The header the listing pages share: the site's utility page header
 * (/changelog, /extensions), ported from
 * apps/site/src/components/brand/utility-page-header.tsx. Keep the container,
 * heights and type in step with it. The row under the lead is the
 * changelog's: the latest date, a divider and the RSS icon.
 *
 * The site switches its height and padding at Tailwind's 48rem, while the
 * blog's own `md` is 874px, hence `min-[48rem]`. The negative margin cancels
 * the spacer under the blog's fixed nav, so the backdrop runs to the top.
 */
export function BlogListingHero({
  title,
  description,
  eyebrow,
  latest,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  /** ISO date of the newest post in this listing. */
  latest?: string;
}) {
  return (
    <header className="relative -mt-20 min-h-[27.5rem] overflow-hidden bg-white pt-32 pb-12 sm:-mt-24 min-[48rem]:min-h-[27rem] min-[48rem]:pt-40 min-[48rem]:pb-14">
      <LightOnly />
      <SpectralHeaderBackdrop />
      <div className="relative mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
        {eyebrow ? <p className="mt-0 mb-5 text-sm text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="m-0 font-sans-display text-[clamp(2.5rem,5vw,3.75rem)] leading-[1.05] font-medium text-foreground-neutral-strong">
          {title}
        </h1>
        <p className="mt-5 mb-0 max-w-[60ch] text-lg leading-relaxed text-pretty text-muted-foreground">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          {latest ? (
            <>
              <p className="m-0 text-muted-foreground">
                Latest post{" "}
                <time dateTime={latest} className="text-foreground">
                  {formatLongDate(latest)}
                </time>
              </p>
              <span aria-hidden className="h-4 w-px bg-stroke-neutral-strong" />
            </>
          ) : null}
          <a
            href={withBlogBasePath("/rss.xml")}
            aria-label="RSS feed"
            title="RSS feed"
            className={cn(
              tapTarget,
              "relative inline-flex size-8 items-center justify-center rounded-full text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:after:-inset-x-1.5",
            )}
          >
            <RssIcon className="size-5" />
          </a>
        </div>
      </div>
    </header>
  );
}
