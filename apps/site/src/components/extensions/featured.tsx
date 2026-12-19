import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { cn } from "@/lib/utils";
import type { SHAPES } from "@/components/brand/glass-prism";
import { Texture } from "@/components/brand/texture";
import { LABEL } from "./extension-card";
import { ExtensionTile } from "./extension-tile";
import { KindGlass } from "./kind-glass";
import { EXTENSION_KIND_LABELS, getExtensionKind } from "./kinds";
import { MONO } from "./mono";

/**
 * The editorial row at the top of the directory: one database package and the
 * two most asked-for column types. Each snippet is the line from the entry's
 * usage snippet (usage-snippets.ts) that shows what it adds, so keep them in
 * step. An entry that is hidden or removed simply drops out.
 *
 * Each panel gets its own glass shape and nothing else differs: every shape is
 * centred behind its snippet, at about 384px tall (the widths differ
 * because the shapes' proportions do), so each fills its panel and bleeds off
 * the top and bottom by the same amount. The tilts (-4, 6 and 14 degrees) keep
 * every edge at least 8 degrees off parallel with any edge in the other two
 * panels and with the panel's own sides.
 */
const FEATURED: {
  slug: string;
  code: string;
  shape: keyof typeof SHAPES;
  /** Width, chosen so the three come out the same height, and tilt. */
  glass: string;
}[] = [
  {
    slug: "postgresql",
    code: "$ npm install @prisma/orm-postgres",
    shape: "hexagon",
    glass: "w-96 -rotate-4",
  },
  {
    slug: "pgvector",
    code: "types {\n  Embedding1536 = pgvector.Vector(1536)\n}",
    shape: "rect",
    glass: "w-120 rotate-6",
  },
  {
    slug: "postgis",
    code: "types {\n  Point4326 = postgis.Geometry(4326)\n}",
    shape: "triangle",
    glass: "w-112 rotate-14",
  },
];

export function FeaturedExtensions({ entries }: { entries: ExtensionEntry[] }) {
  const featured = FEATURED.flatMap((item) => {
    const entry = entries.find((candidate) => candidate.slug === item.slug);
    return entry ? [{ ...item, entry }] : [];
  });
  if (featured.length === 0) return null;

  return (
    <section aria-labelledby="featured-extensions">
      <h2 id="featured-extensions" className="sr-only">
        Featured
      </h2>
      <div className="-mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 xl:mx-0 xl:overflow-visible xl:px-0 xl:pb-0">
        <ul className="flex gap-4 xl:grid xl:grid-cols-3">
          {featured.map(({ entry, code, shape, glass }) => (
            <li
              key={entry.slug}
              className="group/featured relative w-80 shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground sm:w-96 xl:w-auto"
            >
              <div className="relative flex h-44 items-center justify-center overflow-hidden bg-surface px-2 sm:h-48 sm:px-4">
                <Texture opacity={0.05} />
                <KindGlass
                  kind={getExtensionKind(entry)}
                  shape={shape}
                  className={cn(
                    "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-30",
                    glass,
                  )}
                />
                <span
                  className={cn(
                    "absolute right-3 top-3 rounded-md bg-card px-2 py-0.5 shadow-sm",
                    LABEL,
                  )}
                >
                  {EXTENSION_KIND_LABELS[getExtensionKind(entry)]}
                </span>
                <pre
                  aria-hidden
                  className={cn(
                    "relative max-w-full overflow-hidden rounded-lg border border-border bg-card px-2 py-3 text-xs text-foreground shadow-md sm:px-3",
                    MONO,
                  )}
                >
                  {code}
                </pre>
              </div>
              <div className="flex items-start gap-4 p-4">
                <ExtensionTile entry={entry} />
                <div className="min-w-0">
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    <Link
                      href={`/extensions/${entry.slug}`}
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      {entry.name}
                    </Link>
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{entry.tldr}</p>
                </div>
                <ArrowRight
                  aria-hidden
                  className="ml-auto mt-1 size-4 shrink-0 text-foreground opacity-0 transition-opacity group-hover/featured:opacity-100"
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
