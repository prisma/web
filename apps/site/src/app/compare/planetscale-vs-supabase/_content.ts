export const PLANETSCALE_VS_SUPABASE_PATH = "/compare/planetscale-vs-supabase";

export const PLANETSCALE_VS_SUPABASE_TITLE =
  "PlanetScale vs Supabase: which database should you pick, and where does Prisma Postgres fit?";

export const PLANETSCALE_VS_SUPABASE_DESCRIPTION =
  "PlanetScale sells sized Postgres, Metal, and sharded Vitess and Neki clusters. Supabase is Postgres with Auth, Storage, Realtime, and Edge Functions. Prisma Postgres is a third option. Checked 2026-12-09.";

/** The day every PlanetScale and Supabase figure below was read on the vendor's own page. */
export const CHECKED = "2026-12-09";

export const PLANETSCALE_VS_SUPABASE_PUBLISHED = {
  iso: "2026-12-09",
  label: "December 2026",
} as const;
export const PLANETSCALE_VS_SUPABASE_UPDATED = {
  iso: "2026-12-09",
  label: "December 2026",
} as const;

/** Columns run PlanetScale, Prisma Postgres, Supabase: alphabetical by product. */
export const COLUMNS = ["PlanetScale", "Prisma Postgres", "Supabase"] as const;

export type ChooseRow = { planetscale: string; prisma: string; supabase: string };

export const CHOOSE: readonly ChooseRow[] = [
  {
    planetscale:
      "You want to choose the instance: a single node from $5 a month, High Availability with 2 replicas across 3 availability zones, or Metal with local NVMe from $50 a month.",
    prisma:
      "You want database usage billed by operations and storage, with no instance to size or upgrade and a hard spend limit you set in the Console on every paid plan.",
    supabase:
      "You want Auth, Storage, Realtime, Edge Functions, and auto-generated REST and GraphQL APIs next to Postgres, from one vendor.",
  },
  {
    planetscale:
      "You need horizontal sharding: Vitess for MySQL-compatible databases, or Neki for Postgres, which is in platform preview.",
    prisma:
      "You want [Prisma Compute](/docs/compute) to host the TypeScript app as HTTP services next to [Prisma Postgres](/docs/postgres), in one project.",
    supabase:
      "You want a preview environment per pull request that starts without production data, filled from a seed file.",
  },
  {
    planetscale:
      "You want the database deployed in your own AWS or GCP account, which PlanetScale Managed offers on Enterprise.",
    prisma:
      "You want [Prisma ORM](/docs/orm) on the same platform, as an option: any Postgres client (pg, Drizzle, Kysely, psql) works.",
    supabase:
      "You want a $0 plan for a small project, or a Pro plan from $25 a month that includes $10 of compute credits.",
  },
  {
    planetscale:
      "You want backups every 12 hours at no extra charge and point-in-time recovery to 5 minutes ago.",
    prisma:
      "You want a Free plan with 2 GB of storage and 200,000 operations a month and no credit card, or a database your coding agent creates with `npx create-db@latest` without an account.",
    supabase: "You want SOC 2 and ISO 27001 on the Team plan, with HIPAA as a paid add-on.",
  },
];

export type CompareRow = {
  feature: string;
  planetscale: string;
  prisma: string;
  supabase: string;
  sources: { planetscale: string; prisma: string; supabase: string };
};

export const COMPARE_ROWS: readonly CompareRow[] = [
  {
    feature: "Database",
    planetscale:
      "PlanetScale Postgres runs as a single node, or as High Availability with 1 primary and 2 replicas across 3 availability zones, on network-attached storage or on Metal with local NVMe. PlanetScale also sells Vitess (MySQL-compatible) and Neki (sharded Postgres).",
    prisma:
      "[Prisma Postgres](/docs/postgres) is managed PostgreSQL that autoscales, with no instance to size or upgrade. Any Postgres client works with it, so Prisma ORM is optional.",
    supabase:
      "Every project gets a full Postgres database. Auth, Storage, Realtime, and Edge Functions are built on it.",
    sources: {
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/docs/postgres",
      supabase: "https://supabase.com/docs/guides/database/overview",
    },
  },
  {
    feature: "Sizing and idle time",
    planetscale:
      "You pick a cluster size and can upsize or downsize instances as needed. Pricing follows the instance size, storage, backups, and egress.",
    prisma:
      "There is no instance to size or upgrade. Database usage is billed per operation, so idle time costs nothing extra.",
    supabase:
      "Each project runs its own compute instance, billed hourly on paid plans. Free projects are paused after 1 week of inactivity; paid projects are not paused.",
    sources: {
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    feature: "Backend services next to the database",
    planetscale:
      "PlanetScale sells databases: Vitess, Neki, and PlanetScale Postgres. Auth, file storage, and app hosting come from other providers.",
    prisma:
      "S3-compatible [Object Store buckets](/docs/storage) live in the project, next to its databases. [Prisma Compute](/docs/compute) hosts the TypeScript app as HTTP services; WebSocket servers and native cron are not supported today, and both are planned for early 2027. There is no built-in auth or realtime service.",
    supabase:
      "Auth, Storage, Realtime, Edge Functions, and auto-generated REST (PostgREST) and GraphQL APIs. Supabase Compute, for Node, Deno, or Dockerfile services, is in private alpha with a waitlist.",
    sources: {
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/docs/compute/limitations",
      supabase: "https://supabase.com/features",
    },
  },
  {
    feature: "Scaling out",
    planetscale:
      "Vitess shards MySQL-compatible databases horizontally. Neki shards Postgres horizontally and is in platform preview; PlanetScale says not to run production workloads on Neki during the preview.",
    prisma:
      "No instance to size or upgrade: Prisma scales the database for you. There is no sharding; Prisma Postgres is standard PostgreSQL.",
    supabase:
      "Compute instances from Micro upward, billed hourly per project; you can scale up or down at any time. Supabase also offers read replicas.",
    sources: {
      planetscale: "https://planetscale.com/blog/introducing-neki",
      prisma: "https://www.prisma.io/docs/postgres",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    feature: "Branches and previews",
    planetscale:
      "Each branch is its own isolated database. A branch created from the Branches page has no schema or data and starts on PS-DEV from $5 a month; a branch restored from a backup includes schema and data.",
    prisma:
      "A Prisma [preview branch](/docs/compute/branching) can own its Compute services and databases. A `postgres()` database the Composer module declares is created new for the preview, with your committed migrations applied. Production data is not copied.",
    supabase:
      "Each branch is a separate environment with its own instance and API credentials. Branches start without data by default; a seed file or the Include data option adds it. Preview branches are deleted when the pull request is merged or closed.",
    sources: {
      planetscale: "https://planetscale.com/docs/postgres/branching",
      prisma: "https://www.prisma.io/docs/compute/branching",
      supabase: "https://supabase.com/docs/guides/deployment/branching",
    },
  },
  {
    feature: "Backups and restore",
    planetscale:
      "Automatic backups every 12 hours at no extra charge, kept 2 days on the default schedule. Point-in-time recovery to any moment from the oldest backup to 5 minutes ago.",
    prisma:
      "Paid plans include daily backups, taken only on days the database has activity and kept 7 days on Starter and Pro and 30 days on Business. Every plan has [point-in-time recovery](/docs/postgres/database/point-in-time-recovery), up to 10 minutes ago, into a new database: 12 hours back on Free, 24 hours on Starter, 7 days on Pro, and 30 days on Business and Enterprise. Free has no daily backups.",
    supabase:
      "Daily backups on paid plans: the last 7 days on Pro, 14 on Team, and up to 30 on Enterprise. Point-in-time recovery is an add-on at $100 a month per 7 days of retention.",
    sources: {
      planetscale: "https://planetscale.com/docs/postgres/backups",
      prisma: "https://www.prisma.io/docs/postgres/database/backups",
      supabase: "https://supabase.com/docs/guides/platform/backups",
    },
  },
  {
    feature: "Database pricing model",
    planetscale:
      "Resource-based: instance size and topology, storage, backup storage, and egress. Prices vary by cloud provider and region.",
    prisma:
      "Operations plus storage. Starter is a $10 monthly base with Compute usage metered on top; Pro ($49) and Business ($129) work the same way.",
    supabase:
      "An organization plan plus compute per project, billed hourly. Pro is from $25 a month and includes $10 a month in compute credits.",
    sources: {
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
];

export const PLANETSCALE_FITS = [
  "You want to pick the instance size and topology, including High Availability across 3 availability zones.",
  "The workload needs local NVMe storage (Metal) or horizontal sharding (Vitess for MySQL, Neki for Postgres in preview).",
  "The database should run in your own AWS or GCP account (PlanetScale Managed, on Enterprise).",
  "Auth, files, and app hosting already come from other providers, and you want the database on its own.",
];

export const SUPABASE_FITS = [
  "Users, files, and live updates should come from the same vendor as the database.",
  "The frontend reads and writes through auto-generated REST or GraphQL APIs with row level security.",
  "A $0 plan for a small project, then a flat plan price from $25 a month with $10 of compute included, suits the budget.",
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
    title: "Billed per operation, not per instance",
    body: "Prisma Postgres bills database usage by operations and storage, not by instance size or compute hours. Free includes 200,000 operations, 2 GB of storage, and 50 databases with no credit card. Every paid plan includes a hard spend limit you set in the Console, and data transfer is unlimited on every plan. [What idle time costs on serverless Postgres](/postgres/serverless-postgres-scale-to-zero) compares this with scale to zero.",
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
  planetscale: string;
  prisma: string;
  supabase: string;
  sources: { planetscale: string; prisma: string; supabase: string };
};

export const PRICING: readonly PricingRow[] = [
  {
    label: "Free plan",
    planetscale:
      "No free plan is listed. The smallest single-node Postgres instance (PS-5) is $5 a month on AWS us-east-1.",
    prisma:
      "$0, no credit card. 200,000 operations a month, 2 GB of storage, 50 databases, and unlimited data transfer. No daily backups; point-in-time recovery reaches back 12 hours.",
    supabase:
      "$0. 500 MB database size per project, 2 active projects, 5 GB of egress, and 1 GB of file storage. Projects pause after 1 week of inactivity. No backups.",
    sources: {
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Paid plans",
    planetscale:
      "Single-node Postgres from $5 a month and Metal from $50 a month. The smallest Vitess cluster (PS-10, 1 primary and 2 replicas) is $39 a month on AWS us-east-1.",
    prisma:
      "Starter is a $10 monthly base with Compute usage metered on top; Pro ($49) and Business ($129) work the same way. Database operations and storage past each plan's included amount are billed too.",
    supabase:
      "Pro from $25 a month and Team from $599 a month, with additional projects from $10 a month. Paid plans include $10 a month in compute credits.",
    sources: {
      planetscale: "https://planetscale.com/pricing.md",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Storage",
    planetscale:
      "Network-attached storage is billed by capacity, separately from the instance. Metal includes local NVMe in the instance price.",
    prisma:
      "Starter includes 10 GB, then $2.00 per GB. Pro includes 50 GB, then $1.50 per GB. Business includes 100 GB, then $1.00 per GB.",
    supabase: "8 GB of disk per project included on paid plans, then $0.125 per GB.",
    sources: {
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
  {
    label: "Branches",
    planetscale:
      "A new development branch starts on PS-DEV from $5 a month, depending on the region, with 100 development branches per database by default.",
    prisma: "Free includes 50 databases; Starter, Pro, and Business include 1,000.",
    supabase: "Branches are billed for branching compute at $0.01344 per branch-hour.",
    sources: {
      planetscale: "https://planetscale.com/docs/postgres/branching",
      prisma: "https://www.prisma.io/pricing",
      supabase: "https://supabase.com/pricing",
    },
  },
];

export const WRONG_CHOICE = [
  "You want Auth, Storage, Realtime, or Edge Functions from the same vendor as the database. Prisma Postgres does not include them; Supabase does.",
  "You need horizontal sharding or read replicas today. Prisma Postgres has neither; read replicas are planned for early 2027. PlanetScale sells sharded Vitess clusters and Neki in platform preview, and Supabase lists read replicas.",
  "You need point-in-time restore in place, over the same database. Prisma Postgres [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) is on every plan (12 hours on Free, 24 hours on Starter, 7 days on Pro, 30 days on Business and Enterprise), up to 10 minutes ago, and always restores into a new database.",
  "You run a MySQL application and want to keep MySQL. Prisma Postgres and Supabase are PostgreSQL; PlanetScale Vitess is MySQL-compatible.",
];

export const FAQ: readonly { question: string; answer: string }[] = [
  {
    question: "Should I use PlanetScale or Supabase?",
    answer:
      "Pick PlanetScale when the database is the job: you want to choose the instance, run High Availability across 3 availability zones, use Metal with local NVMe, or shard. Pick Supabase when you want Postgres plus Auth, Storage, Realtime, and auto-generated APIs from one vendor. Prisma Postgres is a third option when you want the database billed per operation, Prisma ORM optional, and the app hosted on Prisma Compute in the same project. Source: [PlanetScale pricing](https://planetscale.com/pricing), [Supabase features](https://supabase.com/features) and [Prisma Postgres](/docs/postgres), checked 2026-12-09.",
  },
  {
    question: "Does PlanetScale have a free plan like Supabase?",
    answer:
      "No free plan is listed on PlanetScale's pricing page; the smallest single-node Postgres instance is $5 a month on AWS us-east-1. Supabase Free is $0 with 2 active projects, a 500 MB database size each, and pausing after 1 week of inactivity. Prisma Postgres Free is $0 with 200,000 operations a month, 2 GB of storage, and no credit card. Source: [PlanetScale pricing](https://planetscale.com/pricing), [Supabase pricing](https://supabase.com/pricing) and [Prisma pricing](/pricing), checked 2026-12-09.",
  },
  {
    question: "Is PlanetScale MySQL or Postgres?",
    answer:
      "Both. PlanetScale sells Vitess, which is MySQL-compatible with horizontal sharding, PlanetScale Postgres as single-node, High Availability, or Metal clusters, and Neki, sharded Postgres in platform preview. Supabase and Prisma Postgres are PostgreSQL only. Source: [PlanetScale pricing](https://planetscale.com/pricing) and [Introducing Neki](https://planetscale.com/blog/introducing-neki), checked 2026-12-09.",
  },
  {
    question: "How do I move a database from Supabase to PlanetScale?",
    answer:
      "Copy the data with `pg_dump` and `pg_restore`, or with logical replication from the Supabase database. PlanetScale's Postgres imports guide covers both. Supabase Auth, Storage, and Edge Functions do not move with the data. Source: [PlanetScale Postgres imports](https://planetscale.com/docs/postgres/imports/postgres-imports), checked 2026-12-09.",
  },
  {
    question: "Do I need Prisma ORM to use Prisma Postgres?",
    answer:
      "No. Prisma Postgres is PostgreSQL, so pg, Drizzle, Kysely, psql, and any other Postgres client work with it. Prisma ORM is optional. Source: [Prisma Postgres](/docs/postgres), checked 2026-12-09.",
  },
];

export const TOOLS = {
  planetscale: {
    name: "PlanetScale",
    softwareVersion: "current",
    url: "https://planetscale.com",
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
