import Link from "next/link";
import { Check } from "lucide-react";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { getDatabaseLabel, EXTENSION_STATUS_LABELS } from "@prisma-docs/ui/data/extensions";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-command";
import { ExtensionTile } from "./extension-tile";
import { EXTENSION_KIND_LABELS, formatAddedAt, getExtensionKind } from "./kinds";
import { MONO } from "./mono";

/** Eclipse's standalone label role: muted, uppercase, monospace, widely tracked. */
export const LABEL = `${MONO} text-xs uppercase tracking-widest text-muted-foreground`;

/** Eclipse's link treatment for a stretched card link and inline links. */
export const LINK_UNDERLINE = "decoration-prism-cyan-400/60 decoration-2 underline-offset-4";

/**
 * One cell of the directory grid, set in Eclipse's type roles: a section title
 * for the name, the package in monospace with a copy button for its install
 * command, body text for what it adds, and meta text for who maintains it.
 * `showAddedAt` swaps the databases for the listing date, and `showKind` adds
 * the type label, both for the mixed "Recently added" row.
 */
export function ExtensionCard({
  entry,
  showAddedAt = false,
  showKind = false,
}: {
  entry: ExtensionEntry;
  showAddedAt?: boolean;
  showKind?: boolean;
}) {
  return (
    <li className="group/card relative flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground">
      <div className="flex items-start justify-between gap-3">
        <ExtensionTile entry={entry} />
        {showKind ? (
          <span className={LABEL}>{EXTENSION_KIND_LABELS[getExtensionKind(entry)]}</span>
        ) : null}
      </div>
      <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
        <Link
          href={`/extensions/${entry.slug}`}
          className="after:absolute after:inset-0 after:content-['']"
        >
          {entry.name}
        </Link>
      </h3>
      <div className="mt-0.5 flex min-w-0 items-center gap-1">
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
      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{entry.tldr}</p>
      <p className="mt-auto flex flex-wrap items-center gap-x-1.5 pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 text-foreground">
          {entry.source === "official" ? <Check aria-hidden className="size-3" /> : null}
          {entry.source === "official" ? "By Prisma" : entry.author.name}
        </span>
        <span aria-hidden>·</span>
        {showAddedAt ? (
          <time dateTime={entry.addedAt}>{formatAddedAt(entry.addedAt)}</time>
        ) : (
          <span>{entry.databases.map(getDatabaseLabel).join(", ")}</span>
        )}
        {entry.status === "experimental" ? (
          <>
            <span aria-hidden>·</span>
            <span className="text-prism-yellow-700">{EXTENSION_STATUS_LABELS.experimental}</span>
          </>
        ) : null}
      </p>
    </li>
  );
}
