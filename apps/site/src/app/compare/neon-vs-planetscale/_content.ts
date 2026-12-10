export const NEON_VS_PLANETSCALE_PATH = "/compare/neon-vs-planetscale";

export const NEON_VS_PLANETSCALE_TITLE =
  "Neon vs PlanetScale: which Postgres should you pick, and where does Prisma Postgres fit?";

export const NEON_VS_PLANETSCALE_DESCRIPTION =
  "Neon is serverless Postgres with scale to zero and a free plan. PlanetScale sells sized Postgres, Metal, and sharded Vitess and Neki clusters. Prisma Postgres is a third option. Checked 2026-12-09.";

/** The day every Neon and PlanetScale figure below was read on the vendor's own page. */
export const CHECKED = "2026-12-09";

export const NEON_VS_PLANETSCALE_PUBLISHED = { iso: "2026-12-09", label: "December 2026" } as const;
export const NEON_VS_PLANETSCALE_UPDATED = { iso: "2026-12-09", label: "December 2026" } as const;

/** Columns run Neon, PlanetScale, Prisma Postgres: alphabetical by product. */
export const COLUMNS = ["Neon", "PlanetScale", "Prisma Postgres"] as const;

export type ChooseRow = { neon: string; planetscale: string; prisma: string };

export const CHOOSE: readonly ChooseRow[] = [
  {
    neon: "You want compute that scales to zero after 5 minutes without queries and wakes on the next query, usually within a few hundred milliseconds.",
    planetscale:
      "You want to choose the instance: a single node from $5 a month, High Availability with 2 replicas across 3 availability zones, or Metal with local NVMe from $50 a month.",
    prisma:
      "You want database usage billed by operations and storage, with no instance to size or upgrade and a hard spend limit you set in the Console on every paid plan.",
  },
  {
    neon: "You want branches that are copy-on-write clones of the parent, data included, for previews and tests.",
    planetscale:
      "You need horizontal sharding: Vitess for MySQL-compatible databases, or Neki for Postgres, which is in platform preview.",
    prisma:
      "You want [Prisma Compute](/docs/compute) to host the TypeScript app as HTTP services next to [Prisma Postgres](/docs/postgres), in one project.",
  },
  {
    neon: "You want Neon Functions, Managed Better Auth, Object Storage, and AI Gateway declared in one `neon.ts`.",
    planetscale:
      "You want the database deployed in your own AWS or GCP account, which PlanetScale Managed offers on Enterprise.",
    prisma:
      "You want [Prisma ORM](/docs/orm) on the same platform, as an option: any Postgres client (pg, Drizzle, Kysely, psql) works.",
  },
  {
    neon: "You want a $0 plan with up to 100 projects, each with 100 CU-hours a month and 1 GB of storage.",
    planetscale:
      "You want backups every 12 hours at no extra charge and point-in-time recovery to 5 minutes ago.",
    prisma:
      "You want a Free plan with 2 GB of storage and 200,000 operations a month and no credit card, or a database your coding agent creates with `npx create-db@latest` without an account.",
  },
];

export type CompareRow = {
  feature: string;
  neon: string;
  planetscale: string;
  prisma: string;
  sources: { neon: string; planetscale: string; prisma: string };
};

export const COMPARE_ROWS: readonly CompareRow[] = [
  {
    feature: "Database",
    neon: "Managed PostgreSQL (Lakebase Postgres) with autoscaling, scale to zero, and built-in PgBouncer for up to 10,000 pooled connections per compute.",
    planetscale:
      "PlanetScale Postgres runs as a single node, or as High Availability with 1 primary and 2 replicas across 3 availability zones, on network-attached storage or on Metal with local NVMe. PlanetScale also sells Vitess (MySQL-compatible) and Neki (sharded Postgres).",
    prisma:
      "[Prisma Postgres](/docs/postgres) is managed PostgreSQL that autoscales, with no instance to size or upgrade. Any Postgres client works with it, so Prisma ORM is optional.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/docs/postgres",
    },
  },
  {
    feature: "Sizing and idle time",
    neon: "Compute scales to zero after 5 minutes of inactivity and reactivates on the next query, within a few hundred milliseconds. Paid plans can turn scale to zero off; on Free the setting is fixed.",
    planetscale:
      "You pick a cluster size and can upsize or downsize instances as needed. Pricing follows the instance size, storage, backups, and egress.",
    prisma:
      "There is no instance to size or upgrade. Database usage is billed per operation, so idle time costs nothing extra.",
    sources: {
      neon: "https://neon.com/docs/introduction/scale-to-zero",
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
    },
  },
  {
    feature: "Scaling out",
    neon: "Autoscaling up to 16 CU (64 GB RAM) on Launch and 56 CU (224 GB RAM) on Scale, and read replicas without added storage costs.",
    planetscale:
      "Vitess shards MySQL-compatible databases horizontally. Neki shards Postgres horizontally and is in platform preview; PlanetScale says not to run production workloads on Neki during the preview.",
    prisma:
      "No instance to size or upgrade: Prisma scales the database for you. There is no sharding; Prisma Postgres is standard PostgreSQL.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/blog/introducing-neki",
      prisma: "https://www.prisma.io/docs/postgres",
    },
  },
  {
    feature: "Branches and previews",
    neon: "A branch is a copy-on-write clone that includes the parent's data, and Neon's Vercel integrations create a branch per preview deployment.",
    planetscale:
      "Each branch is its own isolated database. A branch created from the Branches page has no schema or data and starts on PS-DEV from $5 a month; a branch restored from a backup includes schema and data.",
    prisma:
      "A Prisma [preview branch](/docs/compute/branching) can own its Compute services and databases. A `postgres()` database the Composer module declares is created new for the preview, with your committed migrations applied. Production data is not copied.",
    sources: {
      neon: "https://neon.com/docs/introduction/branching",
      planetscale: "https://planetscale.com/docs/postgres/branching",
      prisma: "https://www.prisma.io/docs/compute/branching",
    },
  },
  {
    feature: "Backups and restore",
    neon: "Instant restore from a history window: up to 6 hours on Free, 7 days on Launch, and 30 days on Scale. History storage is $0.20 per GB-month on paid plans.",
    planetscale:
      "Automatic backups every 12 hours at no extra charge, kept 2 days on the default schedule. Point-in-time recovery to any moment from the oldest backup to 5 minutes ago.",
    prisma:
      "Paid plans include daily backups, taken only on days the database has activity and kept 7 days on Starter and Pro and 30 days on Business. Every plan has [point-in-time recovery](/docs/postgres/database/point-in-time-recovery), up to 10 minutes ago, into a new database: 12 hours back on Free, 24 hours on Starter, 7 days on Pro, and 30 days on Business and Enterprise. Free has no daily backups.",
    sources: {
      neon: "https://neon.com/docs/manage/backups",
      planetscale: "https://planetscale.com/docs/postgres/backups",
      prisma: "https://www.prisma.io/docs/postgres/database/backups",
    },
  },
  {
    feature: "App hosting",
    neon: "Neon Functions run backend logic next to the database. Neon's full-backend guide deploys the Next.js app itself to a host such as Vercel, Netlify, or self-hosted Node.",
    planetscale:
      "PlanetScale sells databases: Vitess, Neki, and PlanetScale Postgres. The app runs with another provider.",
    prisma:
      "[Prisma Compute](/docs/compute) hosts the TypeScript app as HTTP services next to Prisma Postgres, in the same project. Compute has no built-in cron scheduler today; native cron is planned for early 2027. WebSocket servers are not supported today; support is planned for early 2027.",
    sources: {
      neon: "https://neon.com/docs/get-started/full-backend-quickstart",
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/docs/compute/limitations",
    },
  },
  {
    feature: "Database pricing model",
    neon: "Usage-based with no monthly minimum: compute in CU-hours ($0.106 on Launch, $0.222 on Scale) plus $0.35 per GB-month of storage.",
    planetscale:
      "Resource-based: instance size and topology, storage, backup storage, and egress. Prices vary by cloud provider and region.",
    prisma:
      "Operations plus storage. Starter is a $10 monthly base with Compute usage metered on top; Pro ($49) and Business ($129) work the same way.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
    },
  },
];

export const NEON_FITS = [
  "The database sits idle for long stretches and should cost nothing for compute while it does.",
  "Previews and tests should start from a copy of the parent branch's data.",
  "You want a $0 plan for many small projects, or backend services such as Auth and Functions next to Postgres.",
  "You want instant restore from a history window, starting with 6 hours on Free.",
];

export const PLANETSCALE_FITS = [
  "You want to pick the instance size and topology, including High Availability across 3 availability zones.",
  "The workload needs local NVMe storage (Metal) or horizontal sharding (Vitess for MySQL, Neki for Postgres in preview).",
  "The database should run in your own AWS or GCP account (PlanetScale Managed, on Enterprise).",
  "You are fine paying from $5 a month for the smallest single node, with no free plan.",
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
  neon: string;
  planetscale: string;
  prisma: string;
  sources: { neon: string; planetscale: string; prisma: string };
};

export const PRICING: readonly PricingRow[] = [
  {
    label: "Free plan",
    neon: "$0, no credit card, no time limit. Up to 100 projects, each with 100 CU-hours a month, 1 GB of storage, and 5 GB of egress.",
    planetscale:
      "No free plan is listed. The smallest single-node Postgres instance (PS-5) is $5 a month on AWS us-east-1.",
    prisma:
      "$0, no credit card. 200,000 operations a month, 2 GB of storage, 50 databases, and unlimited data transfer. No daily backups; point-in-time recovery reaches back 12 hours.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
    },
  },
  {
    label: "Paid plans",
    neon: "Launch and Scale are usage-based with no monthly minimum or base fee: $0.106 per CU-hour on Launch, $0.222 on Scale.",
    planetscale:
      "Single-node Postgres from $5 a month and Metal from $50 a month. The smallest Vitess cluster (PS-10, 1 primary and 2 replicas) is $39 a month on AWS us-east-1.",
    prisma:
      "Starter is a $10 monthly base with Compute usage metered on top; Pro ($49) and Business ($129) work the same way. Database operations and storage past each plan's included amount are billed too.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/pricing.md",
      prisma: "https://www.prisma.io/pricing",
    },
  },
  {
    label: "Storage",
    neon: "$0.35 per GB-month on paid plans, with nothing to provision in advance.",
    planetscale:
      "Network-attached storage is billed by capacity, separately from the instance. Metal includes local NVMe in the instance price.",
    prisma:
      "Starter includes 10 GB, then $2.00 per GB. Pro includes 50 GB, then $1.50 per GB. Business includes 100 GB, then $1.00 per GB.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/pricing",
      prisma: "https://www.prisma.io/pricing",
    },
  },
  {
    label: "Branches and databases",
    neon: "10 branches per project on Launch and 25 on Scale, then $1.50 per extra branch-month.",
    planetscale:
      "A new development branch starts on PS-DEV from $5 a month, depending on the region, with 100 development branches per database by default.",
    prisma: "Free includes 50 databases; Starter, Pro, and Business include 1,000.",
    sources: {
      neon: "https://neon.com/pricing",
      planetscale: "https://planetscale.com/docs/postgres/branching",
      prisma: "https://www.prisma.io/pricing",
    },
  },
];

export const WRONG_CHOICE = [
  "You need horizontal sharding or read replicas today. Prisma Postgres has neither; read replicas are planned for early 2027. PlanetScale sells sharded Vitess clusters and Neki in platform preview, and Neon lists read replicas.",
  "You want previews that start with a copy of production data. A Prisma preview branch gets a new database with your migrations applied; production data is not copied. A Neon branch is a copy-on-write clone that includes the parent's data.",
  "You need point-in-time restore in place, over the same database. Prisma Postgres [point-in-time recovery](/docs/postgres/database/point-in-time-recovery) is on every plan (12 hours on Free, 24 hours on Starter, 7 days on Pro, 30 days on Business and Enterprise), up to 10 minutes ago, and always restores into a new database.",
  "You run a MySQL application and want to keep MySQL. Prisma Postgres and Neon are PostgreSQL; PlanetScale Vitess is MySQL-compatible.",
];

export const FAQ: readonly { question: string; answer: string }[] = [
  {
    question: "Should I use Neon or PlanetScale for Postgres?",
    answer:
      "Pick Neon when you want serverless Postgres that scales to zero, a $0 plan, and copy-on-write branches with data. Pick PlanetScale when you want to choose the instance, run High Availability across 3 availability zones, use Metal with local NVMe, or need sharding. Prisma Postgres is a third option when you want the database billed per operation, Prisma ORM optional, and the app hosted on Prisma Compute in the same project. Source: [Neon pricing](https://neon.com/pricing), [PlanetScale pricing](https://planetscale.com/pricing) and [Prisma Postgres](/docs/postgres), checked 2026-12-09.",
  },
  {
    question: "Does PlanetScale have a free plan?",
    answer:
      "No free plan is listed on PlanetScale's pricing page. The smallest single-node Postgres instance is $5 a month on AWS us-east-1. Neon Free is $0 with 100 CU-hours and 1 GB of storage per project, and Prisma Postgres Free is $0 with 200,000 operations a month and 2 GB of storage. Neither needs a credit card. Source: [PlanetScale pricing](https://planetscale.com/pricing), [Neon pricing](https://neon.com/pricing) and [Prisma pricing](/pricing), checked 2026-12-09.",
  },
  {
    question: "Is PlanetScale MySQL or Postgres?",
    answer:
      "Both. PlanetScale sells Vitess, which is MySQL-compatible with horizontal sharding, PlanetScale Postgres as single-node, High Availability, or Metal clusters, and Neki, sharded Postgres in platform preview. Neon and Prisma Postgres are PostgreSQL only. Source: [PlanetScale pricing](https://planetscale.com/pricing) and [Introducing Neki](https://planetscale.com/blog/introducing-neki), checked 2026-12-09.",
  },
  {
    question: "How do I move from PlanetScale MySQL to Postgres?",
    answer:
      "Use pgloader. Neon's guide moves a PlanetScale MySQL database to Neon with pgloader, and Prisma's [Import from MySQL](/docs/prisma-postgres/import-from-existing-database-mysql) guide does the same for Prisma Postgres. Check the converted schema before you switch the app over. Source: [Migrate from PlanetScale MySQL to Neon](https://neon.com/docs/import/migrate-from-planetscale), checked 2026-12-09.",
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
} as const;
