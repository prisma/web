import {
  isDatabase,
  isIntegration,
  isMiddleware,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";

/**
 * What an extension adds, derived from its tags the same way the docs tables
 * place entries: `database`, `middleware` and `integration` tags pick those groups, and
 * everything else adds column types, indexes, or query operations.
 */
export const EXTENSION_KINDS = ["database", "column-types", "middleware", "integration"] as const;
export type ExtensionKind = (typeof EXTENSION_KINDS)[number];

export const EXTENSION_KIND_LABELS: Record<ExtensionKind, string> = {
  database: "Database",
  "column-types": "Column types",
  middleware: "Middleware",
  integration: "Integration",
};

export function getExtensionKind(entry: ExtensionEntry): ExtensionKind {
  if (isDatabase(entry)) return "database";
  if (isMiddleware(entry)) return "middleware";
  if (isIntegration(entry)) return "integration";
  return "column-types";
}
