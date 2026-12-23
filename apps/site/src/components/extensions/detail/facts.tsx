import {
  MATURITY_LEVELS_URL,
  getDatabaseLabel,
  getMaturityLabel,
  getNpmUrl,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";
import { formatDownloadsFull } from "@/lib/extensions/downloads";
import { cn } from "@/lib/utils";
import { LINK_UNDERLINE } from "../extension-card";
import { EXTENSION_KIND_LABELS, getExtensionKind } from "../kinds";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** 2026-09-09 as "9 September 2026", the international order. */
export function formatAddedAt(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export type Fact = { label: string; value: React.ReactNode };

/** What the page states about an extension, in the order the facts list shows it. */
export function getFacts(entry: ExtensionEntry, downloads: number | null): Fact[] {
  return [
    { label: "Type", value: EXTENSION_KIND_LABELS[getExtensionKind(entry)] },
    {
      label: "Maintainer",
      value: (
        <a
          href={entry.author.url}
          className={cn("text-foreground underline", LINK_UNDERLINE)}
          rel="noopener noreferrer"
        >
          {entry.source === "official" ? "Prisma" : entry.author.name}
        </a>
      ),
    },
    {
      label: "Maturity level",
      value:
        entry.level === null ? (
          getMaturityLabel(entry)
        ) : (
          <a href={MATURITY_LEVELS_URL} className={cn("text-foreground underline", LINK_UNDERLINE)}>
            {getMaturityLabel(entry)}
          </a>
        ),
    },
    { label: "Databases", value: entry.databases.map(getDatabaseLabel).join(", ") },
    ...(downloads === null
      ? []
      : [{ label: "npm downloads", value: `${formatDownloadsFull(downloads)} in 30 days` }]),
    { label: "Listed", value: formatAddedAt(entry.addedAt) },
  ];
}

export type ExtensionLink = {
  label: string;
  href: string;
  external: boolean;
  /** The host's mark shown before the label, where it has one. */
  mark?: "github" | "npm";
};

export function getLinks(entry: ExtensionEntry): ExtensionLink[] {
  return [
    {
      label: "Source",
      href: entry.repo,
      external: true,
      mark: new URL(entry.repo).hostname === "github.com" ? "github" : undefined,
    },
    { label: "npm", href: getNpmUrl(entry), external: true, mark: "npm" },
    ...(entry.docs
      ? [
          {
            label: "Docs",
            href: entry.docs,
            external: !entry.docs.startsWith("https://www.prisma.io/"),
          },
        ]
      : []),
    ...(entry.example ? [{ label: "Example", href: entry.example, external: true }] : []),
  ];
}

/**
 * The facts as two columns of plain text, label then value, in the submit
 * page's sidebar type: small, muted labels and foreground values, no card.
 */
export function FactList({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-sm", className)}>
      {facts.map((fact) => (
        <div key={fact.label} className="contents">
          <dt className="text-muted-foreground">{fact.label}</dt>
          <dd className="break-words text-foreground">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const EDIT_LISTING_URL =
  "https://github.com/prisma/web/tree/main/packages/ui/src/data/extensions";
