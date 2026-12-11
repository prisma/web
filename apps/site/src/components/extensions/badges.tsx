import { Badge } from "@/components/ui/badge";
import { CheckBold, Database } from "@/components/icons/forma";
import {
  EXTENSION_SOURCE_DESCRIPTIONS,
  EXTENSION_SOURCE_LABELS,
  getDatabaseLabel,
  getMaturityBadge,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";

export function SourceBadge({ source }: { source: ExtensionEntry["source"] }) {
  if (source === "official") {
    return (
      <Badge
        variant="secondary"
        className="bg-prism-cyan-900 text-white"
        title={EXTENSION_SOURCE_DESCRIPTIONS.official}
      >
        <CheckBold aria-hidden />
        {EXTENSION_SOURCE_LABELS.official}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-black/[0.25] text-primary"
      title={EXTENSION_SOURCE_DESCRIPTIONS.community}
    >
      {EXTENSION_SOURCE_LABELS.community}
    </Badge>
  );
}

const MATURITY_BADGE = "border-prism-yellow-700/40 bg-prism-yellow-50 text-prism-yellow-700";

export function MaturityBadge({ entry }: { entry: ExtensionEntry }) {
  const badge = getMaturityBadge(entry);
  if (!badge) return null;
  return (
    <Badge
      asChild
      variant="outline"
      className={`${MATURITY_BADGE} hover:underline [a&]:hover:bg-prism-yellow-50 [a&]:hover:text-prism-yellow-700`}
    >
      <a href={badge.href} title={badge.title}>
        {badge.label}
      </a>
    </Badge>
  );
}

export function DatabaseBadges({ databases }: { databases: ExtensionEntry["databases"] }) {
  return (
    <>
      {databases.map((database) => (
        <Badge key={database} variant="outline" className="border-black/[0.2] text-foreground">
          <Database aria-hidden />
          {getDatabaseLabel(database)}
        </Badge>
      ))}
    </>
  );
}
