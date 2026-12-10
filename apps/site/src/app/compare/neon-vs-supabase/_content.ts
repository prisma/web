export const NEON_VS_SUPABASE_PATH = "/compare/neon-vs-supabase";

export const NEON_VS_SUPABASE_TITLE =
  "Neon vs Supabase: which Postgres should you pick, and where does Prisma Postgres fit?";

export const NEON_VS_SUPABASE_DESCRIPTION =
  "Neon is serverless Postgres with scale to zero and data branches. Supabase is Postgres with Auth, Storage, Realtime, and Edge Functions. Prisma Postgres is a third option. Checked 2026-12-09.";

/** The day every Neon and Supabase figure below was read on the vendor's own page. */
export const CHECKED = "2026-12-09";

export const NEON_VS_SUPABASE_PUBLISHED = { iso: "2026-12-09", label: "December 2026" } as const;
export const NEON_VS_SUPABASE_UPDATED = { iso: "2026-12-09", label: "December 2026" } as const;

/** Columns run Neon, Prisma Postgres, Supabase: alphabetical by product. */
export const COLUMNS = ["Neon", "Prisma Postgres", "Supabase"] as const;

export type ChooseRow = { neon: string; prisma: string; supabase: string };

export const CHOOSE: readonly ChooseRow[] = [
  {
    neon: "You want compute that scales to zero after 5 minutes without queries and wakes on the next query, usually within a few hundred milliseconds.",
    prisma:
      "You want database usage billed by operations and storage, so idle time costs nothing extra, and a hard spend limit you set in the Console on every paid plan.",
    supabase:
      "You want Auth, Storage, Realtime, Edge Functions, and auto-generated REST and GraphQL APIs next to Postgres, from one vendor.",
  },
  {
    neon: "You want branches that are copy-on-write clones of the parent, data included, for previews and tests.",
    prisma:
      "You want [Prisma Compute](/docs/compute) to host the TypeScript app as HTTP services next to [Prisma Postgres](/docs/postgres), in one project.",
    supabase:
      "You want a preview environment per pull request that starts without production data, filled from a seed file.",
  },
  {
    neon: "You want Neon Functions, Managed Better Auth, Object Storage, and AI Gateway declared in one `neon.ts`.",
    prisma:
      "You want [Prisma ORM](/docs/orm) on the same platform, as an option: any Postgres client (pg, Drizzle, Kysely, psql) works.",
    supabase:
      "You want a Pro plan from $25 a month that includes $10 of compute credits, enough for one Micro instance.",
  },
  {
    neon: "You want many small databases on Free: up to 100 projects, each with 100 CU-hours a month and 1 GB of storage.",
    prisma:
      "You want a Free plan with 2 GB of storage and 200,000 operations a month and no credit card, or a database your coding agent creates with `npx create-db@latest` without an account.",
    supabase: "You want SOC 2 and ISO 27001 on the Team plan, with HIPAA as a paid add-on.",
  },
];

export type CompareRow = {
  feature: string;
  neon: string;
  prisma: string;
  supabase: string;
  sources: { neon: string; prisma: string; supabase: string };
};

export const COMPARE_ROWS: readonly CompareRow[] = [
  {
    feature: "Database",
    neon: "Managed PostgreSQL (Lakebase Postgres) with autoscaling, scale to zero, and built-in PgBouncer for up to 10,000 pooled connections per compute.",
    prisma:
      "[Prisma Postgres](/docs/postgres) is managed PostgreSQL that autoscales, with no instance to size or upgrade. Any Postgres client works with it, so Prisma ORM is optional.",
    supabase:
      "Every project gets a full Postgres database. Auth, Storage, Realtime, and Edge Functions are built on it.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/docs/postgres",
      supabase: "https://supabase.com/docs/guides/database/overview",
    },
  },
  {
    feature: "When the database is idle",
    neon: "Compute scales to zero after 5 minutes of inactivity and reactivates on the next query, within a few hundred milliseconds. Paid plans can turn scale to zero off; on Free the setting is fixed.",
    prisma:
      "Database usage is billed per operation, so idle time costs nothing extra. There is no instance to size or upgrade.",
    supabase:
      "Each project runs its own compute instance, billed hourly on paid plans. Free projects are paused after 1 week of inactivity; paid projects are not paused.",
    sources: {
      neon: "https://neon.com/docs/introduction/scale-to-zero",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    feature: "Backend services next to the database",
    neon: "Managed Better Auth, S3-compatible Object Storage, Functions, an AI Gateway, and the Data API, declared in one `neon.ts` and branched with the database.",
    prisma:
      "S3-compatible [Object Store buckets](/docs/storage) live in the project, next to its databases and Compute apps. There is no built-in auth or realtime service; use other tools for those.",
    supabase:
      "Auth, Storage, Realtime, Edge Functions, and auto-generated REST (PostgREST) and GraphQL APIs.",
    sources: {
      neon: "https://neon.com/docs/get-started/backend-overview",
      prisma: "https://www.prisma.io/docs/storage",
      supabase: "https://supabase.com/features",
    },
  },
  {
    feature: "App hosting",
    neon: "Neon Functions run backend logic next to the database. Neon's full-backend guide deploys the Next.js app itself to a host such as Vercel, Netlify, or self-hosted Node.",
    prisma:
      "[Prisma Compute](/docs/compute) hosts the TypeScript app as HTTP services next to Prisma Postgres, in the same project. Compute has no built-in cron scheduler today; native cron is planned for early 2027. WebSocket servers are not supported today; support is planned for early 2027.",
    supabase:
      "Edge Functions are serverless TypeScript functions on a Deno-compatible runtime, used for webhooks and integrations. Supabase Compute, for Node, Deno, or Dockerfile services, is in private alpha with a waitlist and runs only in us-west-2.",
    sources: {
      neon: "https://neon.com/docs/get-started/full-backend-quickstart",
      prisma: "https://www.prisma.io/docs/compute/limitations",
      supabase: "https://supabase.com/compute",
    },
  },
  {
    feature: "Branches and previews",
    neon: "A branch is a copy-on-write clone that includes the parent's data. Object Storage, Functions, and AI Gateway branch with it, and Neon's Vercel integrations create a branch per preview deployment.",
    prisma:
      "A Prisma [preview branch](/docs/compute/branching) can own its Compute services and databases. A `postgres()` database the Composer module declares is created new for the preview, with your committed migrations applied. Production data is not copied.",
    supabase:
      "Each branch is a separate environment with its own instance and API credentials. Branches start without data by default; a seed file or the Include data option adds it. Preview branches are deleted when the pull request is merged or closed.",
    sources: {
      neon: "https://neon.com/docs/introduction/branching",
      prisma: "https://www.prisma.io/docs/compute/branching",
      supabase: "https://supabase.com/docs/guides/deployment/branching",
    },
  },
  {
    feature: "Backups and restore",
    neon: "Instant restore from a history window: up to 6 hours on Free, 7 days on Launch, and 30 days on Scale. History storage is $0.20 per GB-month on paid plans.",
    prisma:
      "Paid plans include daily backups, taken only on days the database has activity and kept 7 days on Starter and Pro and 30 days on Business. Every plan has [point-in-time recovery](/docs/postgres/database/point-in-time-recovery), up to 10 minutes ago, into a new database: 12 hours back on Free, 24 hours on Starter, 7 days on Pro, and 30 days on Business and Enterprise. Free has no daily backups.",
    supabase:
      "Daily backups on paid plans: the last 7 days on Pro, 14 on Team, and up to 30 on Enterprise. Point-in-time recovery is an add-on at $100 a month per 7 days of retention.",
    sources: {
      neon: "https://neon.com/docs/manage/backups",
      prisma: "https://www.prisma.io/docs/postgres/database/backups",
      supabase: "https://supabase.com/docs/guides/platform/backups",
    },
  },
  {
    feature: "Database pricing model",
    neon: "Usage-based with no monthly minimum: compute in CU-hours ($0.106 on Launch, $0.222 on Scale) plus $0.35 per GB-month of storage.",
    prisma:
      "Operations plus storage. Starter is a $10 monthly base with Compute usage metered on top; Pro ($49) and Business ($129) work the same way.",
    supabase:
      "An organization plan plus compute per project, billed hourly. Pro is from $25 a month and includes $10 a month in compute credits.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    feature: "Compliance",
    neon: "ISO 27001 and 27701 certified, SOC 2 audited, GDPR and CCPA compliant. HIPAA is available on Scale.",
    prisma:
      "[HIPAA with a signed BAA, SOC 2 Type II, and ISO 27001 are on Business at $129 a month](/postgres/hipaa). GDPR is on every plan.",
    supabase:
      "SOC 2 and ISO 27001 on Team, from $599 a month. HIPAA is available as a paid add-on.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/postgres/hipaa",
      supabase: "https://supabase.com/pricing",
    },
  },
];

export const NEON_FITS = [
  "The database sits idle for long stretches and should cost nothing for compute while it does.",
  "Previews and tests should start from a copy of the parent branch's data.",
  "Auth, Object Storage, and Functions should branch together with the database.",
  "You want instant restore from a history window, starting with 6 hours on Free.",
];

export const SUPABASE_FITS = [
  "Users, files, and live updates should come from the same vendor as the database.",
  "The frontend reads and writes through auto-generated REST or GraphQL APIs with row level security.",
  "A flat plan price from $25 a month, with $10 of compute included, suits the budget.",
  "The team needs SOC 2 and ISO 27001 reports from the Team plan.",
];

export const PRISMA_FITS = [
  "The database should be PostgreSQL that any client can use, with Prisma ORM available as an option.",
  "The TypeScript app should deploy as HTTP services on Prisma Compute, in the same Prisma project as the database.",
  "Database usage should be billed by operations and storage, with unlimited data transfer and a spend limit on paid plans.",
  "A coding agent should be able to create a working database with one command and no account.",
];

export const PRISMA_OPTION = [
  {
    id: "operation-pricing",
    title: "Billed per operation, not per hour",
    body: "Prisma Postgres bills database usage by operations and storage, not by compute hours or instance size. Free includes 200,000 operations, 2 GB of storage, and 50 databases with no credit card. Every paid plan includes a hard spend limit you set in the Console, and data transfer is unlimited on every plan. [What idle time costs on serverless Postgres](/postgres/serverless-postgres-scale-to-zero) compares this with scale to zero.",
  },
  {
    id: "any-client",
    title: "Any Postgres client, Prisma ORM optional",
    body: "Prisma Postgres is PostgreSQL behind a connection string. pg, Drizzle, Kysely, and psql work with it, and [Prisma ORM](/docs/orm) is there if you want a type-safe ORM from the same team.",
  },
  {
    id: "create-db",
    title: "A database before you sign up",
    body: "`npx create-db@latest` creates a Prisma Postgres database with no account and no credit card, and prints a connection string any Postgres client can use. It is deleted at the time its output shows unless you claim it; claiming is free and needs a Prisma account. See [create-db](/docs/postgres/npx-create-db).",
  },
  {
    id: "app-hosting",
    title: "The app next to the database",
    body: "[Prisma Compute](/docs/compute) hosts the TypeScript app as HTTP services in the same project as the database. WebSocket servers and native cron are not supported today; both are planned for early 2027.",
  },
];

export type PricingRow = {
  label: string;
  neon: string;
  prisma: string;
  supabase: string;
  sources: { neon: string; prisma: string; supabase: string };
};

export const PRICING: readonly PricingRow[] = [
  {
    label: "Free plan",
    neon: "$0, no credit card, no time limit. Up to 100 projects, each with 100 CU-hours a month, 1 GB of storage, and 5 GB of egress. Projects are not paused for inactivity.",
    prisma:
      "$0, no credit card. 200,000 operations a month, 2 GB of storage, 50 databases, and unlimited data transfer. No daily backups; point-in-time recovery reaches back 12 hours.",
    supabase:
      "$0. 500 MB database size per project, 2 active projects, 5 GB of egress, and 1 GB of file storage. Projects pause after 1 week of inactivity. No backups.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Paid plans",
    neon: "Launch and Scale are usage-based with no monthly minimum or base fee: $0.106 per CU-hour on Launch, $0.222 on Scale.",
    prisma:
      "Starter is a $10 monthly base with Compute usage metered on top; Pro ($49) and Business ($129) work the same way. Database operations and storage past each plan's included amount are billed too.",
    supabase:
      "Pro from $25 a month and Team from $599 a month, with additional projects from $10 a month. Paid plans include $10 a month in compute credits.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Storage on paid plans",
    neon: "$0.35 per GB-month, with nothing to provision in advance.",
    prisma:
      "Starter includes 10 GB, then $2.00 per GB. Pro includes 50 GB, then $1.50 per GB. Business includes 100 GB, then $1.00 per GB.",
    supabase: "8 GB of disk per project included, then $0.125 per GB.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Egress",
    neon: "500 GB per project on Launch and Scale; Free includes 5 GB.",
    prisma: "Data transfer is unlimited on every plan.",
    supabase: "250 GB on Pro; Free includes 5 GB.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Spend controls",
    neon: "Spending notifications at 80% and 100% of a threshold you set alert but do not stop usage. Autoscaling limits cap compute size, and per-project consumption limits set through the Neon API suspend compute.",
    prisma:
      "Every paid plan includes a hard spend limit you set in the Console. It covers usage charges, not the plan fee, and database queries stop when it is reached.",
    supabase:
      "The Spend Cap is on by default on Pro. It does not cover compute, branching compute, read replica compute, or point-in-time recovery.",
    sources: {
      neon: "https://neon.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/docs/guides/platform/cost-control",
    },
  },
];

export const WRONG_CHOICE = [
  "You want Auth, Storage, Realtime, or Edge Functions from the same vendor as the database. Prisma Postgres does not include them. Supabase does, and Neon has Managed Better Auth, Object Storage, and Functions.",
  "You want previews that start with a copy of production data. A Prisma preview branch gets a new database with your migrations applied; production data is not copied. A Neon branch is a copy-on-write clone that includes the parent's data.",
  "You need point-in-time restore in place, over the same database. Prisma Postgres [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) is on every plan (12 hours on Free, 24 hours on Starter, 7 days on Pro, 30 days on Business and Enterprise), up to 10 minutes ago, and always restores into a new database.",
  "Your app runs many queries per request around the clock. Prisma Postgres bills every operation, so compare your own query counts against compute-time billing (Neon CU-hours, Supabase instances) before you pick.",
];

export const FAQ: readonly { question: string; answer: string }[] = [
  {
    question: "Should I use Neon or Supabase for a Next.js app?",
    answer:
      "Both are PostgreSQL and both work with Next.js and any Postgres client. Pick Neon when the app needs serverless Postgres that scales to zero and copy-on-write branches with data for previews. Pick Supabase when the app needs Auth, Storage, Realtime, and auto-generated APIs from the same vendor. Prisma Postgres is a third option when you want the database billed per operation, Prisma ORM optional, and the app hosted on Prisma Compute in the same project. Source: [Neon pricing](https://neon.com/pricing), [Supabase features](https://supabase.com/features) and [Prisma Postgres](/docs/postgres), checked 2026-12-09.",
  },
  {
    question: "Which free plan is bigger, Neon or Supabase?",
    answer:
      "They measure different things. Neon Free allows up to 100 projects, each with 100 CU-hours of compute a month and 1 GB of storage, and does not pause idle projects. Supabase Free allows 2 active projects with a 500 MB database size each and pauses projects after 1 week of inactivity. Prisma Postgres Free includes 200,000 operations a month, 2 GB of storage, and 50 databases, with no credit card. Source: [Neon pricing](https://neon.com/pricing), [Supabase pricing](https://supabase.com/pricing) and [Prisma pricing](/pricing), checked 2026-12-09.",
  },
  {
    question: "Can I use Supabase or Neon as a plain Postgres database?",
    answer:
      "Yes. A Supabase project is a full Postgres database, and Auth, Storage, and the other services are built on it. Neon is Postgres with optional backend services around it. Prisma Postgres is PostgreSQL too, and any Postgres client works with it. Source: [Supabase database overview](https://supabase.com/docs/guides/database/overview), [Neon backend overview](https://neon.com/docs/get-started/backend-overview) and [Prisma Postgres](/docs/postgres), checked 2026-12-09.",
  },
  {
    question: "Can I get a Postgres database without signing up?",
    answer:
      "Yes, from Neon and from Prisma. Claimable Neon gives you or an agent a Postgres project with no account and no credit card; you claim it within 72 hours to keep it, and unclaimed projects are capped at 100 MB of storage. `npx create-db@latest` creates a Prisma Postgres database with no account and no credit card; it is deleted at the time its output shows unless you claim it with a free Prisma account. Source: [Neon pricing](https://neon.com/pricing) and [create-db](/docs/postgres/npx-create-db), checked 2026-12-09.",
  },
  {
    question: "Do I need Prisma ORM to use Prisma Postgres?",
    answer:
      "No. Prisma Postgres is PostgreSQL, so pg, Drizzle, Kysely, psql, and any other Postgres client work with it. Prisma ORM is optional. Source: [Prisma Postgres](/docs/postgres), checked 2026-12-09.",
  },
];

export const TOOLS = {
  neon: {
    name: "Neon",
    softwareVersion: "current",
    license: "https://www.apache.org/licenses/LICENSE-2.0",
    codeRepository: "https://github.com/neondatabase/neon",
    programmingLanguage: "Rust",
    url: "https://neon.com",
  },
  prisma: {
    name: "Prisma Postgres",
    softwareVersion: "current",
    url: "https://www.prisma.io/docs/postgres",
  },
  supabase: {
    name: "Supabase",
    softwareVersion: "current",
    url: "https://supabase.com",
  },
} as const;
