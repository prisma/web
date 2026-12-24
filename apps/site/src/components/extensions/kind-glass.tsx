import { useId } from "react";
import { GlassPrism, SHAPES } from "@/components/brand/glass-prism";
import { cn } from "@/lib/utils";
import type { ExtensionKind } from "./kinds";

/**
 * Each kind of extension gets one of the brand's glass shapes ("any shape can
 * be a Prisma"): a hexagon for a database, the store everything sits in; a
 * rectangle for column types, a column or a cell; a triangle for middleware,
 * the prism every query passes through; and a pentagon for an integration.
 */
export const EXTENSION_KIND_SHAPES: Record<ExtensionKind, keyof typeof SHAPES> = {
  database: "hexagon",
  "column-types": "rect",
  middleware: "triangle",
  integration: "pentagon",
};

/**
 * The kind's shape in colourless (ink) glass. Size and place it with className (w-*
 * and position, as GlassPrism takes). Each instance gets its own gradient id,
 * since SVG ids are global to the document and an entry can appear twice.
 */
export function KindGlass({
  kind,
  shape,
  className,
}: {
  kind: ExtensionKind;
  /** Overrides the kind's shape, for the featured row, where no two panels match. */
  shape?: keyof typeof SHAPES;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <GlassPrism
      shape={shape ?? EXTENSION_KIND_SHAPES[kind]}
      tint="ink"
      gradientId={`kind-glass-${id}`}
      className={className}
    />
  );
}

/** A 34px slot holding the kind's glass shape, in place of a logo. */
export function KindTile({ kind, className }: { kind: ExtensionKind; className?: string }) {
  return (
    <span aria-hidden className={cn("relative size-8.5 shrink-0 overflow-hidden", className)}>
      <KindGlass kind={kind} className="left-1/2 top-1/2 w-6 -translate-x-1/2 -translate-y-1/2" />
    </span>
  );
}

/**
 * Logos, by entry slug, for entries built on something with a logo of its own.
 * The rest show their author's mark instead (see ExtensionTile).
 *
 * The database and Supabase logos were already in public/icons. In
 * public/logos/extensions, three are each project's own, downloaded on
 * 2026-12-18: postgis.svg is postgis.net's site icon, zod.svg is logo.svg from the
 * colinhacks/zod repository (as linked from zod.dev), and arktype.svg is
 * arktype.io's site icon.
 *
 * Add `onDark` when a logo is hard to see on a dark card: the same file with
 * only its dark parts lightened. An author's picture that is too dark gets an
 * entry here too. See "Colours and dark mode" in apps/site/README.md.
 * The `-on-dark` files are our edits. Their lighter shades are not the brands'
 * published colours, except MongoDB's green.
 */
export const EXTENSION_LOGOS: Record<string, { src: string; onDark?: string }> = {
  postgresql: { src: "/icons/companies/postgres.svg" },
  mongodb: {
    src: "/icons/technologies/mongodbsimple.svg",
    onDark: "/icons/technologies/mongodbsimple-on-dark.svg",
  },
  sqlite: {
    src: "/icons/companies/sqlite.svg",
    onDark: "/icons/companies/sqlite-on-dark.svg",
  },
  mysql: {
    src: "/icons/technologies/mysqlsimple.svg",
    onDark: "/icons/technologies/mysqlsimple-on-dark.svg",
  },
  mariadb: {
    src: "/icons/technologies/mariadb.svg",
    onDark: "/icons/technologies/mariadb-on-dark.svg",
  },
  postgis: { src: "/logos/extensions/postgis.svg" },
  supabase: { src: "/icons/companies/supabase.svg" },
  "arktype-json": { src: "/logos/extensions/arktype.svg" },
  "better-auth": { src: "/icons/technologies/betterauth.png" },
  "zod-json": {
    src: "/logos/extensions/zod.svg",
    onDark: "/logos/extensions/zod-on-dark.svg",
  },
  zod: {
    src: "/logos/extensions/zod.svg",
    onDark: "/logos/extensions/zod-on-dark.svg",
  },
};
