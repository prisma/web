import type { ProductIconName } from "../icons";
import type { ProductPageContent } from "../types";

// /orm copy, from the approved V4 of the Notion card "Product Page Batch One
// (3-5) - Copy", with the 2026-08-06 client review's changes marked inline.
//
// The review's headline note on this page: "The redesign leans heavily into
// AI/agents immediately. I'd first establish the core ORM value (schema →
// generated client → type-safe queries) since that's still what most users
// come for." V4's hero led with the agent, so the hero has been rewritten to
// lead with the schema and the typed client. The agent argument is not
// removed: it keeps the migrations narrative and the whole feedback-loop
// section below, it just no longer arrives before the ORM has been explained.
//
// Prisma ORM 8 accuracy pass, 2026-12-20. npm now installs the Prisma ORM 8
// release candidate by default, and the page still described Prisma ORM 7. In
// Prisma ORM 8 you write a contract (contract.prisma or contract.ts), not a
// schema.prisma, and "schema" now means the database's own structure;
// `prisma contract emit` replaces `prisma generate`, and there is no generated
// client package. Migrations are `migration plan` then `db migrate`, and it is
// `migration plan` (not the apply) that stops before a change that loses data.
// PostgreSQL is Generally Available at 8.0; MongoDB, MySQL, MariaDB and SQLite
// are Early Access. Sources: apps/docs/content/docs/orm/index.mdx,
// core-concepts.mdx, supported-databases.mdx and the migrations pages.
//
// Two notes on what V4 deliberately does NOT do, both still honoured:
//  - There is no signup CTA. The open-source ORM leads with GitHub and the
//    docs; "free to start" framing was ruled out for this page.
//  - The features and integrations carry no "Learn more" destinations, so none
//    are rendered rather than invented.

const GITHUB = "https://github.com/prisma/orm";
const DOCS = "/docs";
// Where the Prisma ORM 8 GA announcement lives. There is no launch post yet
// (2026-12-20), so this points at the blog until it is published on
// 22 December 2026: swap in the post's URL then.
const ORM_8_ANNOUNCEMENT = "/blog";

const ORM_8_FEATURES_HEADLINE = "Rebuilt from scratch, for you and your agent";
const ORM_8_FEATURES_BRIDGE =
  "Prisma ORM 8 took 14 months to build, and closes 330 of the issues you asked for most.";

export const ormContent: ProductPageContent = {
  name: "Prisma ORM",
  accent: "orm",
  hero: {
    // Rewritten from V4's "Give your agent database access it can't get wrong"
    // — see the note at the top of this file.
    // "schema" became "contract" in the 2026-12-20 Prisma ORM 8 pass: the docs
    // now reserve "schema" for the database's structure.
    // Plain-language pass (2026-12-21): the h1 says what it is in the words
    // other ORMs use ("TypeScript ORM"), and the hero no longer leans on
    // "contract", which the sections below introduce.
    headline: "The TypeScript ORM that keeps your database safe",
    // No headlineEmphasis (2026-12-20): it ran the GlassGlide animation over
    // "type-safe", and the /orm hero carries no animated type.
    // The agent-safety line (2026-12-20) is the positioning of "2026 in
    // review: The year Claude dropped my database" (blog, 2026-12-18):
    // Prisma writes and checks each migration before it runs, so an agent can
    // run it on production, as you can.
    subheadline:
      "Write your data model once. Every query is checked as you type, and risky migrations stop before they lose data, so it's safe for you and your agent to run on production.",
    // No benefit checks under the CTAs (2026-12-20): the first screen ends on
    // the customer logos instead, and the features come later on the page.
    // The Prisma ORM 8 GA announcement (2026-12-20), Eclipse parts only.
    announcement: {
      badge: "New",
      text: "Prisma ORM 8 is generally available",
      link: "Read the announcement",
      href: ORM_8_ANNOUNCEMENT,
    },
    primaryCta: { label: "View on GitHub", href: GITHUB },
    secondaryCta: { label: "Read the docs", href: DOCS },
    // No microline (2026-12-20): the release and database maturity note under
    // the CTAs was removed from the hero. The database list still appears in
    // the features ("One library per database").
    tour: [
      {
        label: "Contract",
        caption:
          "One file your whole stack reads: models, field types and relations, emitted as contract.json and contract.d.ts.",
        illustration: "schemaFile",
      },
      {
        label: "Queries",
        caption:
          "Every query is typed against that contract, so a wrong field name fails in your editor, not in production.",
        illustration: "clientAutocomplete",
      },
      {
        label: "Migrations",
        caption:
          "Before a migration that would lose data, Prisma stops and asks whether you renamed the field or meant to delete it.",
        illustration: "migrationBlocked",
      },
      {
        label: "Databases",
        caption:
          "One library per database: PostgreSQL is Generally Available at release 8.0, with MongoDB, MySQL, MariaDB and SQLite in Early Access.",
        illustration: "anyDatabase",
      },
    ],
  },
  problem: {
    // Reframed from V4's agent-first "Without a typed schema, your agent is
    // working blind". Same argument, but the developer's problem leads and the
    // agent arrives as the second beat rather than the premise.
    headline: "Without a contract, your data layer is guesswork",
    body: [
      "When your data model lives across loosely-typed files and hand-written SQL, mismatches surface at runtime instead of in your editor, and nothing records whether your database still matches your code. That is true when you write the change, and it is far more dangerous when an agent does.",
      "Prisma ORM exists to change that.",
    ],
    outcomes: [
      { icon: "code", label: "One contract your whole stack reads" },
      { icon: "checkCircle", label: "Every query checked before it ships" },
      { icon: "shield", label: "Migrations that ask before they lose data" },
      { icon: "layoutGrid", label: "One contract language for every database" },
    ],
  },
  // The features section (2026-12-21) is ormFeatures below, rendered by
  // app/orm/_components/orm-features.tsx. ProductPageContent needs this field,
  // so it carries the same headline and bridge; the tiles live there.
  features: {
    headline: ORM_8_FEATURES_HEADLINE,
    bridge: ORM_8_FEATURES_BRIDGE,
    items: [],
  },
  platform: {
    body: "Prisma ORM works with any PostgreSQL database, and Prisma Postgres and Prisma Compute are built to run alongside it. Adopt the ORM today and you've already laid the foundation for the rest of the stack, with no rework when you're ready to expand.",
  },
  cta: {
    headline: "Start with the ORM. Keep everything else within reach.",
    body: "Prisma ORM is part of a TypeScript stack built to work together end-to-end. Adopt the ORM today and the rest of the platform clicks in when you're ready, with no rework.",
    benefits: [
      "Free and open source, and your data model stays yours",
      "Add a database and hosting when you're ready, with no rework",
      "The TypeScript stack 500K+ developers already trust",
    ],
    primaryCta: { label: "View on GitHub", href: GITHUB },
    secondaryCta: { label: "Read the docs", href: DOCS },
  },
};

// The two top-level sections V4 adds on /orm that the standard template has no
// slot for. Copy is verbatim; see product-narrative.tsx and
// product-detail-blocks.tsx for the shapes they render in.
export const ormMigrations = {
  headline: "Migrations your agent can run without breaking production",
  // Rewritten for Prisma ORM 8 on 2026-12-20: migration.ts, the pre- and
  // postchecks, the signature check and the refs are all from the docs'
  // migrations pages.
  paragraphs: [
    "Migrations are where agentic development gets dangerous: it's the moment an agent can alter or delete data irrecoverably. Prisma makes them safe to delegate.",
    "Change your contract and Prisma plans the migration as TypeScript you can read and edit, not SQL you have to decipher. Before a change that would lose data, it stops and asks. Every step checks the database before and after it runs, and the result must match your contract before the database is signed.",
    'Because life is rarely a straight line, migrations form a graph, like git: roll back, branch, and point named refs at each environment. Your agent drives the whole lifecycle through a predictable CLI (plan, migrate, verify) without ever hand-writing SQL, and never "drop the database and start over."',
  ],
};

export const ormFeedback = {
  headline: "Fast feedback makes your agent faster, and more reliable",
  bridge:
    "Prisma ORM is built to give your agent feedback at every step so it can iterate to success without human intervention. The more feedback it gets from its environment, and the sooner it gets it, the fewer attempts it takes to reach correct, verified code.",
  // Icons are ours, not the copy's — the four sources are mirrored in the
  // sidebar of the section's illustration, so the glyphs match there.
  blocks: [
    {
      icon: "bot",
      name: "Expert from the first prompt",
      description:
        "Setting up a project installs the Prisma skills for your coding agent, so it knows the right patterns before it writes a line.",
    },
    {
      icon: "checkCircle",
      name: "The type system catches mistakes instantly",
      description:
        "Every query is typed against your contract before it ships. Wrong column, wrong type, missing relation: your agent finds out in the editor, not in production.",
    },
    {
      icon: "console",
      name: "Errors built to be read by agents",
      description:
        "When something fails, the error carries a stable code, the reason it failed and how to fix it. Your agent reads what went wrong and fixes it.",
    },
    {
      // Claims from the docs: queries are built as plans that middleware such
      // as the built-in lints can reject, every migration step has a
      // precheck, and db migrate stops with MIGRATION.SIGNATURE_NOT_IN_GRAPH.
      icon: "shield",
      name: "Guardrails before anything touches your data",
      description:
        "Every query is built as a plan before it runs, so middleware can block a risky one. Every migration step checks the database first, and a migration never runs against a database it wasn't written for.",
    },
  ] satisfies { icon: ProductIconName; name: string; description: string }[],
};

/**
 * One file in a walkthrough step: a code file or a terminal. `code` is plain
 * text, highlighted by the component and printed as-is in the page's Markdown.
 * `added` marks lines (0-based) that the step adds, shown as a diff.
 */
export type OrmWorkflowFile = {
  name: string;
  kind: "prisma" | "ts" | "terminal";
  code: string;
  added?: number[];
};

export type OrmWorkflowStep = {
  id: string;
  title: string;
  description: string;
  /** The command the step turns on, under its description. */
  command: string;
  files: OrmWorkflowFile[];
};

/**
 * "How it works" (2026-12-20): the Core Workflow walkthrough under
 * the logo band, rendered by app/orm/_components/orm-workflow.tsx. The
 * project, the commands and every line of output are the docs' "From scratch"
 * guide (content/docs/(index)/prisma-orm/from-scratch.mdx); `migration plan`
 * prints as in the schema-changes guide, where the database already has a
 * baseline. Lines are left out (the emit hashes, the plan's from/to/app space
 * lines, the advanced ref) but none is reworded.
 */
export const ormWorkflow: { headline: string; bridge: string; steps: OrmWorkflowStep[] } = {
  headline: "How it works",
  bridge:
    "Write a contract, query it, then change it. Prisma writes the migration and shows you the SQL before anything touches your database.",
  steps: [
    {
      id: "describe",
      title: "Describe it",
      description: "Write the contract, then emit the types your code reads.",
      command: "npx prisma contract emit",
      files: [
        {
          name: "prisma/contract.prisma",
          kind: "prisma",
          code: `// use prisma-8

capabilities {
  +postgres18
  +postgresDriver
}

model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String?
}`,
        },
        {
          name: "terminal",
          kind: "terminal",
          code: `$ npx prisma contract emit
✔ Resolving contract source...
✔ Emitting contract...
│  contract:  prisma/contract.json
│  types:     prisma/contract.d.ts
✔ Emitted contract.json and contract.d.ts`,
        },
      ],
    },
    {
      id: "query",
      title: "Query it",
      description: "Every query is typed by the contract, with no client to generate.",
      command: "db.orm.public.User",
      files: [
        {
          name: "index.ts",
          kind: "ts",
          code: `const alice = await db.orm.public.User.create({
  email: "alice@prisma.io",
  name: "Alice",
});

const renamed = await db.orm.public.User
  .where({ id: alice.id })
  .updateFirst({ name: "Alice Smith" });

const users = await db.orm.public.User.all();`,
        },
        {
          name: "terminal",
          kind: "terminal",
          code: `$ npx tsx index.ts
Created: { email: 'alice@prisma.io', id: 1, name: 'Alice' }
Updated: { email: 'alice@prisma.io', id: 1, name: 'Alice Smith' }
All users: [ { email: 'alice@prisma.io', id: 1, name: 'Alice Smith' } ]`,
        },
      ],
    },
    {
      id: "change",
      title: "Change it safely",
      description: "Prisma plans the migration and shows you the SQL before anything runs.",
      command: "npx prisma migration plan",
      files: [
        {
          name: "prisma/contract.prisma",
          kind: "prisma",
          code: `model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String?
  phone String?
}`,
          added: [4],
        },
        {
          name: "terminal",
          kind: "terminal",
          code: `$ npx prisma contract emit
✔ Emitted contract.json and contract.d.ts

$ npx prisma migration plan --name add_user_phone
✔ Planned 1 operation(s)
migrations/app/20261120T1015_add_user_phone
└─ Add column "phone" to "User"
ℹ DDL preview
ALTER TABLE "public"."User" ADD COLUMN "phone" text;

$ npx prisma db migrate
✔ Applied 1 migration(s) (1 operation(s)) across 1 contract space(s)
App space
├─ Add column "phone" to "User"
└─ signed with contract 58a4c675a1c5adab0b80daf7e3440cfe3aaf80df17b3be738910d6a55804625f`,
        },
      ],
    },
  ],
};

/**
 * One tile of the features section. `visual` is what fills the grey panel on
 * top; every kind has a plain-text form for /orm.md.
 */
export type OrmFeatureVisual =
  | { kind: "graph"; caption: string }
  | { kind: "code"; files: OrmWorkflowFile[] }
  | {
      kind: "packages";
      caption: string;
      packages: { name: string; href: string; byPrisma?: boolean }[];
    }
  | {
      kind: "bars";
      label: string;
      note: string;
      rows: { name: string; value: number; ours?: boolean }[];
    }
  | {
      kind: "command";
      command: string;
      databases: { name: string; production?: boolean }[];
      note: string;
    };

export type OrmFeatureTile = {
  id: "agent" | "query" | "contract" | "extensions" | "speed" | "start";
  title: string;
  description: string;
  points: string[];
  visual: OrmFeatureVisual;
  /** A link under the points, where the tile has somewhere to go. */
  link?: { label: string; href: string };
};

/**
 * What's new in Prisma ORM 8 (2026-12-21), option A3 from the canvas: six
 * tiles, each a visual over a title, one sentence and three points. Copy and
 * code are from the launch post ("Prisma ORM 8 is here, and it's a big deal")
 * and the GA features list; code is cut down with "…" where the post has more,
 * never reworded. The caching middleware is left out: no cache claims.
 */
export const ormFeatures: {
  headline: string;
  bridge: string;
  link: { label: string; href: string };
  tiles: OrmFeatureTile[];
} = {
  headline: ORM_8_FEATURES_HEADLINE,
  bridge: ORM_8_FEATURES_BRIDGE,
  link: { label: "Read the announcement", href: ORM_8_ANNOUNCEMENT },
  tiles: [
    {
      id: "agent",
      title: "Safe to hand to your agent",
      description:
        "Your agent plans every migration, and Prisma checks each step before it touches your data.",
      points: [
        "A migration graph that branches and merges like Git",
        "Production refuses migrations that would lose data",
        "Built-in skills make your agent a Prisma expert",
      ],
      link: {
        label: "How the migration graph works",
        href: "/docs/orm/migrations/the-migration-graph",
      },
      // The post's example: production ran add_order, Bob's database ran
      // add_message, and both branches merged into main.
      visual: {
        kind: "graph",
        caption:
          "The migration graph after two branches merge. Production has run add_order, so it runs add_message_after_order to reach main. Bob's database has run add_message, so it runs add_order_after_message.",
      },
    },
    {
      id: "query",
      title: "A new way to query",
      description:
        "Chain methods to build any query, and load a relation several ways in one trip.",
      points: [
        "Polymorphic models and full-text search",
        "Your own query methods and fragments",
        "Row locking and a type-safe SQL builder",
      ],
      link: { label: "Read the query reference", href: "/docs/orm/reference/orm-client" },
      visual: {
        kind: "code",
        files: [
          {
            name: "index.ts",
            kind: "ts",
            code: `const seller = await User.where({ id: 1 })
  .include('listings', (listings) =>
    listings.combine({
      total: listings.count(),
      averagePrice: listings.avg('priceCents'),
    }),
  )
  .first();`,
          },
        ],
      },
    },
    {
      id: "contract",
      title: "More in your contract",
      description: "Describe it once, and TypeScript and PostgreSQL both hold your data to it.",
      points: [
        "Typed JSON fields",
        "Row-level security beside your models",
        "Check constraints and partial indexes",
      ],
      link: {
        label: "Write your contract",
        href: "/docs/orm/contract-authoring/the-data-contract",
      },
      visual: {
        kind: "code",
        files: [
          {
            name: "contract.prisma",
            kind: "prisma",
            code: `type Address {
  street String
  city   String
}

model User {
  address Address?
}`,
          },
          {
            name: "index.ts",
            kind: "ts",
            code: `user.address?.street
// string

user.address?.city
// string`,
          },
        ],
      },
    },
    {
      id: "extensions",
      title: "Extensions and middleware",
      description:
        "Install new data types, indexes and query operators from npm, typed end to end.",
      points: [
        "PostGIS, pgvector, citext and more",
        "Middleware on every query",
        "Write and publish your own",
      ],
      link: { label: "Browse the extensions", href: "/extensions" },
      // Packages from the extensions directory as the post lists it.
      visual: {
        kind: "packages",
        caption: "Extensions in the directory",
        packages: [
          { name: "@prisma/orm-extension-postgis", byPrisma: true, href: "/extensions/postgis" },
          { name: "@prisma/orm-extension-pgvector", byPrisma: true, href: "/extensions/pgvector" },
          { name: "prisma-orm-extension-citext", href: "/extensions/citext" },
          { name: "prisma-orm-extension-typed-json", href: "/extensions/typed-json" },
          { name: "@modelhub-solutions/prisma-orm-multitenancy", href: "/extensions/multitenancy" },
          { name: "@prisma/orm-sqlite", href: "/extensions/sqlite" },
          { name: "@prisma-idb/client-idb", href: "/extensions/indexeddb" },
        ],
      },
    },
    {
      id: "speed",
      title: "Faster and smaller",
      description:
        "52% more requests per second than Prisma 7, and 87% of the raw PostgreSQL driver.",
      points: ["99% of requests within 8.9 ms", "About 300 KB, 80% smaller", "100% TypeScript"],
      link: { label: "See the benchmark", href: "/blog/prisma-next-performance-benchmark" },
      // The post's June benchmark figures.
      visual: {
        kind: "bars",
        label: "Requests per second",
        note: "Higher is better",
        rows: [
          { name: "PostgreSQL driver", value: 14350 },
          { name: "Prisma ORM 8", value: 12500, ours: true },
          { name: "Prisma 7", value: 8300 },
        ],
      },
    },
    {
      id: "start",
      title: "Start or upgrade",
      description:
        "One command sets up a project for you and your agent, or upgrade a piece at a time.",
      points: [
        "PostgreSQL, ready for production",
        "Prisma 7 and 8 side by side",
        "Prisma 7 supported for 18 more months",
      ],
      link: {
        label: "Upgrade from Prisma 7",
        href: "/docs/guides/upgrade-prisma-orm/postgresql-incremental",
      },
      visual: {
        kind: "command",
        command: "npm create prisma@latest",
        databases: [
          { name: "PostgreSQL", production: true },
          { name: "MySQL" },
          { name: "MariaDB" },
          { name: "SQLite" },
          { name: "MongoDB" },
        ],
        note: "MySQL, MariaDB, SQLite and MongoDB in Early Access",
      },
    },
  ],
};
