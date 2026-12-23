import Link from "next/link";
import { Check, TestTubeDiagonal } from "lucide-react";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import {
  MATURITY_LEVELS_URL,
  getCardMaturity,
  getDatabaseLabel,
} from "@prisma-docs/ui/data/extensions";
import { formatDownloadsCompact, formatDownloadsFull } from "@/lib/extensions/downloads";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-command";
import { ExtensionTile } from "./extension-tile";
import { EXTENSION_KIND_LABELS, getExtensionKind } from "./kinds";
import { MONO } from "./mono";
import { NpmOutlineMark } from "./npm-mark";

/** Eclipse's standalone label role: muted, uppercase, monospace, widely tracked. */
export const LABEL = `${MONO} text-xs uppercase tracking-widest text-muted-foreground`;

/** Eclipse's link treatment for a stretched card link and inline links. */
export const LINK_UNDERLINE = "decoration-prism-cyan-400/60 decoration-2 underline-offset-4";

/**
 * One cell of the directory grid, set in Eclipse's type roles: a section title
 * for the name, the package in monospace with a copy button for its install
 * command, body text for what it adds, and meta text for who maintains it.
 * `showKind` adds the type label, for the mixed "Recently added" row and the
 * submit form's preview. `downloads` is the
 * package's npm downloads over the last 30 days, shown in the top-right
 * corner when known; an extension below GA, or with no level
 * from its author, says so under its summary.
 */
export function ExtensionCard({
  entry,
  showKind = false,
  downloads = null,
  downloadsPlaceholder = false,
}: {
  entry: ExtensionEntry;
  showKind?: boolean;
  downloads?: number | null;
  /** For the submit form's preview: show where the count goes before npm has one. */
  downloadsPlaceholder?: boolean;
}) {
  return (
    <li className="group/card relative flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground">
      <div className="flex items-start justify-between gap-3">
        <ExtensionTile entry={entry} />
        <div className="flex flex-col items-end gap-1.5 pt-0.5">
          {showKind ? (
            <span className={LABEL}>{EXTENSION_KIND_LABELS[getExtensionKind(entry)]}</span>
          ) : null}
          <CardDownloads downloads={downloads} placeholder={downloadsPlaceholder} />
        </div>
      </div>
      <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
        <Link
          href={`/extensions/${entry.slug}`}
          className="after:absolute after:inset-0 after:content-['']"
        >
          {entry.name}
        </Link>
      </h3>
      <PackageLine entry={entry} className="mt-0.5" />
      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{entry.tldr}</p>
      <MaturityLine entry={entry} className="mt-2" />
      <CardMeta entry={entry} className="mt-auto pt-4" />
    </li>
  );
}

/** A test tube and the maturity level under the summary, when getCardMaturity has one to show. */
export function MaturityLine({ entry, className }: { entry: ExtensionEntry; className?: string }) {
  const maturity = getCardMaturity(entry);
  if (!maturity) return null;
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Above the card's stretched link, so it opens its own page and tooltip. */}
          <a
            href={MATURITY_LEVELS_URL}
            className={cn(
              "group/maturity relative z-10 flex w-fit items-center gap-1.5 text-xs text-muted-foreground",
              className,
            )}
          >
            {/* Yellow while the card is hovered, like the npm mark turning npm red. */}
            <TestTubeDiagonal
              aria-hidden
              className="size-3.5 shrink-0 transition-colors group-hover/card:text-prism-yellow-700 dark:group-hover/card:text-prism-yellow-400"
            />
            <span>
              Maturity level:{" "}
              <span
                className={cn("text-foreground group-hover/maturity:underline", LINK_UNDERLINE)}
              >
                {maturity.label}
              </span>
              <span className="sr-only">. {maturity.summary}</span>
            </span>
          </a>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6} aria-hidden>
          {maturity.summary}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** The package in monospace, with a copy button for its install command. */
export function PackageLine({ entry, className }: { entry: ExtensionEntry; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      <p
        className={cn("min-w-0 truncate text-xs text-muted-foreground", MONO)}
        title={entry.package}
      >
        {entry.package}
      </p>
      <CopyButton
        value={`npm install ${entry.package}`}
        label={`Copy install command for ${entry.name}`}
        className="-my-1.5"
      />
    </div>
  );
}

/**
 * The card's footer: who maintains it, then its databases.
 * Each item after the first brings its own dot, drawn just left of it. The
 * inner row reaches one gap past the left edge and the outer one clips it, so
 * an item that wraps to the start of a line loses its dot and no line ends or
 * starts with a stray separator.
 */
export function CardMeta({ entry, className }: { entry: ExtensionEntry; className?: string }) {
  const items = [
    {
      key: "author",
      className: "whitespace-nowrap text-foreground",
      content: (
        <>
          {entry.source === "official" ? <Check aria-hidden className="size-3" /> : null}
          {entry.source === "official" ? "By Prisma" : entry.author.name}
        </>
      ),
    },
    {
      key: "databases",
      className: undefined,
      content: entry.databases.map(getDatabaseLabel).join(", "),
    },
  ];
  return (
    <div className={cn("overflow-hidden", className)}>
      <p className="-ml-3 flex flex-wrap items-center text-xs text-muted-foreground">
        {items.map((item) => (
          <span
            key={item.key}
            className={cn(
              "relative ml-3 inline-flex items-center gap-1 before:absolute before:-left-2 before:content-['·'] before:text-muted-foreground",
              item.className,
            )}
          >
            {item.content}
          </span>
        ))}
      </p>
    </div>
  );
}

/**
 * The card's top-right signal: its npm downloads, compact, with the exact
 * figure in a tooltip on hover. The trigger sits above the card's stretched
 * link, so hovering it opens the tooltip instead of only highlighting the card.
 */
export function CardDownloads({
  downloads,
  placeholder = false,
}: {
  downloads: number | null;
  /** With no count, show the mark and a dash where the count will go. */
  placeholder?: boolean;
}) {
  if (downloads === null) {
    if (!placeholder) return null;
    return (
      <span className="inline-flex items-center gap-1 text-xs text-faint-foreground tabular-nums">
        <NpmOutlineMark className="size-3.5" />
        <span aria-hidden>–/mo</span>
        <span className="sr-only">npm downloads appear here once npm counts them</span>
      </span>
    );
  }
  const fullDownloads = `${formatDownloadsFull(downloads)} npm downloads in the last 30 days`;
  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {downloads !== null ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="relative z-10 inline-flex cursor-default items-center gap-1 tabular-nums">
                {/* npm red while the card is hovered, like the extension logos. */}
                <NpmOutlineMark className="size-3.5 transition-colors group-hover/card:text-[#cb3837]" />
                <span aria-hidden>{formatDownloadsCompact(downloads)}/mo</span>
                <span className="sr-only">{fullDownloads}</span>
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6} aria-hidden>
              {fullDownloads}
            </TooltipContent>
          </Tooltip>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
