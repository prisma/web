import {
  MATURITY_LEVELS,
  MATURITY_LEVEL_LABELS,
  type ExtensionEntry,
  type MaturityLevel,
} from "@prisma-docs/ui/data/extensions";

const LEVELS: (MaturityLevel | null)[] = [...MATURITY_LEVELS, null];

export type LevelGroup = {
  key: string;
  title: string;
  entries: ExtensionEntry[];
};

/** The entries by maturity level, most finished first, without empty groups. Each group keeps the order given. */
export function groupByLevel(entries: readonly ExtensionEntry[]): LevelGroup[] {
  return LEVELS.map((level) => ({
    key: level ?? "no-level",
    title: level === null ? "No level given" : MATURITY_LEVEL_LABELS[level],
    entries: entries.filter((entry) => entry.level === level),
  })).filter((group) => group.entries.length > 0);
}

/** A section where everything is Generally Available needs no subheading. */
export function needsLevelTitles(groups: readonly LevelGroup[]): boolean {
  return groups.some(({ key }) => key !== "ga");
}
