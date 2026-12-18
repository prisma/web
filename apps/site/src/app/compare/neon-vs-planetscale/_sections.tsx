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
  NEON_VS_PLANETSCALE_TITLE,
  NEON_VS_PLANETSCALE_UPDATED,
  PLANETSCALE_FITS,
  PRICING,
  PRISMA_FITS,
  PRISMA_OPTION,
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
        label: "Build a full backend with Next.js and Neon",
        href: "https://neon.com/docs/get-started/full-backend-quickstart",
      },
      {
        label: "Migrate from PlanetScale MySQL to Neon",
        href: "https://neon.com/docs/import/migrate-from-planetscale",
      },
    ],
  },
  {
    product: "PlanetScale",
    links: [
      { label: "PlanetScale pricing", href: "https://planetscale.com/pricing" },
      { label: "PlanetScale SKU prices", href: "https://planetscale.com/pricing.md" },
      { label: "Postgres branching", href: "https://planetscale.com/docs/postgres/branching" },
      { label: "Postgres backups", href: "https://planetscale.com/docs/postgres/backups" },
      { label: "Introducing Neki", href: "https://planetscale.com/blog/introducing-neki" },
      {
        label: "Postgres imports",
        href: "https://planetscale.com/docs/postgres/imports/postgres-imports",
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
      { label: "Prisma Compute", href: "/docs/compute" },
      { label: "Compute limitations", href: "/docs/compute/limitations" },
      { label: "Compute branching", href: "/docs/compute/branching" },
      { label: "Import from Postgres", href: "/docs/postgres/import-from-existing-database" },
      {
        label: "Import from MySQL",
        href: "/docs/prisma-postgres/import-from-existing-database-mysql",
      },
      { label: "Migrate from Neon", href: "/docs/guides/switch-to-prisma-postgres/from-neon" },
    ],
  },
] as const;

const FITS = [
  { product: "Neon", items: NEON_FITS },
  { product: "PlanetScale", items: PLANETSCALE_FITS },
  { product: "Prisma Postgres", items: PRISMA_FITS },
] as const;

/** Build the shared content tree for the HTML page and its Markdown rendition. */
function buildNeonVsPlanetscalePage(minutes: number) {
  return [
    <div key="intro">
      <h1 className="max-w-4xl text-balance font-heading text-3xl leading-[1.15] font-medium tracking-[-0.03em] sm:text-4xl lg:text-5xl">
        {NEON_VS_PLANETSCALE_TITLE}
      </h1>
      <p className="mt-6 max-w-3xl text-pretty text-lg leading-relaxed text-foreground">
        Pick{" "}
        <a href="https://neon.com/docs/introduction/scale-to-zero" className={RIVAL_INLINE}>
          Neon
        </a>{" "}
        when you want serverless Postgres that scales to zero when idle, a $0 plan, and
        copy-on-write branches with your data for previews and tests. Pick{" "}
        <a href="https://planetscale.com/pricing" className={RIVAL_INLINE}>
          PlanetScale
        </a>{" "}
        when you want to choose the instance: single-node Postgres from $5 a month, High
        Availability across 3 availability zones, Metal with local NVMe, or sharding with Vitess for
        MySQL. A third option is{" "}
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
      {comparisonByline({ author: RIVAL_AUTHOR, updated: NEON_VS_PLANETSCALE_UPDATED, minutes })}
      {comparisonDisclosure({
        competitor: "Neon and PlanetScale",
        checked: CHECKED,
        prismaProduct: "Prisma Postgres",
      })}
      <p className="mt-4 max-w-3xl text-pretty text-base leading-relaxed text-foreground">
        <strong>Short answer:</strong> a database that sits idle a lot and needs data-filled
        previews fits Neon. A database you want to size, replicate across availability zones, or
        shard fits PlanetScale. A TypeScript app that should pay per operation and deploy next to
        its database fits Prisma Postgres. Neon, PlanetScale Postgres, and Prisma Postgres are all
        PostgreSQL, so <code>pg_dump</code> and <code>pg_restore</code> move data between them.
      </p>
    </div>,
    <div key="body" className={RIVAL_BODY}>
      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="choose">
          When should I choose Neon or PlanetScale?
        </AnchorHeading>
        <CompareTable
          labelledBy="choose"
          columns={COLUMNS}
          minWidth="48rem"
          rows={CHOOSE.map((row) => ({
            cells: [
              renderFaqAnswer(row.neon),
              renderFaqAnswer(row.planetscale),
              renderFaqAnswer(row.prisma),
            ],
          }))}
        />
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="feature-table">
          How do Neon and PlanetScale compare?
        </AnchorHeading>
        <p className="max-w-[68ch]">
          Neon builds serverless compute and data branches around Postgres. PlanetScale sells sized
          clusters, from a single node to High Availability, Metal, and sharded Vitess and Neki.
          Prisma Postgres bills per operation and works with any Postgres client, Prisma ORM
          included, and adds Prisma Compute. Columns are in alphabetical order.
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
              renderFaqAnswer(row.planetscale),
              renderFaqAnswer(row.prisma),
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
          Where does Prisma Postgres fit next to Neon and PlanetScale?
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
          How much do Neon, PlanetScale, and Prisma Postgres cost?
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
              renderFaqAnswer(row.planetscale),
              renderFaqAnswer(row.prisma),
            ],
          }))}
          note={
            <>
              Neon and PlanetScale prices are from{" "}
              <a href="https://neon.com/pricing" className={QUIET_LINK}>
                Neon pricing
              </a>{" "}
              and{" "}
              <a href="https://planetscale.com/pricing" className={QUIET_LINK}>
                PlanetScale pricing
              </a>{" "}
              (AWS us-east-1), checked {CHECKED}. Prisma Postgres prices are from the{" "}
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
          How do I switch from Neon to PlanetScale?
        </AnchorHeading>
        <ol className={RIVAL_STEPS}>
          <li>Create a PlanetScale Postgres database and copy its connection string.</li>
          <li>
            Copy the data with <code>pg_dump</code> and <code>pg_restore</code>, or with logical
            replication, as{" "}
            <a
              href="https://planetscale.com/docs/postgres/imports/postgres-imports"
              className={RIVAL_INLINE}
            >
              PlanetScale Postgres imports
            </a>{" "}
            describes. Neon branches and Neon backend services do not move with the data.
          </li>
          <li>
            Point the app at the PlanetScale connection string. Your SQL and Postgres client stay
            the same.
          </li>
        </ol>
      </section>

      <section className={RIVAL_SECTION}>
        <AnchorHeading level={2} id="migrate-back">
          How do I switch from PlanetScale to Neon, or to Prisma Postgres?
        </AnchorHeading>
        <ol className={RIVAL_STEPS}>
          <li>
            From PlanetScale Postgres: dump with <code>pg_dump</code> and load with{" "}
            <code>pg_restore</code> into Neon, or into Prisma Postgres with{" "}
            <Link href="/docs/postgres/import-from-existing-database" className={RIVAL_INLINE}>
              Import from Postgres
            </Link>
            .
          </li>
          <li>
            From PlanetScale Vitess (MySQL): convert with <code>pgloader</code>, as{" "}
            <a
              href="https://neon.com/docs/import/migrate-from-planetscale"
              className={RIVAL_INLINE}
            >
              Migrate from PlanetScale MySQL to Neon
            </a>{" "}
            and Prisma&apos;s{" "}
            <Link
              href="/docs/prisma-postgres/import-from-existing-database-mysql"
              className={RIVAL_INLINE}
            >
              Import from MySQL
            </Link>{" "}
            describe. Check the converted schema before you switch the app over.
          </li>
          <li>
            Point the app at the new connection string and keep the old database until you stop
            using it. Prisma ORM is optional on Prisma Postgres.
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

const NEON_VS_PLANETSCALE_READING = articleReadingStats(buildNeonVsPlanetscalePage(1));

export function getNeonVsPlanetscaleReadingStats() {
  return articleReadingStats(buildNeonVsPlanetscalePage(NEON_VS_PLANETSCALE_READING.minutes));
}

/** Build the shared content tree for the HTML page and its Markdown rendition. */
export function getNeonVsPlanetscalePageContent() {
  return buildNeonVsPlanetscalePage(NEON_VS_PLANETSCALE_READING.minutes);
}

/** Render the comparison in the guide article frame. */
export function NeonVsPlanetscalePage() {
  return (
    <CompareArticle slug="neon-vs-planetscale">{getNeonVsPlanetscalePageContent()}</CompareArticle>
  );
}
