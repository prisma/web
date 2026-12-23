import type { ProductPageContent } from "../types";

// /postgres copy, from the approved V4 of the Notion card "Product Page Batch
// One (3-5) - Copy", with the deviations the 2026-08-06 client review asked for
// marked inline. Everything unmarked is still V4 verbatim.
//
// Three notes on this page specifically:
//  - Five features, which is the awkward count: they render three across with
//    the last pair centred beneath (see product-features.tsx).
//  - "no cold starts" stays where V4 put it — the tail of the compliance
//    feature. A standing guardrail says not to promote it to a headline claim,
//    so it is deliberately absent from the illustrations.
//  - The review asked the first screen to answer "why Prisma Postgres and not
//    any other Postgres?". The hero tour is that answer: a database per
//    preview, Studio and Query Insights are the three things a bare managed
//    Postgres doesn't give you, so they lead rather than sitting in feature
//    cards further down.
//
// Deviation (2026-10-08): the preview and pricing lines say what the docs
// state. With deploy on push, each pushed branch's preview gets a new database
// and production data is not copied (docs compute/deploy-on-push.mdx); pricing
// is per operation with a hard spend limit on paid plans (/pricing). The FAQ
// says "in one project" with the Starter base, as /compute's FAQ does.
const CONSOLE = "https://console.prisma.io/sign-up";
const PRICING = "/pricing";

export const postgresContent: ProductPageContent = {
  name: "Prisma Postgres",
  accent: "postgres",
  hero: {
    headline: "Production-ready Postgres, already wired to your stack",
    headlineEmphasis: "already",
    // History: added 2026-09-30 as part of the entity freeze, when the same
    // positioning sentence ran, verbatim, on the homepage, /compute and the
    // docs Compute index.
    //
    // Deliberate divergence (2026-10-08, VP-approved): the /postgres SEO pass
    // leads with Postgres rather than Compute, since that is the product this
    // page sells. The homepage (SITE_HOME_DESCRIPTION), /compute hero and the
    // docs Compute index are intentionally left on the original sentence. Keep
    // this subtitle on /postgres only; do not sync it back.
    // Check the CTA still clears the fold at 1440x800 when the copy changes.
    subheadline:
      "Managed Postgres for TypeScript and AI apps, with Prisma Compute to host your app (Node.js, Bun or Next.js) next to it in one project. Any Postgres client works; Prisma ORM is optional. Start on the free plan, no credit card.",
    // Rewritten 2026-10-29 on the three product values (free to start,
    // autoscaling, built for agents). Previews stay in the hero tour; spend
    // limits stay in the microline, the outcomes and the pricing card.
    benefits: [
      "Free to start: 200,000 operations a month and 2 GB of storage",
      "Autoscaling: no instance to size or upgrade",
      "Built for agents: create databases and run SQL through the Prisma MCP server",
      "The recommended database for Prisma ORM: no cold starts, pooling included, and npm create prisma@latest sets it up",
    ],
    primaryCta: { label: "Get started free", href: CONSOLE },
    secondaryCta: { label: "See pricing", href: PRICING },
    microline: "Free tier with a hard cap. No credit card.",
    microlineHref: "/postgres/free-postgresql-hosting",
    microlineLink: "Free tier with a hard cap",
    tour: [
      {
        label: "Database",
        caption:
          "A production Postgres in seconds, and, with deploy on push, new databases for each feature branch's preview (the ones your Composer module declares); production data is not copied.",
        illustration: "databasePanel",
      },
      {
        label: "Studio",
        caption:
          "Browse and edit real rows in the browser. No psql, no local client to set up first.",
        illustration: "studioTable",
      },
      {
        label: "Query Insights",
        caption: "See which queries are slow and why, without standing up your own tracing stack.",
        illustration: "queryInsights",
      },
    ],
  },
  problem: {
    // Rewritten 2026-12-22 for the /postgres SEO pass: names both
    // "cloud PostgreSQL" and "PostgreSQL hosting" in one H2 for the cloud
    // Postgres and managed-hosting queries, without adding a new section.
    // Keep this positioning (managed hosting, not free hosting) so it does
    // not cannibalize /postgres/free-postgresql-hosting.
    headline: "Cloud PostgreSQL hosting that ships with the rest of your stack",
    // V4 ran two paragraphs here. The review found the first scroll was a wall
    // of prose that mostly restated the hero, so the second paragraph's point
    // now lives in the hero tour's captions and the platform section.
    body: [
      "When your database and your hosting come from separate vendors, the things that should be automatic (end-to-end test setups, single-config deploys) turn into work you have to do. On Prisma Compute with deploy on push, every pushed branch other than the default one gets a new, empty database for each database its Composer module declares; on Vercel, each preview branch gets one once Create Preview Database is turned on for the project.",
    ],
    outcomes: [
      { icon: "gitBranch", label: "A preview database per feature branch" },
      { icon: "shield", label: "Predictable pricing with spend limits" },
      { icon: "bot", label: "Databases your coding agent can create" },
      { icon: "database", label: "Standard Postgres, no lock-in" },
    ],
  },
  features: {
    headline: "Previews, deploys and config that come with the app",
    bridge:
      "Prisma Postgres runs on the same platform as Compute, so the features below come from one platform doing what two vendors can't.",
    items: [
      // Descriptions are cut to roughly one sentence each. The review asked
      // for the visuals to carry more of the explaining, and the card
      // illustrations already show the specifics the trimmed clauses spelled
      // out (branch names, the config file, the spend cap, the compliance
      // list, the pg_dump path).
      {
        name: "Branching: a database per Git branch",
        description:
          "With deploy on push, every branch except the default gets a preview with a new database for each one the Composer module declares, migrated if declared with postgres() and deleted with the branch unless pinned. Production data is not copied.",
        illustration: "isolatedBranches",
      },
      {
        name: "One config for both halves",
        // Deviation (2026-09-30): the app is declared in the Composer module,
        // not in prisma.config.ts (docs compute/limitations.mdx, "CLI").
        description:
          "The same Composer module.ts declares your app and your database. No two-vendor wiring, no dashboards to keep in sync.",
        illustration: "configBoth",
      },
      {
        name: "Predictable pricing",
        description:
          "Operation-based pricing with spend limits you set yourself. A quiet month costs almost nothing, and database queries stop when usage charges reach your limit.",
        illustration: "spendLimits",
      },
      {
        name: "Production-ready from day one",
        // 2026-10-08: compliance claims rewritten to match pricing and the
        // page's own FAQ, which pin each certification to the plan it starts
        // from. Daily backups are paid-plan only (Free has none);
        // point-in-time recovery is on every plan (2026-12-23).
        // 2026-10-14: HIPAA (with signed BAA) moved to Business only; the
        // deep link points at /postgres/hipaa, which the card renders through
        // `renderInlineMarkup` (see product-features.tsx).
        description:
          "Point-in-time recovery on every plan, daily backups on paid plans, encryption at rest and in transit, full tenant isolation. GDPR on every plan. [HIPAA](/postgres/hipaa), SOC 2 Type II and ISO 27001 on Business.",
        illustration: "compliance",
      },
      {
        name: "Standard Postgres, no lock-in",
        // Deviation (2026-09-30): opens with the exit-path line from the
        // content brief, shared with /compute.
        description:
          "Standard Postgres underneath: leave with pg_dump; an optional Composer module is a TypeScript file in your repo, not a runtime. Standard SQL and wire protocol, with extensions like pgvector.",
        illustration: "noLockIn",
      },
    ],
  },
  platform: {
    body: "Prisma Postgres runs on the same platform as Compute. If you use Prisma ORM, your schema drives your migrations and your typed client; with Drizzle, Kysely or plain SQL, the database, pooling and backups work the same. The more of the stack you use, the less there is to wire together.",
  },
  // Added 2026-09-30 (not in V4): the shared "Compare Prisma" reading list and
  // a visible FAQ in the words people ask answer engines.
  //
  // Replaced 2026-10-08 with the VP-approved 9-item FAQ v2 (faq-v2.json): same
  // plain-string shape, with a tiny inline syntax the FAQ section parses:
  // `[text](/path)` for a link and backticks for inline code. The same strings
  // feed the FAQPage JSON-LD on this page (see app/postgres/page.tsx) with the
  // markup stripped back to plain text, so visible and structured copy cannot
  // drift. Every claim is checked against the docs or pricing page named in
  // the PR that added it; keep the answers in step with those pages.
  compare: {
    intro:
      "How Prisma Postgres and Prisma Compute compare with Neon, Supabase and other places to run a TypeScript app and its database, including where another pick is better.",
  },
  // 2026-12-07: grouped into four tabs (sections/faq.tsx) so 15 questions do
  // not read as one long column. Keep each group's items together: the
  // JSON-LD and the Markdown rendition read this array in order.
  //
  // Rule (Martin, 2026-12-07): within each group, questions are in
  // alphabetical order. Add a new question at its alphabetical place, not at
  // the end; lib/faq-answer.test.tsx fails if the order slips.
  faq: [
    {
      question: "Can I create a database without signing up?",
      group: "Getting started",
      answer:
        "Yes. Run [`npx create-db`](/docs/postgres/npx-create-db) and you get a Postgres database and its connection string in seconds, with no account and no credit card. Add `--json` when a coding agent needs machine-readable output. The database is deleted after 72 hours unless you claim it: open the claim link from the output and sign in, and it moves into your workspace under that plan's limits.",
    },
    {
      question: "Can I use PostgreSQL online without installing anything?",
      group: "Getting started",
      answer:
        "Yes. Prisma Postgres runs PostgreSQL in the cloud, so there is no database server to install or run on your machine: create a database in the Prisma Console or with `npx create-db`, then connect with its connection string from any Postgres client, or browse and edit rows in [Prisma Studio](/studio) in your browser. Add Prisma ORM when you want type-safe queries and migrations, and Prisma Compute when you want your app hosted in the same project as its database.",
    },
    {
      question: "Is Prisma Postgres a cloud Postgres database?",
      group: "Getting started",
      answer:
        "Yes. Prisma Postgres is a fully managed cloud PostgreSQL database: there are no servers to run, databases are provisioned instantly, connection pooling is built in, and the Free plan includes 2 GB of storage. It works with any Postgres client or ORM (Drizzle, Kysely, `node-postgres` or Prisma ORM); Prisma ORM is optional. Add Prisma Compute to deploy your app next to your database.",
    },
    {
      question: "Is Prisma Postgres managed PostgreSQL hosting (Postgres as a service)?",
      group: "Getting started",
      answer:
        "Yes. Prisma Postgres is fully managed PostgreSQL hosting: it runs, scales and secures the database, with daily [automatic backups](/docs/postgres/database/backups) on paid plans, so you never manage servers or connection pooling. It works with the ORM or driver you already use: Drizzle, Kysely, `node-postgres` or Prisma ORM. Prisma Compute lets you deploy your app right next to your database, so your data, your queries and your app all live on one platform. You can start on the free plan, or create a temporary database in seconds with [`npx create-db`](/docs/postgres/npx-create-db), no account needed.",
    },
    {
      question: "Where do I find my connection string?",
      group: "Getting started",
      answer:
        "In the Prisma Console: open your project, select Connect to your database, then Generate new connection string. You get [two connection strings](/docs/postgres/database/connecting-to-your-database). Use the pooled one as `DATABASE_URL` for your app and serverless functions, and the direct one for migrations, Prisma Studio and `pg_dump`. SSL is required, so keep `sslmode=require` in the URL. `npx create-db` also prints a connection string. Once connected, the [query-monitoring guide](/postgres/managed-postgres-query-monitoring) explains how to inspect slow SQL and existing indexes.",
    },
    {
      question: "Can I manage my databases from Claude Code, Cursor or Codex?",
      group: "Compatibility",
      answer:
        "Yes, through Prisma's [hosted MCP server](/docs/ai/tools/mcp-server) at https://mcp.prisma.io/mcp, which you connect with your Prisma sign-in. In Claude Code, run `claude mcp add --transport http prisma https://mcp.prisma.io/mcp`. Cursor adds it from its MCP settings or a one-click link, and Codex through the Prisma plugin. An agent can then create databases, inspect the schema, run SQL, apply schema changes and, on paid plans, restore a backup into a new database. For scripts, there is also a REST API that uses a workspace service token. To keep test writes away from customer data, see [hosting a TypeScript test app with a separate database](/postgres/typescript-test-environment).",
    },
    {
      question: "Do I need Prisma ORM to use Prisma Postgres?",
      group: "Compatibility",
      answer:
        "No. Prisma Postgres is standard PostgreSQL 17 behind a connection string, so Drizzle, Kysely, `node-postgres`, `psql` and any other Postgres client connect to it the same way they connect to any other Postgres host, and the built-in connection pooling works for ordinary queries from all of them (a workload that needs session state, such as `LISTEN`, uses the [direct connection](/docs/postgres/database/connection-pooling)). Teams pick it for no cold starts, idle time that costs nothing extra, and a free plan with 2 GB and no credit card; Prisma ORM is an option, not a requirement.",
    },
    {
      // 2026-12-23: the page never said whether queries are cached. Source:
      // docs postgres/faq "Caching".
      question: "Does Prisma Postgres cache queries?",
      group: "Compatibility",
      answer:
        "No. It includes [connection pooling](/docs/postgres/database/connection-pooling) but has no query cache of its own.",
    },
    {
      question: "Does Prisma Postgres support pgvector?",
      group: "Compatibility",
      answer:
        "Yes, on every plan, including Free. Enable it with `CREATE EXTENSION IF NOT EXISTS vector;` from any Postgres client or a migration, then store embeddings in vector columns and run similarity search with pgvector's distance operators. Prisma ORM works with vector columns through raw SQL or TypedSQL, and Prisma Studio can't open tables that contain them yet. See the full list of [supported extensions](/docs/postgres/database/postgres-extensions).",
    },
    {
      question: "My Next.js app is already on Vercel. Can I use Prisma Postgres?",
      group: "Compatibility",
      answer:
        "Yes. Add it from the [Vercel Marketplace](/docs/guides/postgres/vercel): it sets the direct connection string as `DATABASE_URL` and the pooled one as `DATABASE_URL_POOLED`, and the database bills through your Vercel account. It has no cold starts and no instance to size or upgrade, PgBouncer pooling is built in, and any Postgres client works, including Drizzle and Kysely; Prisma ORM is optional. Preview databases are off by default: turn on \"Create Preview Database\" on the project's connection and each Git branch Vercel deploys as a preview gets its own new, empty database; your build command runs the migrations, as the guide shows. Without them, connect a separate database to your Preview environment only, take Preview off the production database's connection, remove any Preview value you added yourself that points at production, and redeploy, so new previews don't use production data.",
    },
    {
      // 2026-12-07 (GSC: cost queries, 0 clicks). Plan prices, allowances and
      // overage from PLANS in components/sections/pricing-plans.tsx. No link:
      // the answer above already links /pricing from the FAQ.
      question: "How much does Prisma Postgres cost?",
      group: "Pricing",
      answer:
        "Paid plans for Prisma Postgres start at $10 a month for Starter, with Pro at $49 and Business at $129, and each plan includes a monthly allowance of operations and storage. You pay for the work your database does, counted in operations, which are usually one SQL statement each, rather than for compute hours or idle time. Usage beyond the allowance is billed at the plan's published rate, up to a spend limit you can set. To start, the Free plan includes 200,000 operations a month and 2 GB of storage, with no credit card.",
    },
    {
      question: "Is Prisma Postgres free to use?",
      group: "Pricing",
      answer:
        "Yes, Prisma Postgres provides [free PostgreSQL hosting](/postgres/free-postgresql-hosting), needs no credit card and includes 200,000 operations a month across up to 50 databases in a workspace. An operation is one SQL statement, read or write, BEGIN and COMMIT included, and usage resets at the start of each calendar month. On the [Free plan](/pricing), idle databases cost nothing and you never wake one by hand: the next query does it. Free has no daily backups, but [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) reaches back 12 hours. Daily backups and spend limits start on the Starter plan at $10 a month.",
    },
    {
      question: "What happens when I reach the Free plan limit?",
      group: "Pricing",
      answer:
        "Your workspace's databases stop accepting queries until the allowance resets at the start of the next month, or until you upgrade, which usually restores access within a minute. If you need time to export your data first, you can [lift the limit for 24 hours](/docs/postgres/faq#what-happens-if-i-exceed-the-included-queries-on-the-free-tier) from the Console, once per workspace. Paid plans bill operations beyond the included amount at your plan's rate, up to a spend limit if you set one in the Console.",
    },
    {
      question: "Are backups included?",
      group: "Data & compliance",
      answer:
        "Yes, every paid plan includes daily [automatic backups](/docs/postgres/database/backups). Starter and Pro keep them for 7 days and Business keeps them for 30; the Free plan has none. You restore a backup from the database's Backups tab in the Console, or ask an agent to restore one into a new database through the MCP server. Every plan, Free included, also has [point-in-time recovery](/docs/postgres/database/point-in-time-recovery), to 10 minutes ago, which restores into a new database: up to 12 hours back on Free, 24 hours on Starter, 7 days on Pro, and 30 days on Business and Enterprise; see [how point-in-time recovery compares across Postgres hosts](/postgres/point-in-time-recovery). To keep your own copy, run `pg_dump` against the direct connection string, on any plan with available usage.",
    },
    {
      question: "Is Prisma Postgres HIPAA compliant?",
      group: "Data & compliance",
      answer:
        "Yes, on the Business plan at $129 a month, with a signed Business Associate Agreement (BAA). HIPAA is not available on the Free, Starter or Pro plans. For comparison, Supabase only offers HIPAA from its Team plan at $599 a month, plus a paid HIPAA add-on. Business also includes SOC 2 Type II and ISO 27001, and GDPR applies on every plan, including Free. See [HIPAA on the Business plan](/postgres/hipaa) for the BAA and scope. Audit reports and control details are in the [Prisma Trust Center](https://trust.prisma.io).",
    },
    {
      question: "Which regions can I choose?",
      group: "Data & compliance",
      answer:
        "Six: San Francisco (us-west-1), North Virginia (us-east-1), Paris (eu-west-3), Frankfurt (eu-central-1), Tokyo (ap-northeast-1) and Singapore (ap-southeast-1). You pick the region for each database when you create it in the Console, through MCP or with `npx create-db --region`. Without the flag, `npx create-db` picks the region closest to you. For deployed apps, see [choosing app and database regions](/postgres/nodejs-database-regions).",
    },
  ],
  cta: {
    headline: "Start with the database. Add the rest when you need it.",
    body: "Prisma Postgres is the data half of a TypeScript platform. Use it on its own with any ORM and any host, or pair it with Compute and your app and database become one deploy and one config, with a preview and its own declared databases for each feature branch.",
    benefits: [
      "Free preview databases that come with your app's previews",
      "Predictable pricing with spend limits",
      "Standard Postgres underneath, no lock-in",
    ],
    primaryCta: { label: "Get started free", href: CONSOLE },
    secondaryCta: { label: "See pricing", href: PRICING },
  },
};
