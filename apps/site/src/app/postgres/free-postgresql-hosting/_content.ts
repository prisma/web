// Content for /postgres/free-postgresql-hosting.
//
// Rules for this page's copy (SEO brief, 18 Oct 2026; slug override 21 Oct):
//   - Price never appears in the title, meta description, H1 or closing CTA.
//   - The title tag is taken verbatim from the brief. The meta description
//     stays under 160 characters (search engines cut longer ones); on
//     10 Dec 2026 it gained the daily pace and app hosting on Prisma Compute. Its facts are the
//     page's own.
//   - All FAQ answers are rendered in the server HTML (the shared Faq
//     accordion already does that with Radix's `forceMount`).
//   - No em dashes or en dashes.
//   - Do not invent what happens at 2 GB of storage, or whether an upgrade
//     keeps the same connection string. Both questions stay off the page
//     until engineering answers them.
//
// Numbers are taken from apps/site/src/lib/pricing-data.ts and
// components/sections/pricing-spec-table.tsx. When the brief and those files
// disagree, the repo wins.

export const FREE_POSTGRES_PATH = "/postgres/free-postgresql-hosting";

export const FREE_POSTGRES_TITLE = "Free PostgreSQL Hosting | Prisma Postgres";

export const FREE_POSTGRES_DESCRIPTION =
  "Free PostgreSQL hosting: PostgreSQL 17, 2 GB, 200,000 operations a month (about 6,600 a day), 50 databases, and app hosting on Prisma Compute. No credit card.";

export const FREE_POSTGRES_H1 = "Free PostgreSQL hosting";

// The last sentence names the command the hero window runs (23 Dec 2026). The
// 72 hour deletion rule stays in the check lines under the buttons.
export const FREE_POSTGRES_SUBHEADLINE =
  "A free PostgreSQL database with 2 GB of storage, 200,000 operations a month (one SQL statement each), and 50 databases, with no cold starts. Prisma Postgres works with any Postgres client. Free includes app hosting too: deploy a Node.js, Bun or Next.js app next to the database on Prisma Compute, in one project, with no credit card. To start with one command and no account, run npx create-db, then claim the database to keep it.";

/** Same copy as the hero subtitle, with the three allowances in bold and the command as code. */
export const FREE_POSTGRES_MARKDOWN_SUBHEADLINE =
  "A **free PostgreSQL database** with **2 GB** of storage, **200,000 operations** a month (one SQL statement each), and **50 databases**, with no cold starts. Prisma Postgres works with any Postgres client. Free includes app hosting too: deploy a Node.js, Bun or Next.js app next to the database on Prisma Compute, in one project, with no credit card. To start with one command and no account, run `npx create-db`, then claim the database to keep it.";

/** Check lines under the buttons. Cyan, then yellow. */
export const FREE_POSTGRES_HERO_CHECKS = [
  "Without an account: instant databases are deleted after 72 hours unless claimed.",
  "With a free account: no time limit, for claimed databases and databases created in the Prisma Console.",
] as const;

export const FREE_POSTGRES_LAST_MODIFIED = "2026-12-23";

export const CONSOLE_SIGN_UP_URL = "https://console.prisma.io/sign-up";
export const CREATE_DB_WEB_URL = "https://create-db.prisma.io";
export const CREATE_DB_COMMAND = "npx create-db";

export const DOCS_STORAGE = "/docs/full-stack-tutorial#prisma-postgres";
export const DOCS_OPERATION = "/docs/postgres/faq#what-is-an-operation";
export const DOCS_CREATE_DB = "/docs/postgres/npx-create-db";
export const DOCS_FREE_LIMIT =
  "/docs/postgres/faq#what-happens-if-i-exceed-the-included-queries-on-the-free-tier";
export const DOCS_CONNECT = "/docs/postgres/database/connecting-to-your-database";
export const DOCS_EXTENSIONS = "/docs/postgres/database/postgres-extensions";
export const DOCS_REGIONS = "/docs/postgres/faq#what-regions-is-prisma-postgres-available-in";
export const DOCS_POOLING = "/docs/postgres/database/connection-pooling";
export const COMPARE_SERVERLESS = "/blog/serverless-postgres";

export type FreeFaqItem = {
  question: string;
  // Shared Faq accordion syntax: `[text](/path)` for links and backticks for
  // inline code (see lib/faq-answer.tsx).
  answer: string;
};

// Visible FAQ. Every answer here also feeds FAQPage JSON-LD (see page.tsx).
// The brief's JSON-LD is the stripped form of these strings.
export const FREE_POSTGRES_FAQ: FreeFaqItem[] = [
  {
    question: "How do I create a free PostgreSQL database?",
    answer: `There are two ways, and neither needs a credit card. [Sign up](${CONSOLE_SIGN_UP_URL}) for the Free plan and create a database in the Console: it has no time limit. Or run [\`npx create-db\`](/docs/postgres/npx-create-db), or create one in the browser, to get a database and its connection string in seconds with no account: it is deleted after 72 hours unless you claim it into a Free workspace. A Free workspace includes 200,000 operations a month, 2 GB of storage and up to 50 databases.`,
  },
  {
    question: "Is Prisma Postgres really free?",
    answer:
      "Yes. The Free plan costs $0 a month, needs no credit card and has no time limit. It includes 200,000 operations a month, 2 GB of storage and up to 50 databases per workspace. Usage resets at the start of each calendar month. You only pay if you choose to upgrade.",
  },
  {
    question: "What does the free Postgres plan include?",
    answer:
      "Each Free workspace gets managed [PostgreSQL 17](/docs/postgres) with 200,000 operations a month, 2 GB of storage, up to 50 databases, 500 pooled and 45 direct connections per database (each database has 50 Postgres connections, 5 are reserved for Prisma's internal admin access, and the pooler's own connections count against the 45), unlimited data transfer, [pgvector](/docs/postgres/database/postgres-extensions) and the other supported extensions, and a choice of [six regions](/docs/postgres/faq#what-regions-is-prisma-postgres-available-in). Free has no daily backups, but [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) reaches back 12 hours. Daily backups and spend limits start on the Starter plan at $10 a month.",
  },
  {
    question: "What counts as an operation?",
    answer:
      "One SQL statement is one operation, whether it is a simple read, a write or a query that joins several tables. BEGIN and COMMIT count too. 200,000 operations a month is about 6,600 statements a day. Idle time is never billed, so a database nobody is using costs nothing.",
  },
  {
    question: "What happens when I reach the free limit?",
    answer:
      "When a Free workspace uses its 200,000 monthly operations, its databases stop accepting queries until the allowance resets on the 1st of the next month, or until you upgrade. If you need time to export your data first, you can [restore access for 24 hours](/docs/postgres/faq#what-happens-if-i-exceed-the-included-queries-on-the-free-tier) from the Console, once per workspace. Paid plans bill operations past the allowance. Queries stop when the spend limit is reached.",
  },
  {
    question: "Does a free Postgres database pause when it is idle?",
    answer:
      "There is nothing to pause or resume yourself: idle time costs nothing on the Free plan, and there are no cold starts, so the first query after an idle period does not wait for the database to wake up.",
  },
  {
    question: "Can I get a free Postgres database without signing up?",
    answer:
      "Yes. Run [`npx create-db`](/docs/postgres/npx-create-db) and you get a Postgres database and its connection string in seconds, with no account and no credit card. Add `--json` when a coding agent needs machine-readable output. The database is deleted after 72 hours unless you claim it: open the claim link from the output and sign in, and it moves into your workspace under that plan's limits.",
  },
  {
    question: "Can I use the Free plan in production?",
    answer:
      "For a small app, yes, with two things to know. The Free plan has no daily backups (its [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) reaches back 12 hours), and your databases stop accepting queries if you use all 200,000 monthly operations. For an app with paying users, Starter at $10 a month adds daily backups kept for 7 days and 1 million operations. Extra operations are billed, and queries stop at the spend limit.",
  },
  {
    question: "Do I need a credit card for a free Postgres database?",
    answer:
      "No. You can sign up for the Free plan and create databases without a credit card. You only add payment details if you upgrade to Starter, Pro or Business.",
  },
  {
    question: "Can I host my app for free as well?",
    answer:
      "Yes. The same Free plan includes [Prisma Compute](/compute), which hosts Node.js, Bun and Next.js apps next to your database. Each month you get 1 million requests, 360 GB-hours of memory, 4 active vCPU-hours and 10 GB of outbound bandwidth. An idle app scales to zero and costs nothing.",
  },
  {
    question: "How does it compare with other free Postgres tiers?",
    answer:
      "Free tiers differ in storage, how many databases you get, whether you need a credit card and what happens when you go idle or reach a limit. Largest free storage for one database first, as checked on 2026-12-09 on each provider's own page: Prisma Postgres has 2 GB per workspace, shared by up to 50 databases, with no credit card and no time limit, and `npx create-db` needs no account at all. [Neon](https://neon.com/pricing) has 1 GB per project and 20 GB across projects, and says its Free plan is permanent and needs no credit card; its computes scale to zero after 5 minutes idle. [Render](https://render.com/docs/free) has 1 GB, and the database expires 30 days after it is created. [Supabase](https://supabase.com/pricing) has a 500 MB database size per project and 2 active projects, and a Free project pauses after a week without activity. The Prisma Free plan also includes app hosting on [Prisma Compute](/compute). For a side by side look at more providers, see our [comparison of free Postgres hosting](/blog/serverless-postgres).",
  },
  {
    question:
      "Where can I host a Postgres database for free, then upgrade when I have paying customers?",
    answer:
      "On Prisma Postgres, start on the Free plan with no credit card and no time limit, and change plans at any time. Free has no daily backups, and its [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) reaches back 12 hours, so move to [Starter](/pricing) at $10 a month before customers depend on the data: it adds daily backups kept for 7 days, 24 hours of point-in-time recovery and 1 million operations.",
  },
  {
    question: "Is PostgreSQL itself free?",
    answer:
      "Yes. PostgreSQL is open source under the PostgreSQL License, so it is free to use, including commercially. What you pay a provider for is hosting it: running the server, backups, connection pooling and upgrades. Prisma Postgres hosts it for free within the Free plan limits.",
  },
];

export const FREE_PLAN_FACTS = [
  {
    label: "Operations",
    value: "200,000 a month (one SQL statement is one operation)",
  },
  {
    label: "Storage",
    value: "2 GB",
  },
  {
    label: "Databases",
    value: "Up to 50 per workspace",
  },
  {
    label: "Connections",
    value:
      "500 pooled and 45 direct per database (50 Postgres connections, 5 reserved for Prisma admin access)",
  },
  {
    label: "Data transfer",
    value: "Unlimited",
  },
  {
    label: "Engine",
    value: "PostgreSQL 17, with SSL and built-in connection pooling",
  },
  {
    label: "Extensions",
    value: "pgvector and 46 other supported extensions",
  },
  {
    label: "Regions",
    value: "Six, in the US, Europe and Asia",
  },
  {
    label: "Tools",
    value: "Query Insights and Prisma Studio",
  },
  {
    label: "Payment",
    value: "No credit card, no time limit",
  },
  {
    label: "Usage reset",
    value: "The 1st of every month",
  },
  {
    label: "Backups",
    value:
      "No daily backups on Free; point-in-time recovery reaches back 12 hours. Daily backups start on Starter.",
  },
] as const;

export const BUILD_CARDS = [
  {
    title: "Side projects and prototypes",
    body: "A real Postgres for the weekend idea, not SQLite. Standard SQL and a connection string you can paste into any client.",
  },
  {
    title: "AI apps with embeddings",
    body: "pgvector is on the Free plan. Store embeddings and run similarity search without a separate vector database.",
  },
  {
    title: "Throwaway databases for coding agents",
    body: "Claude Code, Cursor and Codex can create them through MCP or `npx create-db --json`.",
  },
  {
    title: "Tests, demos and learning",
    body: "Give each experiment its own database. A Free workspace can hold up to 50.",
  },
] as const;

export const UPGRADE_POINTS = [
  {
    plan: "Starter, $10 a month",
    body: "1 million operations, 10 GB of storage, daily backups kept 7 days, and a spend limit. Extra operations are billed until queries stop at that limit.",
  },
  {
    plan: "Pro, $49 a month",
    body: "10 million operations, 50 GB of storage, and 5,000 pooled connections per database.",
  },
  {
    plan: "Business, $129 a month",
    body: "50 million operations, 100 GB of storage, 30-day backups, HIPAA with a BAA, SOC 2 Type II and ISO 27001.",
  },
] as const;

// The filled hero button is the action the window types. Get started stays
// the account path, as the outline button. The closer uses the same instant
// action: its checks already say npx create-db, no account, claim in 72 hours.
export const FREE_POSTGRES_HERO_PRIMARY_CTA = {
  label: "Create an instant database",
  href: CREATE_DB_WEB_URL,
} as const;

export const FREE_POSTGRES_HERO_SECONDARY_CTA = {
  label: "Get started",
  href: CONSOLE_SIGN_UP_URL,
} as const;

export const FREE_POSTGRES_PRIMARY_CTA = {
  label: "Create an instant database",
  href: CREATE_DB_WEB_URL,
} as const;

export const FREE_POSTGRES_PRICING_CTA = {
  label: "See pricing",
  href: "/pricing",
} as const;

// Hero window. First tab is a plain terminal. Then Claude, Codex, Cursor, and
// Copilot, each on the same light surface. Credentials are fake, not a live
// password or claim URL.
export const FREE_POSTGRES_TERMINAL_TABS = [
  "Terminal",
  "Claude",
  "Codex",
  "Cursor",
  "Copilot",
] as const;
export const FREE_POSTGRES_TERMINAL_STATUS = "Setting up a database";
export const FREE_POSTGRES_STEP_CREATING = "Creating";
export const FREE_POSTGRES_STEP_CONNECTION = "Connection string";
export const FREE_POSTGRES_STEP_CLAIM = "Claim";
export const FREE_POSTGRES_CONNECTION_EXAMPLE = "Example. Not a live database.";
export const FREE_POSTGRES_TERMINAL_CLAIM =
  "The database is deleted after 72 hours unless you claim it.";
export const FREE_POSTGRES_CLI_CONNECTION =
  "postgres://demo:sample@db.prisma.io:5432/postgres?sslmode=require";
export const FREE_POSTGRES_CLI_CLAIM_URL =
  "https://create-db.prisma.io/claim?projectID=proj_sample";

// Claude Code transcript. Region is one of the six documented regions, shown
// as this example run's result. The claim sentence matches the FAQ.
export const FREE_POSTGRES_CLAUDE = {
  product: "Claude Code",
  model: "Opus",
  directory: "~/app",
  tool: "Ran a shell command",
  created: "The database was created.",
  connectionLabel: "Connection string",
  region: "eu-central-1 (Frankfurt)",
  claim: FREE_POSTGRES_TERMINAL_CLAIM,
} as const;

// Codex CLI session. The model line names the product surface, not a version.
export const FREE_POSTGRES_CODEX = {
  product: "OpenAI Codex",
  model: "CLI",
  directory: "~/app",
  tool: "Ran a shell command",
  created: "The database was created.",
  connectionLabel: "Connection string",
  region: "eu-central-1 (Frankfurt)",
  claim: FREE_POSTGRES_TERMINAL_CLAIM,
} as const;

// Cursor agent panel. The user message is the command. The tool line is Terminal.
export const FREE_POSTGRES_CURSOR = {
  product: "Cursor",
  mode: "Agent",
  directory: "~/app",
  tool: "Terminal",
  created: "The database was created.",
  connectionLabel: "Connection string",
  region: "eu-central-1 (Frankfurt)",
  claim: FREE_POSTGRES_TERMINAL_CLAIM,
} as const;

// GitHub Copilot chat. The user message sits on the right. The reply runs the command.
export const FREE_POSTGRES_COPILOT = {
  product: "GitHub Copilot",
  mode: "Chat",
  directory: "~/app",
  tool: "Ran a terminal command",
  created: "The database was created.",
  connectionLabel: "Connection string",
  region: "eu-central-1 (Frankfurt)",
  claim: FREE_POSTGRES_TERMINAL_CLAIM,
} as const;

export const FREE_POSTGRES_PROBLEM_HEADLINE = "How the free limit works";

// Two columns, then a footer. Each fact is written once: what a query counts
// as, the month and the day, idle databases, the stop, the
// one-time restore, and what paid plans do instead. "about 6,600" is the
// page's round number for the daily pace. Nothing here says what happens at
// 2 GB of storage.
export const FREE_POSTGRES_LIMIT = {
  countsTitle: "What counts",
  countsLead: "One SQL statement is one operation: a read, a write, a join, even BEGIN and COMMIT.",
  monthFigure: "200,000",
  monthLabel: "operations a month",
  dayFigure: "about 6,600",
  dayLabel: "statements a day",
  idleNotBilled: "Idle time is not billed.",
  idleTitle: "Idle databases add no charges and never cold start",
  idleBody: "The first query after idle does not wait for a wake-up.",
  capTitle: "Queries stop at the monthly limit",
  capBody: "Until the 1st of the next month, or until you upgrade.",
  restoreTitle: "A 24 hour restore, once",
  restoreBody: "Once per workspace, in the Console. It lets you export first.",
  paid: `On paid plans, extra operations are billed. Queries stop when the spend limit is reached. Read the [docs FAQ on the free limit](${DOCS_FREE_LIMIT}).`,
} as const;

// Three setups under the limit panel. Counts are approximate. The blog is the
// lightest. The feedback board is a small SaaS that still fits Free. The team
// chat is a common product type, not a named Prisma customer: about 200 people
// checking in through the day is past 200,000 operations a month, and Starter
// is the $10 plan that includes a million.
export const FREE_POSTGRES_CASES = [
  {
    name: "A personal blog",
    body: "One person writes a few posts a week. A visit loads the list of posts, then the post.",
    count: "about 40 statements a day",
    plan: "Stays on Free",
    href: "",
    linkLabel: "",
    image: "/free-postgresql-database/personal-blog.svg",
    imageOnDark: "/free-postgresql-database/personal-blog-on-dark.svg",
    imageAlt: "A simple drawing of an open notebook",
  },
  {
    name: "A feedback board",
    body: "One product collects ideas. A visit reads the list, opens one idea, and sometimes leaves a vote.",
    count: "about 400 statements a day",
    plan: "Stays on Free",
    href: "",
    linkLabel: "",
    image: "/free-postgresql-database/feedback-board.svg",
    imageOnDark: "/free-postgresql-database/feedback-board-on-dark.svg",
    imageAlt: "A simple drawing of a board with two cards",
  },
  {
    name: "A team chat",
    body: "About 200 people keep a channel open through the workday. Each check loads the channel list and the latest messages.",
    count: "about 20,000 statements a day",
    plan: "Needs Starter at $10 a month",
    href: "/pricing",
    linkLabel: "See pricing",
    image: "/free-postgresql-database/team-chat.svg",
    imageOnDark: "/free-postgresql-database/team-chat-on-dark.svg",
    imageAlt: "A simple drawing of a chat window",
  },
] as const;

export const STORAGE_CONFIRM = "What happens when a database reaches 2 GB of storage.";
export const CONNECTION_CONFIRM = "Whether upgrading a workspace keeps the same connection string.";

export const FREE_POSTGRES_FEATURES_HEADLINE = "What a free PostgreSQL database includes";

export type FreePostgresIncludedCard = {
  /** The amount, or the short name when the allowance is not a number. */
  title: string;
  detail: string;
  /** Footnote marker on this card. */
  note?: number;
};

// The three headline allowances. Rules sit in FREE_POSTGRES_INCLUDED_NOTES.
export const FREE_POSTGRES_INCLUDED_CARDS: readonly FreePostgresIncludedCard[] = [
  {
    title: "2 GB",
    detail: `of [storage](${DOCS_STORAGE}), enough for a real schema and sample rows.`,
  },
  {
    title: "200,000",
    detail: `[operations](${DOCS_OPERATION}) a month. One SQL statement is one operation. About 6,600 SQL statements a day. Idle time isn't billed, and the first query after idle doesn't wait for a wake-up.`,
    note: 1,
  },
  {
    title: "Up to 50",
    detail: `[databases](/pricing). A fresh database per app, branch, or experiment with [npx create-db](${DOCS_CREATE_DB}).`,
  },
];

export type FreePostgresIncludedRow = {
  label: string;
  value: string;
};

export const FREE_POSTGRES_INCLUDED_ROWS: readonly FreePostgresIncludedRow[] = [
  {
    label: "Connections",
    value:
      "500 pooled for the app, and 45 direct for migrations, [Studio](/studio), and pg_dump, per database. Each database has 50 Postgres connections, and 5 are reserved for Prisma's internal admin access, so 45 are available to you. The pooler's own connections (up to 25) count against those 45.",
  },
  { label: "Data transfer", value: "No meter on what the database sends or receives." },
  {
    label: "Postgres",
    value: `Version 17, encrypted in transit, with a pooler and a [connection string](${DOCS_CONNECT}).`,
  },
  {
    label: "Backups",
    value:
      "No daily backups; [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) reaches back 12 hours. Daily backups start on Starter and are kept for 7 days.",
  },
  {
    label: "Extensions",
    value: `[pgvector](${DOCS_EXTENSIONS}) for similarity search, plus pg_search, pg_trgm, and pgcrypto.`,
  },
  {
    label: "Regions",
    value: `Put the database near the app, in [one of six](${DOCS_REGIONS}).`,
  },
  { label: "Query Insights", value: "Shows which queries are slow and why." },
  { label: "Prisma Studio", value: "A data browser for viewing and editing rows." },
  {
    label: "Prisma Compute",
    value:
      "Host a Node.js, Bun, or Next.js app next to this database: 1 million requests, 360 GB-hours of memory (1 GB for 15 days), and 4 active vCPU-hours (4 hours of one CPU while the app is working) a month.",
  },
  { label: "App outbound", value: "10 GB a month. Separate from the database." },
  {
    label: "Prisma ORM",
    value: "Any Postgres client works. The typed client, on this same database.",
  },
];

export const FREE_POSTGRES_INCLUDED_NOTES = [
  { n: 1, text: "Operations reset on the 1st of every month." },
] as const;

// The two cards under the examples. The heading names both: what people build,
// then the reasons to leave Free. The card copy stays short.
export const FREE_POSTGRES_USE_HEADLINE = "Build on it, then upgrade";

export const FREE_POSTGRES_FEATURE_ITEMS = [
  {
    name: "What developers build on it",
    description:
      "Side projects, agent experiments, and small apps. Prototypes, tests, and coding agents too.",
    illustration: "runApps",
  },
  {
    name: "When to upgrade",
    description:
      "Daily backups, longer recovery, a spend limit, or compliance. Paid plans take a daily snapshot on days the database is used. [HIPAA](/postgres/hipaa), SOC 2, and ISO 27001 are on Business. The plan grid is on [pricing](/pricing).",
    illustration: "compliance",
  },
] as const;

export const FREE_POSTGRES_PLATFORM_BODY = "Free includes [Prisma Compute](/compute).";

// Short lines under the platform heading. The swap line under them is the
// shared "layers can be swapped" sentence. Nothing else from the old paragraph.
export const FREE_POSTGRES_PLATFORM_POINTS = [
  {
    title: "Included",
    body: "1 million requests, 360 GB-hours, 4 active vCPU-hours, and 10 GB outbound.",
  },
  {
    title: "One project",
    body: "The app and the database live together.",
  },
  {
    title: "Idle scales to zero",
    body: "A quiet app waits until the next request.",
  },
] as const;

export const FREE_POSTGRES_COMPARE_INTRO =
  "Free tiers differ in storage, databases, and the limit.";

// The few comparisons a free Postgres reader needs. The shared list on
// /postgres stays as it is.
export const FREE_POSTGRES_COMPARE_LINKS = [
  {
    label: "Prisma Postgres vs Neon",
    href: "/compare/neon",
    description: "Postgres and Prisma in one project, or Neon on its own.",
  },
  {
    label: "Prisma Postgres vs Supabase",
    href: "/compare/supabase",
    description: "Postgres with Prisma, or Supabase with Auth and Storage.",
  },
  {
    label:
      "Serverless Postgres compared (2026): Neon, Supabase, Amazon RDS/Aurora and Prisma Postgres",
    href: COMPARE_SERVERLESS,
    description: "Idle, the cap, and what each free tier includes.",
  },
] as const;

export const FREE_POSTGRES_CLOSER_HEADLINE = "Create your free database";

export const FREE_POSTGRES_CLOSER_BODY =
  "A managed PostgreSQL 17 database in seconds. Paste the connection string into any Postgres client, then claim it into a Free workspace when you want to keep it.";

export const FREE_POSTGRES_CLOSER_BENEFITS = [
  "npx create-db, no account needed",
  "Works with any Postgres client",
  "Claim it within 72 hours",
] as const;
