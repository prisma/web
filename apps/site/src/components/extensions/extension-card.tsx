import Link from "next/link";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { CheckBold } from "@/components/icons/forma";
import {
  EXTENSION_SOURCE_DESCRIPTIONS,
  EXTENSION_SOURCE_LABELS,
  getDatabaseLabel,
  getMaturityBadge,
} from "@prisma-docs/ui/data/extensions";
import { MONO } from "./copy-command";

const CHIP =
  "inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[11px] font-medium";
const SOURCE_CHIP = {
  official: `${CHIP} border-prism-cyan-900 bg-prism-cyan-900 text-white`,
  community: `${CHIP} border-black/[0.25] text-primary`,
};
const MATURITY_CHIP = `${CHIP} border-prism-yellow-700/40 bg-prism-yellow-50 text-prism-yellow-700`;

/**
 * One cell of the directory grid: name, package, what it adds, and where it
 * runs. Kept to a fixed shape so a page of cards scans as a table would; the
 * install command and registration snippets live on the detail page.
 */
export function ExtensionCard({ entry }: { entry: ExtensionEntry }) {
  const badge = getMaturityBadge(entry);
  return (
    <li className="group relative flex flex-col gap-2.5 rounded-xl border border-black/[0.12] bg-white p-4 transition-colors hover:border-primary hover:bg-paper">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-[15px] font-semibold leading-snug text-primary">
          <Link
            href={`/extensions/${entry.slug}`}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {entry.name}
          </Link>
        </h3>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          <span
            className={`relative z-10 ${SOURCE_CHIP[entry.source]}`}
            title={EXTENSION_SOURCE_DESCRIPTIONS[entry.source]}
          >
            {entry.source === "official" ? <CheckBold aria-hidden className="size-2.5" /> : null}
            {EXTENSION_SOURCE_LABELS[entry.source]}
          </span>
          {badge ? (
            <a
              href={badge.href}
              title={badge.title}
              aria-label={`${entry.name}: ${badge.label}, what this maturity level means`}
              className={`relative z-10 hover:underline ${MATURITY_CHIP}`}
            >
              {badge.label}
            </a>
          ) : null}
        </div>
      </div>
      <p className={`truncate text-xs text-muted-foreground ${MONO}`} title={entry.package}>
        {entry.package}
      </p>
      <p className="line-clamp-2 text-[13px] leading-relaxed text-foreground">{entry.tldr}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-muted-foreground">
        <span className="text-primary">{entry.author.name}</span>
        <span aria-hidden>·</span>
        <span>{entry.databases.map(getDatabaseLabel).join(", ")}</span>
      </div>
    </li>
  );
}
