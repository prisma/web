import Link from "next/link";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { cn } from "@/lib/utils";
import type { SHAPES } from "@/components/brand/glass-prism";
import { Texture } from "@/components/brand/texture";
import { CardDownloads, CardMeta, LABEL, MaturityLine, PackageLine } from "./extension-card";
import { ExtensionTile } from "./extension-tile";
import { KindGlass } from "./kind-glass";
import { EXTENSION_KIND_LABELS, getExtensionKind } from "./kinds";
import { MONO } from "./mono";
import { pickFeatured } from "@/lib/extensions/featured-picks";

/**
 * The featured row at the top of the directory. Which extensions it shows is
 * decided by pickFeatured: our partners' first, then Generally Available
 * ones, new listings for their first two weeks, otherwise each in turn.
 *
 * Each panel shows one line of code. The extensions below have a line that
 * shows what they add. A partner's is from its own documentation, and the rest are
 * from their usage snippets (usage-snippets.ts), so keep them in step. Any other
 * extension shows its install command.
 */
const CODE: Record<string, string> = {
  cipherstash: "model User {\n  email cipherstash.TextSearch()\n}",
  paradedb: ".where((item) =>\n  search.matchAll(\n    item.description, 'running shoes'))",
  postgresql: "$ npm install @prisma/orm-postgres",
  pgvector: "extension vector {}\n\ntypes {\n  Embedding1536 = pgvector.Vector(1536)\n}",
  postgis: "extension postgis {}\n\ntypes {\n  Point4326 = postgis.Geometry(4326)\n}",
};

/**
 * One glass per panel position, so the row looks the same whichever
 * extensions are in it. Every shape is centred behind its snippet, at about
 * 384px tall (the widths differ because the shapes' proportions do), so each
 * fills its panel and bleeds off the top and bottom by the same amount. The
 * tilts (-4, 6 and 14 degrees) keep every edge at least 8 degrees off
 * parallel with any edge in the other two panels and with the panel's own
 * sides.
 */
const PANELS: {
  shape: keyof typeof SHAPES;
  /** Width, chosen so the three come out the same height, and tilt. */
  glass: string;
}[] = [
  { shape: "hexagon", glass: "w-96 -rotate-4" },
  { shape: "rect", glass: "w-120 rotate-6" },
  { shape: "triangle", glass: "w-112 rotate-14" },
];

/**
 * The install command, as one line when it fits the panel and otherwise split
 * after `npm install` with a shell line continuation, so a long scoped name
 * isn't cut off.
 */
function installCommand(packageName: string): string {
  const command = `$ npm install ${packageName}`;
  return command.length <= 40 ? command : `$ npm install \\\n    ${packageName}`;
}

export function FeaturedExtensions({
  entries,
  downloads = {},
  now,
}: {
  entries: ExtensionEntry[];
  /** npm downloads over the last 30 days, by package name, where known. */
  downloads?: Record<string, number>;
  /** When the page is rendered; it decides which extensions are featured. */
  now: Date;
}) {
  const featured = pickFeatured(entries, now).map((entry, index) => ({
    entry,
    code: CODE[entry.slug] ?? installCommand(entry.package),
    ...PANELS[index % PANELS.length],
  }));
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
              className="group/card relative flex w-80 flex-col shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground sm:w-96 xl:w-auto"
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
                    "relative max-w-full overflow-hidden rounded-lg border border-border bg-card px-2 py-3 text-xs text-foreground shadow-md max-sm:whitespace-pre-wrap sm:px-3",
                    MONO,
                  )}
                >
                  {code}
                </pre>
              </div>
              <div className="flex flex-1 items-start gap-4 p-4">
                <ExtensionTile entry={entry} />
                <div className="flex min-w-0 flex-1 flex-col self-stretch">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      <Link
                        href={`/extensions/${entry.slug}`}
                        className="after:absolute after:inset-0 after:content-['']"
                      >
                        {entry.name}
                      </Link>
                    </h3>
                    <div className="pt-1">
                      <CardDownloads downloads={downloads[entry.package] ?? null} />
                    </div>
                  </div>
                  <PackageLine entry={entry} className="mt-0.5" />
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{entry.tldr}</p>
                  <MaturityLine entry={entry} className="mt-2" />
                  <CardMeta entry={entry} className="mt-auto pt-4" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
