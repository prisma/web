import {
  MATURITY_LEVELS,
  MATURITY_LEVEL_LABELS,
  type ExtensionEntry,
  type MaturityLevel,
} from "@prisma-docs/ui/data/extensions";

export type LevelGroup = {
  level: MaturityLevel;
  title: string;
  entries: ExtensionEntry[];
};

/** The entries by maturity level, most finished first, without empty groups. Each group keeps the order given. */
export function groupByLevel(entries: readonly ExtensionEntry[]): LevelGroup[] {
  return MATURITY_LEVELS.map((level) => ({
    level,
    title: MATURITY_LEVEL_LABELS[level],
    entries: entries.filter((entry) => entry.level === level),
  })).filter((group) => group.entries.length > 0);
}
