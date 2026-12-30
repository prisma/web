import Link from "next/link";
import { Marker } from "@/components/brand/marker";
import { PrismButtonPlain } from "@/components/brand/prism-button";
import {
  AppWindow,
  CheckBold,
  Database,
  Layers,
  Server,
  Shield,
  Table,
  Upload,
} from "@/components/icons/forma";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { NO_DAILY_BACKUPS } from "./pricing-plans";

// Detailed spec table — Shane (2026-07-29): "we'd need to bring back the
// detailed spec tables further down the page, these tend to be quite
// important for our users". Also the "full limits table lower on the page"
// Ankur asked for.
//
// Rows and values are taken from the live "Compare plans" table
// (https://www.prisma.io/pricing, read 2026-07-29) so the structure matches
// what their users already know.
//
// Every cell carries a real figure — there are no placeholders. The four rows
// that once read "TBC" (cache tag invalidations, cache purge requests, Free
// backups, support tiers) were restored from the pre-rebrand pricing table at
// apps/site/src/app/pricing/pricing-data.ts (commit 528ab05fc^), which is the
// same live table this one was modelled on. If a figure genuinely moves, edit
// it — don't reintroduce a placeholder, since the page has no legend
// explaining one (that note was pulled on the client's instruction 2026-07-30).
//
// The Accelerate open question was resolved 2026-08-25: the limits come back,
// but only in this table — deliberately NOT in the plan cards, so they are
// documented without being highlighted. The 60,000-operation allowance,
// operation overage, and per-query egress figures are the last ones the old
// site published, from the plan cards' acceleratePoints in pricing-data.ts at
// b41116959; the invalidation and purge rows were already restored from its
// comparison table.
const YES = "yes";

// Words instead of a bare em dash (critique 2026-11-22: one dash meant three
// different things, and at 2.1:1 it barely showed). Wording is the docs' own
// (docs compute/pricing.mdx "Included usage by plan", checked 2026-11-22), so
// the page and the docs say the same thing:
//  - HARD_LIMIT ("No usage billing"): Free has monthly limits and no usage
//    billing, so there is no overage price. (Postgres: queries stop at the
//    Free allowance, docs postgres/faq.mdx. Compute: the docs don't say what
//    happens at the limit, so the cell says only what they do say.)
//  - NOT_AVAILABLE: the feature isn't on that plan (cache tag invalidations on
//    Free and Starter). Free's daily backups cell says NO_DAILY_BACKUPS instead.
const HARD_LIMIT = "No usage billing";

// Footnote on the point-in-time recovery row. Exported, like the
// direct-connections note below, so the Markdown rendition prints it too.
export const PITR_NOTE =
  "Restore to any moment in the plan's window, up to 10 minutes ago, into a new database.";

// Footnote on the Accelerate cache group's first row. Those rows apply only to
// hosted Accelerate connections, and readers took them for a cache built into
// Prisma Postgres (docs postgres/faq "Caching" says there is none).
export const NO_QUERY_CACHE_NOTE = "Prisma Postgres has no query cache of its own.";

// Footnote on the Buckets storage row. Buckets were free with no published limits
// until billing starts on 1 February 2027.
export const BUCKETS_BILLING_NOTE =
  "Buckets usage isn't billed before 1 February 2027. The amounts included are the same on every plan.";

// Footnote on the direct-connections row. Exported so the Markdown rendition
// (lib/markdown/pricing.ts) prints the same sentence.
export const DIRECT_CONNECTIONS_NOTE =
  "Each database has 50 / 50 / 250 / 500 Postgres connections. 5 are reserved for Prisma's " +
  "internal admin access, so 45 / 45 / 245 / 495 are available to you. The pooler's own " +
  "connections to Postgres (up to 25 / 25 / 125 / 250) count against this number, so on Pro " +
  "a busy pooler leaves 120 direct connections.";
const NOT_AVAILABLE = "Not available";
const QUIET_VALUES = new Set([HARD_LIMIT, NOT_AVAILABLE, "—"]);

type CellLink = { token: string; href: string };
type Row = {
  label: string;
  values: [string, string, string, string];
  /** Optional per-column list of inline link spans. Keyed by column index
      (0-3), each entry splices a next/link in for the first match of each
      token inside the plain cell string. */
  cellLinks?: Partial<Record<0 | 1 | 2 | 3, CellLink[]>>;
  /** Optional footnote shown in small type under the row label, for a figure
      that needs one sentence of context to read correctly. */
  note?: string;
};

type Group = {
  label: string;
  /** Glyph + brand colour, cycling the prism trio down the table so the group
      bands give a long table some rhythm to navigate by. */
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  rows: Row[];
  /** An optional link shown at the right of the group header, for a group
      whose label alone leaves the reader with nowhere to go next. */
  note?: { text: string; href: string };
};

// Monthly price is plan-level, not a Postgres feature, so it sits above the
// product groups rather than inside one — hoisted when "Database usage" was
// renamed "Prisma Postgres" to mirror the plan cards' group labels (Shane,
// 2026-08-24).
const PLAN_ROW: Row = {
  label: "Monthly price",
  values: ["$0", "$10", "$49", "$129"],
};

export const GROUPS: Group[] = [
  {
    label: "Prisma Postgres",
    icon: Database,
    color: "text-prism-cyan-500",
    rows: [
      {
        label: "Operations included",
        values: ["200k", "1M", "10M", "50M"],
      },
      {
        label: "Operation overage",
        values: ["No usage billing", "$8 per million", "$2 per million", "$1 per million"],
      },
      {
        label: "Storage included",
        values: ["2 GB", "10 GB", "50 GB", "100 GB"],
      },
      {
        label: "Storage overage",
        values: ["No usage billing", "$2.00 per GB", "$1.50 per GB", "$1.00 per GB"],
      },
      { label: "Databases", values: ["50", "1,000", "1,000", "1,000"] },
      {
        label: "Data transfer",
        values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"],
      },
      // The Console's spending limit is a paid-plan setting (docs
      // console/more/billing.mdx). Free has no usage billing and its queries
      // stop at the allowance, so its spending is capped at $0 in effect:
      // "Fixed at $0" is true and is the fair reading (client, 2026-11-22).
      // Pinned by pricing-claims.test.tsx.
      { label: "Spend limits", values: ["Fixed at $0, no card required", YES, YES, YES] },
    ],
  },
  {
    // Compute GA (Shane, 2026-08-24): Compute pricing goes in this table, not
    // its own section. Numbers are LOCKED IN, hand-entered by Shane, and must
    // match the plan cards (pricing-plans.tsx). Free has hard monthly limits
    // for every meter and no usage billing. Paid plans include requests and
    // bill memory, CPU, and bandwidth by use.
    label: "Prisma Compute",
    icon: AppWindow,
    // -500 rather than -400: at 16px on white the lighter amber reads as washed
    // out next to the cyan and red glyphs.
    color: "text-prism-yellow-500",
    rows: [
      {
        label: "Requests included",
        values: ["1M", "5M", "20M", "100M"],
      },
      {
        label: "Request price",
        values: ["No usage billing", "$1 per million", "$1 per million", "$1 per million"],
      },
      // One row per meter (client, 2026-11-22: "clear and honest, but not
      // unnecessarily unfair to us"). Free shows its monthly allowance; paid
      // plans show the rate they bill per use from the first unit (docs
      // compute/pricing.mdx: paid plans include no memory, CPU or bandwidth).
      // The earlier "included" + "price" pair put "Billed per use" under an
      // "…included" label beside Free's allowance, which read as upgrading
      // taking something away. Same facts, without the false downgrade.
      {
        label: "Provisioned memory",
        values: [
          "360 GB-hours / month",
          "$0.006 per GB-hour",
          "$0.006 per GB-hour",
          "$0.006 per GB-hour",
        ],
      },
      {
        label: "Active CPU",
        values: [
          "4 vCPU-hours / month",
          "$0.064 per vCPU-hour",
          "$0.064 per vCPU-hour",
          "$0.064 per vCPU-hour",
        ],
      },
      {
        label: "Outbound bandwidth",
        values: ["10 GB / month", "$0.025 per GB", "$0.025 per GB", "$0.025 per GB"],
      },
      { label: "Scale to zero when idle", values: [YES, YES, YES, YES] },
    ],
  },
  {
    // Every plan includes the same amounts, and storage is billed on the average
    // stored over the month. Must match the Buckets offers in the Console's
    // billing plans. Writes include PUT, COPY, POST and LIST requests; reads are
    // GET and everything else.
    label: "Buckets",
    icon: Upload,
    color: "text-prism-red-500",
    note: { text: "How Buckets are billed", href: "/docs/storage#pricing" },
    rows: [
      {
        label: "Storage included",
        values: ["10 GiB", "10 GiB", "10 GiB", "10 GiB"],
        note: BUCKETS_BILLING_NOTE,
      },
      {
        label: "Storage overage",
        values: ["No usage billing", "$0.015 per GiB", "$0.015 per GiB", "$0.015 per GiB"],
      },
      { label: "Write requests included", values: ["1M", "1M", "1M", "1M"] },
      {
        label: "Write request overage",
        values: ["No usage billing", "$4 per million", "$4 per million", "$4 per million"],
      },
      { label: "Read requests included", values: ["1M", "1M", "1M", "1M"] },
      {
        label: "Read request overage",
        values: ["No usage billing", "$0.40 per million", "$0.40 per million", "$0.40 per million"],
      },
      {
        label: "Data transfer",
        values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"],
      },
    ],
  },
  {
    label: "Managed connection pool",
    icon: Server,
    color: "text-prism-cyan-500",
    rows: [
      // Connection limits are per database: every database is its own Postgres
      // instance with its own pooler, and each gets the plan's full limits
      // (confirmed by the Metal team, 2026-11-25). The direct figure is what
      // customers can use: 5 of each database's Postgres connections are
      // reserved for Prisma's admin access, and the pooler's own connections
      // count against it. Free's pooled limit is published as 500 (product
      // decision, 2026-12-01).
      // Canonical table: docs postgres/database/connection-pooling#connection-limits.
      {
        label: "Pooled connections (per database)",
        values: ["500", "1,000", "5,000", "10,000"],
      },
      {
        label: "Direct connections (per database)",
        values: ["45", "45", "245", "495"],
        note: DIRECT_CONNECTIONS_NOTE,
      },
      {
        label: "Connection idle timeout",
        values: ["60 minutes", "60 minutes", "60 minutes", "60 minutes"],
      },
      // Was "Auto-scaling: Included", carried over from the Accelerate
      // connection pool. The Prisma Postgres pool has fixed per-plan limits
      // and runs PgBouncer "in transactional pool mode"
      // (docs/postgres/database/connection-pooling, checked 2026-10-22).
      {
        label: "Pool mode",
        values: ["Transaction", "Transaction", "Transaction", "Transaction"],
      },
      {
        label: "Operation response size",
        values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"],
      },
      // "Pooled connections enforce a 10-minute query timeout ... a direct
      // connection where no timeout is enforced"
      // (docs/postgres/database/connection-pooling, checked 2026-10-22).
      {
        label: "Operation duration (db queries)",
        values: [
          "10 min pooled, unlimited direct",
          "10 min pooled, unlimited direct",
          "10 min pooled, unlimited direct",
          "10 min pooled, unlimited direct",
        ],
      },
      {
        label: "Operation duration (interactive)",
        values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"],
      },
    ],
  },
  {
    // Accelerate limits restored 2026-08-25 — table only, not the plan cards
    // (see the header note). Values are the old site's last published figures.
    // Accelerate in front of other databases was retired on December 8, 2026.
    // Hosted Accelerate connections to Prisma Postgres keep working (at least
    // 30 days' notice before any cutoff) and bill as below, so the rows stay
    // and the label says so. The header links to
    // /docs/accelerate#retirement-options, which gives the switch path.
    label: "Accelerate cache (existing hosted Accelerate connections only)",
    icon: Layers,
    color: "text-prism-yellow-500",
    note: { text: "How to switch", href: "/docs/accelerate#retirement-options" },
    rows: [
      {
        label: "Operations included",
        values: ["60,000", "60,000", "60,000", "60,000"],
        note: NO_QUERY_CACHE_NOTE,
      },
      {
        label: "Operation overage",
        values: ["No usage billing", "$0.018 per 1,000", "$0.008 per 1,000", "$0.006 per 1,000"],
      },
      {
        label: "Egress included",
        values: ["1 KiB per query", "1 KiB per query", "1 KiB per query", "2 KiB per query"],
      },
      {
        label: "Egress overage",
        values: ["No usage billing", "$0.09 per GiB", "$0.09 per GiB", "$0.08 per GiB"],
      },
      // Live-page values, restored from the pre-rebrand table
      // (apps/site/src/app/pricing/pricing-data.ts at 528ab05fc^). Free and
      // Starter get no tag invalidations at all, hence the em dash.
      {
        label: "Cache tag invalidations",
        values: [
          "Not available",
          "Not available",
          "$0.002 per 1,000, max 10,000 per day",
          "$0.001 per 1,000, max 100,000 per day",
        ],
      },
      {
        label: "Cache purge requests",
        values: ["5 per hour", "5 per hour", "10 per hour", "20 per hour"],
      },
    ],
  },
  {
    label: "Data",
    icon: Table,
    color: "text-prism-red-500",
    rows: [
      { label: "Query insights", values: [YES, YES, YES, YES] },
      { label: "View and edit your data", values: [YES, YES, YES, YES] },
      // Free has no daily backups: /postgres/database/backups says snapshots are
      // a Starter, Pro, and Business feature.
      {
        label: "Daily backups",
        values: [
          NO_DAILY_BACKUPS,
          "Daily, 7-day retention",
          "Daily, 7-day retention",
          "Daily, 30-day retention",
        ],
      },
      // Point-in-time recovery shipped 2026-12-02 on Pro, Business and
      // Enterprise, and on Free (12 hours) and Starter (24 hours) on
      // 2026-12-11 (docs postgres/database/point-in-time-recovery). The
      // window ends 10 minutes ago, and a restore always creates a new
      // database. It does not need daily backups, which Free does not have.
      {
        label: "Point-in-time recovery",
        values: ["12 hours", "24 hours", "7 days", "30 days"],
        note: PITR_NOTE,
      },
    ],
  },
  {
    label: "Platform",
    icon: Shield,
    color: "text-prism-cyan-500",
    rows: [
      // Live page: Community / Community / Standard / Premium. Gregory's May
      // notes said Community / Community / 24h / 2h; the live page wins, as
      // with every other figure in this table.
      {
        label: "Support",
        values: ["Community", "Community", "Standard", "Premium"],
      },
      {
        label: "Compliance",
        values: ["GDPR", "GDPR", "GDPR", "GDPR, HIPAA, SOC 2, ISO 27001"],
        // Business-column HIPAA deep-links to /postgres/hipaa; the Cell
        // renderer swaps the plain string for a mix of text and a next/link
        // for the HIPAA token (the only cell on this page that opts in).
        cellLinks: {
          3: [{ token: "HIPAA", href: "/postgres/hipaa" }],
        },
      },
      { label: "Prisma ORM", values: ["Free", "Free", "Free", "Free"] },
    ],
  },
];

const PLAN_NAMES = ["Free", "Starter", "Pro", "Business"];

const SIGN_UP = "https://console.prisma.io/sign-up";
// Same labels as the plan cards (pricing-plans.tsx), so the CTA reads the
// same wherever someone decides. `short` is for the phone's 2×2 grid, where
// "Start on Business" doesn't fit half a 343px column.
const PLAN_CTAS = [
  { plan: "free", label: "Start for free", short: "Start free" },
  { plan: "starter", label: "Start on Starter", short: "Starter" },
  { plan: "pro", label: "Start on Pro", short: "Pro" },
  { plan: "business", label: "Start on Business", short: "Business" },
];
// Starter carries "Most popular" on the cards, so it reads as the lit column here too.
const HIGHLIGHT = 1;
const STARTER_TINT = "bg-[color-mix(in_srgb,var(--color-foreground)_3%,var(--color-background))]";

function Cell({ value, links }: { value: string; links?: CellLink[] }) {
  if (value === YES) {
    // cyan-700, not -500: the lighter tick was 2.3:1 on white, under the 3:1
    // a meaningful icon needs (WCAG 1.4.11).
    return (
      <CheckBold
        role="img"
        className="size-4 text-prism-cyan-700 dark:text-prism-cyan-400"
        aria-label="Included"
      />
    );
  }
  return (
    <span
      className={cn(
        "text-sm leading-relaxed",
        QUIET_VALUES.has(value) ? "text-muted-foreground" : "text-foreground",
      )}
    >
      {links && links.length > 0 ? renderCellWithLinks(value, links) : value}
    </span>
  );
}

// Splice next/link spans into a plain cell string for the first occurrence of
// each token, in token order. The pricing cells are static strings and only
// the Business Compliance cell opts in today, so a left-to-right pass is
// enough.
function renderCellWithLinks(value: string, links: CellLink[]) {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  links.forEach(({ token, href }, i) => {
    const index = value.indexOf(token, cursor);
    if (index === -1) return;
    if (index > cursor) nodes.push(value.slice(cursor, index));
    nodes.push(
      <Link key={`${href}-${i}`} href={href} className="underline-offset-4 hover:underline">
        {token}
      </Link>,
    );
    cursor = index + token.length;
  });
  if (cursor < value.length) nodes.push(value.slice(cursor));
  return <>{nodes}</>;
}

// A row's footnote on the mobile pivot, in small type under its label, in the
// muted ink (the same pairing as the group header links).
function RowNote({ note }: { note?: string }) {
  if (!note) return null;
  return <span className="mt-1 block text-xs leading-snug">{note}</span>;
}

// One row of the mobile feature-first pivot — uniform rows collapse to a
// single line, differing rows fan out into the 2x2 plan grid (see the layout
// note in PricingSpecTable). Shared by the group rows and the hoisted
// Monthly price row so the two can't drift apart.
function MobileRow({ row }: { row: Row }) {
  const uniform = row.values.every((v) => v === row.values[0]);
  return (
    <div className="border-t border-contrast/[0.06] py-3.5 first:border-t-0">
      {uniform ? (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-sm leading-relaxed text-muted-foreground">
            {row.label}
            <RowNote note={row.note} />
          </dt>
          <dd className="shrink-0 text-right">
            <Cell value={row.values[0]} links={row.cellLinks?.[0]} />
          </dd>
        </div>
      ) : (
        <>
          <dt className="text-sm leading-relaxed text-muted-foreground">
            {row.label}
            <RowNote note={row.note} />
          </dt>
          <dd className="mt-2.5 grid grid-cols-2 gap-2">
            {row.values.map((v, i) => (
              <div key={PLAN_NAMES[i]} className="rounded-lg bg-foreground/[0.03] px-3 py-2">
                <p className="text-[0.6875rem] font-medium text-muted-foreground">
                  {PLAN_NAMES[i]}
                </p>
                <div className="mt-1">
                  <Cell value={v} links={row.cellLinks?.[i as 0 | 1 | 2 | 3]} />
                </div>
              </div>
            ))}
          </dd>
        </>
      )}
    </div>
  );
}

// One row of the desktop table, same sharing rationale as MobileRow.
// A row's footnote spans the four plan columns on a line of its own, so a
// long note doesn't stack into a narrow column under the label.
function DesktopRow({ row }: { row: Row }) {
  return (
    <>
      <tr className="border-t border-contrast/[0.06]">
        <th
          scope="row"
          className="py-3.5 pr-5 text-sm font-normal leading-relaxed text-muted-foreground"
        >
          {row.label}
        </th>
        {row.values.map((v, i) => (
          <td key={i} className={cn("px-5 align-top", row.note ? "pt-3.5 pb-1" : "py-3.5")}>
            <Cell value={v} links={row.cellLinks?.[i as 0 | 1 | 2 | 3]} />
          </td>
        ))}
      </tr>
      {row.note && (
        <tr>
          <td aria-hidden />
          <td colSpan={4} className="px-5 pb-3.5 text-xs leading-snug text-muted-foreground">
            {row.note}
          </td>
        </tr>
      )}
    </>
  );
}

// overflow-x-clip on the section contains the glow's horizontal bleed:
// -inset-x-10 is wider than the mobile gutter and pushed the document 24px
// sideways. `clip` rather than `hidden` so it doesn't become a scroll container.
export function PricingSpecTable() {
  return (
    <section id="compare-plans" className="scroll-mt-24 overflow-x-clip bg-background px-4 sm:px-8">
      <div className="mx-auto max-w-site py-16 sm:py-24">
        <Reveal>
          <h2 className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]">
            Compare plans
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
            Everything below is included with your plan, across Prisma Postgres and Prisma Compute.
          </p>
        </Reveal>

        <Reveal delay={0.15} className="relative mt-10">
          {/* Off the card (client, 2026-11-24: "remove the chrome here,
              take it off the card"): no halo, no border box, no lit column.
              The table sits on the page on its own hairlines, its labels on
              the heading's left edge, like the plans table above it. */}
          {/* Mobile and tablet: every plan visible at once, nothing to open.
              The table is 832px wide against a ~356px viewport, so Pro and
              Business sat outside a horizontal scroller with nothing to signal
              they were there, and values clipped mid-word. Four columns of spec
              text cannot fit that width, so the data is pivoted feature-first
              instead of plan-first: each feature states its four values
              together, which keeps the comparison the table exists to make.
              The uniform-row collapse is what makes that affordable. Roughly
              half the rows are identical across all four plans (every
              "Unlimited", every all-plans check, every flat per-unit price), so
              those render as one line instead of a four-cell grid. Without it the pivot would be roughly twice as
              long for no added information — and it has the side effect of
              making the rows where plans actually DIFFER the visually
              prominent ones.
              The crossover is lg, not md: the table needs its 832px min-width
              plus the section's 64px of gutter, so at md (768px) it still hid
              130px inside the scroller. It fits cleanly from ~900px, and lg is
              the first standard breakpoint past that. */}
          {/* overflow-clip, not -hidden: clip doesn't create a scroll
              container, so the sticky group headings below stick to the
              viewport rather than to this box. */}
          <div className="relative overflow-clip lg:hidden">
            {/* Monthly price sits above the product groups, ungrouped — it's
                the plan's price, not a Postgres or Compute feature. */}
            <div className="border-b border-contrast/[0.06]">
              <dl>
                <MobileRow row={PLAN_ROW} />
              </dl>
            </div>
            {GROUPS.map((group) => (
              <div key={group.label} className="border-b border-contrast/[0.06] last:border-b-0">
                {/* No white band above it (it had one, to hide rows sliding
                    behind the nav once stuck): at rest the band covered the
                    Pro and Business prices in the row above.
                    Sticky just under the floating nav (its pill ends at 68px on
                    phones), so seven screens in you still
                    know which group a row belongs to. A heading, so screen
                    readers can jump between groups. Opaque paper rather than
                    the old 3% wash, which showed rows through it once stuck. */}
                <h3 className="sticky top-[4.5rem] z-10 flex items-center gap-2.5 border-b border-contrast/[0.06] bg-background py-3 text-sm font-semibold text-foreground">
                  <group.icon aria-hidden className={cn("size-4 shrink-0", group.color)} />
                  {group.label}
                  {group.note && (
                    <a
                      href={group.note.href}
                      className="ml-auto inline-flex min-h-6 shrink-0 items-center text-xs font-normal text-muted-foreground underline underline-offset-2"
                    >
                      {group.note.text}
                    </a>
                  )}
                </h3>
                <dl>
                  {group.rows.map((row) => (
                    <MobileRow key={row.label} row={row} />
                  ))}
                </dl>
              </div>
            ))}
            {/* The table ends on a next step, not on the last row. */}
            <div className="border-t border-contrast/[0.06] py-5">
              <p className="text-sm font-semibold text-foreground">Get started</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {PLAN_CTAS.map((cta, i) => (
                  <PrismButtonPlain
                    key={cta.plan}
                    href={SIGN_UP}
                    fullWidth
                    variant={i === HIGHLIGHT ? "solid" : "outline"}
                    ctaLocation="pricing_compare_plans"
                  >
                    {cta.short}
                  </PrismButtonPlain>
                ))}
              </div>
            </div>
          </div>

          {/* No overflow-x-auto here any more: a scroll container would make
              the sticky header stick to this box instead of the viewport.
              The table only renders from lg, where it fits (see above), and
              overflow-clip keeps the rounded corners without scrolling. */}
          <div className="relative hidden overflow-clip lg:block">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">
                Feature and limit comparison across the Free, Starter, Pro and Business plans
              </caption>
              <colgroup>
                <col />
                <col />
                {/* Starter's column is tinted top to bottom (client,
                    2026-11-24), the one highlight the table keeps. A 3% ink
                    mix, opaque: brand paper is too close to white to see. */}
                <col className={STARTER_TINT} />
                <col />
                <col />
              </colgroup>
              <thead>
                {/* Sticky under the floating nav (its pill ends at 100px), so
                    the plan names and prices stay in view for the whole
                    2,000px of rows. Each cell is opaque so rows scroll under
                    it cleanly; the inset shadow is the header's bottom rule.
                    The ::before band whites out the strip above the stuck
                    header, where rows otherwise show around the floating nav
                    pill; overflow-clip on the wrapper hides it until the
                    header is actually stuck. */}
                <tr>
                  <th
                    scope="col"
                    className="sticky top-[6.25rem] z-10 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-[6.25rem] before:bg-background bg-background pb-4 pr-5 pt-5 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--primary)_8%,transparent)]"
                  >
                    <span className="sr-only">Feature</span>
                  </th>
                  {PLAN_NAMES.map((name, i) => (
                    <th
                      key={name}
                      scope="col"
                      className={cn(
                        "sticky top-[6.25rem] z-10 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-[6.25rem] before:bg-background px-5 pb-4 pt-5 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--primary)_8%,transparent)]",
                        // Opaque, so rows scroll under it cleanly when stuck.
                        i === HIGHLIGHT ? STARTER_TINT : "bg-background",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{name}</span>
                        {i === HIGHLIGHT && <Marker>Most popular</Marker>}
                      </span>
                      {/* The price lives in the header now, so it stays in
                          view; it replaces the old "Monthly price" row. */}
                      <span className="mt-1 block font-heading text-xl font-medium tabular-nums text-foreground">
                        {PLAN_ROW.values[i]}
                        <span className="ml-1 text-sm font-normal text-muted-foreground">
                          / month
                        </span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              {GROUPS.map((group) => (
                <tbody key={group.label}>
                  <tr>
                    {/* Sentence case with the group's glyph in a brand colour.
                        Not uppercase or letter-spaced: role-kicker.tsx sets that
                        rule for the site's labels, and this table was the one
                        place still breaking it. */}
                    <th
                      scope="rowgroup"
                      colSpan={5}
                      className="border-t border-contrast/[0.06] py-3 pr-5"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                        <group.icon aria-hidden className={cn("size-4 shrink-0", group.color)} />
                        {group.label}
                        {group.note && (
                          <a
                            href={group.note.href}
                            className="ml-auto shrink-0 text-xs font-normal text-muted-foreground underline underline-offset-2"
                          >
                            {group.note.text}
                          </a>
                        )}
                      </span>
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <DesktopRow key={row.label} row={row} />
                  ))}
                </tbody>
              ))}
              {/* The table ends on a next step: one button per plan, under its
                  column, the same labels as the plan cards. */}
              <tfoot>
                <tr className="border-t border-contrast/[0.06]">
                  <td className="py-6 pr-5 text-sm text-muted-foreground">Get started</td>
                  {PLAN_CTAS.map((cta, i) => (
                    <td key={cta.plan} className="px-5 py-6">
                      <div className="w-full max-w-[10.5rem]">
                        <PrismButtonPlain
                          href={SIGN_UP}
                          size="sm"
                          fullWidth
                          variant={i === HIGHLIGHT ? "solid" : "outline"}
                          ctaLocation="pricing_compare_plans"
                        >
                          {cta.label}
                        </PrismButtonPlain>
                      </div>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
