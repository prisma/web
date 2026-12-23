import {
  Check,
  CircleCheck,
  Database,
  Layers,
  type LucideIcon,
  Rocket,
  Table2,
  Terminal,
  ThumbsUp,
} from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@prisma-docs/ui/lib/cn";

/** One line of a window: what it is on the left, and its state or value on the right. */
function Row({ children, value }: { children: ReactNode; value?: ReactNode }) {
  return (
    <div className="flex h-9 items-center justify-between gap-2 px-3">
      <span className="flex min-w-0 items-center gap-2 whitespace-nowrap">{children}</span>
      {value ? (
        <span className="flex shrink-0 items-center gap-1 text-muted-foreground">{value}</span>
      ) : null}
    </div>
  );
}

function RowIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return <Icon className={cn("size-3.5 shrink-0", className)} />;
}

interface FeaturedWindowContent {
  icon: LucideIcon;
  title: string;
  rows: ReactNode;
}

/**
 * What the window on each featured post's photo shows: its title, as a small piece
 * of product (client, 2026-12-22). Three rows each. Commands, services, issues and
 * votes are the post's own; the dropped tables are examples. A featured post that
 * is not listed here shows the photo alone, so add one when you feature a post.
 */
const WINDOWS: Record<string, FeaturedWindowContent> = {
  "prisma-orm-8": {
    icon: Rocket,
    title: "Prisma ORM 8",
    rows: [
      { name: "Faster", value: "42%" },
      { name: "Smaller", value: "80%" },
      { name: "TypeScript", value: "100%" },
    ].map(({ name, value }) => (
      <Row key={name} value={<span className="font-mono tabular-nums">{value}</span>}>
        <RowIcon icon={Check} className="text-prism-cyan-600 dark:text-prism-cyan-400" />
        {name}
      </Row>
    )),
  },
  "building-the-stack-for-the-next-million-products": {
    icon: Layers,
    title: "Your product",
    rows: [
      { name: "Compute", does: "App", colour: "bg-prism-red-500" },
      { name: "ORM", does: "Queries", colour: "bg-prism-cyan-400" },
      { name: "Postgres", does: "Data", colour: "bg-prism-yellow-300" },
    ].map(({ name, does, colour }) => (
      <Row key={name} value={does}>
        <span className={cn("mx-0.5 size-2.5 rounded-xs", colour)} />
        <span className="font-medium">{name}</span>
      </Row>
    )),
  },
  "2026-in-review-claude-dropped-my-database": {
    icon: Database,
    title: "Production",
    rows: ["users", "orders", "payments"].map((table) => (
      <Row
        key={table}
        value={<span className="text-destructive dark:text-prism-red-300">Dropped</span>}
      >
        <RowIcon icon={Table2} className="text-muted-foreground" />
        <span className="font-mono text-muted-foreground line-through decoration-destructive">
          {table}
        </span>
      </Row>
    )),
  },
  "prisma-compute-generally-available": {
    icon: Rocket,
    title: "Storefront",
    rows: (
      <>
        <Row>
          <RowIcon icon={Terminal} className="text-muted-foreground" />
          <span className="font-mono">npx prisma deploy</span>
        </Row>
        {["api", "database"].map((service) => (
          <Row key={service} value="Live">
            <RowIcon icon={Check} className="text-prism-cyan-600 dark:text-prism-cyan-400" />
            <span className="font-mono">{service}</span>
          </Row>
        ))}
      </>
    ),
  },
  "prisma-orm-8-closes-330-most-requested-issues": {
    icon: CircleCheck,
    title: "Hundreds of issues resolved",
    rows: [
      { name: "Typed JSON", votes: 799 },
      { name: "PostGIS", votes: 669 },
      { name: "Union types", votes: 462 },
    ].map(({ name, votes }) => (
      <Row
        key={name}
        value={
          <>
            <ThumbsUp className="size-3" />
            <span className="font-mono tabular-nums">{votes}</span>
          </>
        }
      >
        <RowIcon icon={Check} className="text-prism-cyan-600 dark:text-prism-cyan-400" />
        {name}
      </Row>
    )),
  },
};

/**
 * Eclipse's code block (https://eclipse.prisma.io/docs/components/code), its frame
 * and file header, in the middle of a featured card's photo. Flat, with no shadow
 * (client, 2026-12-22). Decorative: the title is right under it.
 */
export function FeaturedWindow({ slug, className }: { slug: string; className?: string }) {
  const content = WINDOWS[slug];
  if (!content) return null;
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-x-5 top-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-(--border-weak) bg-card text-xs text-foreground select-none",
        className,
      )}
    >
      <div className="flex h-9 items-center gap-2 border-b border-(--border-weak) px-3 font-medium text-muted-foreground">
        <RowIcon icon={content.icon} />
        {content.title}
      </div>
      <div className="divide-y divide-(--border-weak)">{content.rows}</div>
    </div>
  );
}
