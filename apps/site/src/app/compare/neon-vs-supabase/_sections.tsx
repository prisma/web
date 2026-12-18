import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { AnchorHeading } from "../anchor-heading";
import {
  CompareArticle,
  comparisonClosingCta,
  comparisonDisclosure,
  comparisonHeroCtas,
} from "../article";
import { comparisonByline } from "../byline";
import { CompareTable } from "../compare-table";
import { ComparisonPricingTable } from "../pricing-table";
import { comparisonProofCards } from "../proof-cards";
import { articleReadingStats } from "../reading-time";
import {
  RIVAL_AUTHOR,
  RIVAL_BODY,
  RIVAL_INLINE,
  RIVAL_LABEL,
  RIVAL_LIST,
  RIVAL_PROOF,
  RIVAL_SECTION,
  RIVAL_STEPS,
  rivalSources,
} from "../rival";
import { QUIET_LINK } from "../table-styles";
import {
  CHECKED,
  CHOOSE,
  COLUMNS,
  COMPARE_ROWS,
  FAQ,
  NEON_FITS,
  NEON_VS_SUPABASE_TITLE,
  NEON_VS_SUPABASE_UPDATED,
  PRICING,
  PRISMA_FITS,
  PRISMA_OPTION,
  SUPABASE_FITS,
  WRONG_CHOICE,
} from "./_content";

const SOURCES = [
  {
    product: "Neon",
    links: [
      { label: "Neon pricing", href: "https://neon.com/pricing" },
      { label: "Scale to zero", href: "https://neon.com/docs/introduction/scale-to-zero" },
      { label: "Neon branching", href: "https://neon.com/docs/introduction/branching" },
      { label: "Backups and instant restore", href: "https://neon.com/docs/manage/backups" },
      {
        label: "How a Neon backend fits together",
        href: "https://neon.com/docs/get-started/backend-overview",
      },
      {
        label: "Build a full backend with Next.js and Neon",
        href: "https://neon.com/docs/get-started/full-backend-quickstart",
      },
      {
        label: "Integrating Neon with Vercel",
        href: "https://neon.com/docs/guides/vercel-overview",
      },
      {
        label: "Migrate from Supabase to Neon",
        href: "https://neon.com/docs/import/migrate-from-supabase",
      },
    ],
  },
  {
    product: "Supabase",
    links: [
      { label: "Supabase pricing", href: "https://supabase.com/pricing" },
      { label: "Supabase features", href: "https://supabase.com/features" },
      { label: "Database overview", href: "https://supabase.com/docs/guides/database/overview" },
      { label: "Branching", href: "https://supabase.com/docs/guides/deployment/branching" },
      { label: "Backups", href: "https://supabase.com/docs/guides/platform/backups" },
      { label: "Cost control", href: "https://supabase.com/docs/guides/platform/cost-control" },
      { label: "Edge Functions", href: "https://supabase.com/docs/guides/functions" },
      { label: "Supabase Compute", href: "https://supabase.com/compute" },
      {
        label: "Migrate from Neon to Supabase",
        href: "https://supabase.com/kb/guides/migrate-from-neon",
      },
    ],
  },
  {
    product: "Prisma Postgres",
    links: [
      { label: "Prisma Postgres", href: "/docs/postgres" },
      { label: "Prisma Postgres pricing", href: "/pricing" },
      { label: "Backups", href: "/docs/postgres/database/backups" },
      { label: "Point-in-time recovery", href: "/docs/postgres/database/point-in-time-recovery" },
      { label: "create-db", href: "/docs/postgres/npx-create-db" },
      { label: "Object Store buckets", href: "/docs/storage" },
      { label: "Prisma Compute", href: "/docs/compute" },
      { label: "Compute limitations", href: "/docs/compute/limitations" },
      { label: "Compute branching", href: "/docs/compute/branching" },
      { label: "Migrate from Neon", href: "/docs/guides/switch-to-prisma-postgres/from-neon" },
      {
        label: "Migrate from Supabase",
        href: "/docs/guides/switch-to-prisma-postgres/from-supabase",
      },
    ],
  },
] as const;

const FITS = [
  { product: "Neon", items: NEON_FITS },
  { product: "Supabase", items: SUPABASE_FITS },
  { product: "Prisma Postgres", items: PRISMA_FITS },
] as const;

/** Build the shared content tree for the HTML page and its Markdown rendition. */
function buildNeonVsSupabasePage(minutes: number) {
  return [
    <div key="intro">
      <h1 className="max-w-4xl text-balance font-heading text-3xl leading-[1.15] font-medium tracking-[-0.03em] sm:text-4xl lg:text-5xl">
        {NEON_VS_SUPABASE_TITLE}
      </h1>
      <p className="mt-6 max-w-3xl text-pretty text-lg leading-relaxed text-foreground">
        Pick{" "}
        <a href="https://neon.com/docs/introduction/scale-to-zero" className={RIVAL_INLINE}>
          Neon
        </a>{" "}
        when you want serverless Postgres that scales to zero when idle, bills compute by the
        CU-hour with no monthly minimum, and branches copy-on-write with your data for previews and
        tests. Pick{" "}
        <a href="https://supabase.com/features" className={RIVAL_INLINE}>
          Supabase
        </a>{" "}
        when you want Postgres with Auth, Storage, Realtime, Edge Functions, and auto-generated APIs
        from one vendor, on a plan from $25 a month. A third option is{" "}
        <Link href="/docs/postgres" className={RIVAL_INLINE}>
          Prisma Postgres
        </Link>
        : managed PostgreSQL billed per operation, with a $0 Free plan that needs no credit card,
        any Postgres client or the optional{" "}
        <Link href="/docs/orm" className={RIVAL_INLINE}>
          Prisma ORM
        </Link>
        , and{" "}
        <Link href="/docs/compute" className={RIVAL_INLINE}>
          Prisma Compute
        </Link>{" "}
        to host the TypeScript app in the same project.
      </p>
      {comparisonHeroCtas("postgres")}
      {comparisonByline({ author: RIVAL_AUTHOR, updated: NEON_VS_SUPABASE_UPDATED, minutes })}
      {comparisonDisclosure({
        competitor: "Neon and Supabase",
        checked: CHECKED,
        prismaProduct: "Prisma Postgres",
      })}
      <p className="mt-4 max-w-3xl text-pretty text-base leading-relaxed text-foreground">
        <strong>Short answer:</strong> a database that sits idle a lot and needs data-filled
        previews fits Neon. A backend that needs users, files, and live updates out of the box fits
        Supabase. A TypeScript app that should pay per operation and deploy next to its database
        fits Prisma Postgres. All three are PostgreSQL, so <code>pg_dump</code> and{" "}
        <code>pg_restore</code> move data between them.
      </p>
    </div>,
    <div key="body" className={RIVAL_BODY}>
      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="choose">
          When should I choose Neon or Supabase?
        </AnchorHeading>
        <CompareTable
          labelledBy="choose"
          columns={COLUMNS}
          minWidth="48rem"
          rows={CHOOSE.map((row) => ({
            cells: [
              renderFaqAnswer(row.neon),
              renderFaqAnswer(row.prisma),
              renderFaqAnswer(row.supabase),
            ],
          }))}
        />
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="feature-table">
          How do Neon and Supabase compare?
        </AnchorHeading>
        <p className="max-w-[68ch]">
          Neon, Prisma Postgres, and Supabase are all managed PostgreSQL. Neon builds serverless
          compute and data branches around the database. Supabase builds a backend platform on it.
          Prisma Postgres works with any Postgres client, Prisma ORM included, and adds Prisma
          Compute. Columns are in alphabetical order.
        </p>
        <CompareTable
          labelledBy="feature-table"
          corner="Feature"
          columns={COLUMNS}
          minWidth="52rem"
          rows={COMPARE_ROWS.map((row) => ({
            label: row.feature,
            cells: [
              renderFaqAnswer(row.neon),
              renderFaqAnswer(row.prisma),
              renderFaqAnswer(row.supabase),
            ],
          }))}
        />
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="where-each">
          Where does each one fit?
        </AnchorHeading>
        <div className="flex flex-col gap-8">
          {FITS.map((group) => (
            <div key={group.product} className="flex flex-col gap-3">
              <h3 className={RIVAL_LABEL}>{group.product}</h3>
              <ul className={RIVAL_LIST}>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="apart">
          Where does Prisma Postgres fit next to Neon and Supabase?
        </AnchorHeading>
        <div className="grid gap-8 sm:grid-cols-2">
          {PRISMA_OPTION.map((item) => (
            <div key={item.title} className="border-t border-border pt-5">
              <AnchorHeading
                level={3}
                id={item.id}
                className="text-base leading-snug font-semibold"
              >
                {item.title}
              </AnchorHeading>
              <p className="mt-2">{renderFaqAnswer(item.body)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="pricing">
          How much do Neon, Supabase, and Prisma Postgres cost?
        </AnchorHeading>
        <ComparisonPricingTable
          labelledBy="pricing"
          corner="Cost"
          columns={COLUMNS.map((label) => ({
            label,
            id: `pricing-${label.toLowerCase().replace(/\s+/g, "-")}`,
          }))}
          rows={PRICING.map((row) => ({
            label: row.label,
            cells: [
              renderFaqAnswer(row.neon),
              renderFaqAnswer(row.prisma),
              renderFaqAnswer(row.supabase),
            ],
          }))}
          note={
            <>
              Neon and Supabase prices are from{" "}
              <a href="https://neon.com/pricing" className={QUIET_LINK}>
                Neon pricing
              </a>{" "}
              and{" "}
              <a href="https://supabase.com/pricing" className={QUIET_LINK}>
                Supabase pricing
              </a>
              , checked {CHECKED}. Prisma Postgres prices are from the{" "}
              <Link href="/pricing" className={QUIET_LINK}>
                pricing page
              </Link>
              .
            </>
          }
        />
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="wrong-choice">
          When is Prisma Postgres the wrong choice?
        </AnchorHeading>
        <ul className={RIVAL_LIST}>
          {WRONG_CHOICE.map((item) => (
            <li key={item}>{renderFaqAnswer(item)}</li>
          ))}
        </ul>
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="migrate">
          How do I switch from Neon to Supabase?
        </AnchorHeading>
        <ol className={RIVAL_STEPS}>
          <li>
            Create the Supabase project and copy its Session pooler connection string from Connect
            on the project dashboard.
          </li>
          <li>
            Export the Neon database with <code>pg_dump</code>, then import the file into Supabase
            with <code>psql</code>, as{" "}
            <a href="https://supabase.com/kb/guides/migrate-from-neon" className={RIVAL_INLINE}>
              Migrate from Neon to Supabase
            </a>{" "}
            describes. The dump copies schemas and data, not Neon branches, Functions, Auth users,
            or Object Storage.
          </li>
          <li>
            Point the app at the Supabase connection string. Your SQL and Postgres client stay the
            same.
          </li>
        </ol>
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="migrate-back">
          How do I switch from Supabase to Neon, or to Prisma Postgres?
        </AnchorHeading>
        <ol className={RIVAL_STEPS}>
          <li>
            To Neon: dump the Supabase database with <code>pg_dump</code> and load it with{" "}
            <code>pg_restore</code>, as{" "}
            <a href="https://neon.com/docs/import/migrate-from-supabase" className={RIVAL_INLINE}>
              Migrate from Supabase to Neon
            </a>{" "}
            describes. Supabase Auth, Storage, and Edge Functions do not move with the dump.
          </li>
          <li>
            To Prisma Postgres, from either one: follow{" "}
            <Link href="/docs/guides/switch-to-prisma-postgres/from-neon" className={RIVAL_INLINE}>
              migrate from Neon
            </Link>{" "}
            or{" "}
            <Link
              href="/docs/guides/switch-to-prisma-postgres/from-supabase"
              className={RIVAL_INLINE}
            >
              migrate from Supabase
            </Link>
            , which use <code>pg_dump</code> and <code>pg_restore</code> over the direct connection.
            Prisma ORM is optional.
          </li>
          <li>
            Point the app at the new connection string and keep the old database until you stop
            using it.
          </li>
        </ol>
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="proof">
          What do teams say about Prisma Postgres?
        </AnchorHeading>
        <p className="max-w-[68ch]">
          Two teams on what Prisma ORM and Prisma Postgres do for them.
        </p>
        {comparisonProofCards(RIVAL_PROOF)}
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="faq">
          Frequently asked questions
        </AnchorHeading>
        <Accordion type="single" collapsible className="border-t border-border">
          {FAQ.map((faq, index) => (
            <AccordionItem key={faq.question} value={`item-${index}`}>
              <AccordionTrigger className="text-left text-base font-medium text-primary hover:no-underline">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="max-w-[36rem] text-base leading-7 text-foreground">
                {renderFaqAnswer(faq.answer)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>,
    comparisonClosingCta("postgres"),
    rivalSources(CHECKED, SOURCES),
  ];
}

const NEON_VS_SUPABASE_READING = articleReadingStats(buildNeonVsSupabasePage(1));

export function getNeonVsSupabaseReadingStats() {
  return articleReadingStats(buildNeonVsSupabasePage(NEON_VS_SUPABASE_READING.minutes));
}

/** Build the shared content tree for the HTML page and its Markdown rendition. */
export function getNeonVsSupabasePageContent() {
  return buildNeonVsSupabasePage(NEON_VS_SUPABASE_READING.minutes);
}

/** Render the comparison in the guide article frame. */
export function NeonVsSupabasePage() {
  return <CompareArticle slug="neon-vs-supabase">{getNeonVsSupabasePageContent()}</CompareArticle>;
}
