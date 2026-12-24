import Link from "next/link";
import { cn } from "@prisma-docs/ui/lib/cn";

export type SeriesShelfItem = {
  key: string;
  title: string;
  description?: string;
  count: number;
  featured?: boolean;
};

// Same card language as PostCard: hairline at rest, a shadow lift on hover, no
// prism ring (client, 2026-11-24: "too much"). Featured series sit on
// `card-wash` instead of the page surface.
const seriesSurface =
  "group relative flex h-full flex-col rounded-square-high border border-stroke-neutral p-5 shadow-box-low transition-shadow duration-500 hover:shadow-box motion-reduce:transition-none";

function SeriesCard({ item, variant }: { item: SeriesShelfItem; variant: "compact" | "full" }) {
  const featured = item.featured;
  return (
    <Link
      href={`/series/${item.key}`}
      // Dark cards take the docs' surface step (#1a1a1a on the #0f0f0f page)
      // so they read as raised panels, matching PostCard.
      className={cn(
        seriesSurface,
        featured ? "bg-card-wash" : "bg-background-default dark:bg-background-neutral-weak",
      )}
    >
      <div className="type-heading-2xs mb-2 flex items-center gap-2">
        {featured ? <span className="text-foreground-ppg">Featured</span> : null}
        <span className="text-foreground-neutral-weak">
          {item.count} {item.count === 1 ? "part" : "parts"}
        </span>
      </div>
      <div
        className={cn(
          "type-heading-lg text-foreground-neutral-strong",
          variant === "compact" ? "line-clamp-2" : null,
        )}
      >
        {item.title}
      </div>
      {item.description && variant === "full" ? (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-foreground-neutral-weak">
          {item.description}
        </p>
      ) : null}
    </Link>
  );
}

/**
 * Full index of every series, used on /blog/series. Featured items render
 * first with a brand-accented border.
 */
export function SeriesIndexGrid({ series }: { series: SeriesShelfItem[] }) {
  if (series.length === 0) return null;
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {series.map((item) => (
        <li key={item.key}>
          <SeriesCard item={item} variant="full" />
        </li>
      ))}
    </ul>
  );
}
