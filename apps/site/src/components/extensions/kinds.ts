import { isDatabase, isMiddleware, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";

/**
 * What an extension adds, derived from its tags the same way the docs tables
 * place entries: `database` and `middleware` tags pick those groups, and
 * everything else adds column types, indexes, or query operations.
 */
export const EXTENSION_KINDS = ["database", "column-types", "middleware"] as const;
export type ExtensionKind = (typeof EXTENSION_KINDS)[number];

export const EXTENSION_KIND_LABELS: Record<ExtensionKind, string> = {
  database: "Database",
  "column-types": "Column types",
  middleware: "Middleware",
};

export function getExtensionKind(entry: ExtensionEntry): ExtensionKind {
  if (isDatabase(entry)) return "database";
  if (isMiddleware(entry)) return "middleware";
  return "column-types";
}
