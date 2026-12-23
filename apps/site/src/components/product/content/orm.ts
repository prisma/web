/**
 * The copy of /orm. The page (app/orm/page.tsx) and its Markdown version
 * (lib/markdown/orm.ts) both render from this file.
 */

export type OrmLink = { label: string; href: string };

const DOCS = "https://www.prisma.io/docs";
const ISSUES = "https://github.com/prisma/orm/issues";

export const ORM_PAGE_TITLE = "Prisma ORM | Type-Safe ORM for TypeScript and Node.js";
export const ORM_PAGE_DESCRIPTION =
  "Prisma ORM is a type-safe ORM for TypeScript and Node.js. Model your data, run migrations, and query your database, with guardrails for your AI agents.";

export const ORM_START_COMMAND = "npm create prisma@latest";

export const ormHero = {
  name: "Prisma ORM",
  headline: "Write models, not SQL",
  paragraphs: [
    "The declarative Prisma language turns your application's models and relationships into type-safe queries and migrations.",
    "Prisma and your agents handle the database. You build your app.",
  ],
  addToApp: {
    label: "Add it to your app",
    href: `${DOCS}/prisma-orm/add-to-existing-project/postgresql`,
  },
  proof: {
    text: "Free and open source.",
    label: "More than 780,000 public projects on GitHub use Prisma",
    href: "https://github.com/prisma/orm/network/dependents",
  },
  usedBefore: { label: "Used Prisma before? See what's new", href: "#whats-new" },
};

export const LANGUAGE_SWITCH = {
  app: "Models",
  database: "SQL",
};

/** Models and a query, then the migration and the statement they stand for in SQL. */
export const ormHeroCode = {
  models: `model User {
  id    Int    @id @default(autoincrement())
  email String @unique
  name  String
  posts Post[]
}

model Post {
  id        Int      @id @default(autoincrement())
  title     String
  createdAt DateTime @default(now())
  authorId  Int
  author    User     @relation(fields: [authorId], references: [id])
}`,
  query: `await User.where({ name: 'Alice' })
  .include('posts')
  .first();`,
  migration: `CREATE TABLE "public"."Post" (
  "authorId" int4 NOT NULL,
  "createdAt" timestamptz(3) DEFAULT (now()) NOT NULL,
  "id" SERIAL NOT NULL,
  "title" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."User" (
  "email" text NOT NULL,
  "id" SERIAL NOT NULL,
  "name" text NOT NULL,
  PRIMARY KEY ("id")
);
ALTER TABLE "public"."User"
ADD CONSTRAINT "User_email_key"
UNIQUE ("email");
CREATE INDEX "Post_authorId_idx_e47547ed"
ON "public"."Post" ("authorId");
ALTER TABLE "public"."Post"
ADD CONSTRAINT "Post_authorId_fkey"
FOREIGN KEY ("authorId")
REFERENCES "public"."User" ("id");`,
  statement: `SELECT
  "User"."email" AS "email",
  "User"."id" AS "id",
  "User"."name" AS "name",
  (SELECT coalesce(json_agg(json_build_object(
    'authorId', "posts__rows"."authorId",
    'createdAt', CAST("posts__rows"."createdAt" AS text),
    'id', "posts__rows"."id",
    'title', "posts__rows"."title"
  )), json_build_array()) AS "posts"
  FROM (SELECT
    "Post"."authorId" AS "authorId",
    "Post"."createdAt" AS "createdAt",
    "Post"."id" AS "id",
    "Post"."title" AS "title"
    FROM "public"."Post"
    WHERE "Post"."authorId" = "User"."id"
  ) AS "posts__rows") AS "posts"
FROM "public"."User"
WHERE "User"."name" = $1
LIMIT 1`,
  headings: {
    models: "Models",
    query: "Queries",
    migration: "Migrations",
    statement: "Statements",
  },
};

export const ormLanguage = {
  heading: "Speak the language of your app, not your database",
  contract: {
    file: "contract.prisma",
    text: `Your app's language is its models: users, posts, and how they relate. In Prisma, you write them once, in a central [data contract](https://www.prisma.io/docs/orm/contract-authoring/the-data-contract), in the declarative Prisma language.`,
    code: `model User {
  id       Int       @id @default(autoincrement())
  email    String    @unique
  name     String
  posts    Post[]
  comments Comment[]
}

model Post {
  id        Int       @id @default(autoincrement())
  title     String
  createdAt DateTime  @default(now())
  authorId  Int
  author    User      @relation(fields: [authorId], references: [id])
  comments  Comment[]
}

model Comment {
  id       Int    @id @default(autoincrement())
  body     String
  postId   Int
  post     Post   @relation(fields: [postId], references: [id])
  authorId Int
  author   User   @relation(fields: [authorId], references: [id])
}`,
  },
  query: {
    file: "posts.ts",
    text: "Then you query those same models in TypeScript, with full autocomplete and type checking, instead of writing SQL. Of course, if you need it, you can still reach for SQL directly, with the type-safe [SQL query builder](https://www.prisma.io/docs/orm/reference/sql-query-builder).",
    code: `await Post
  .orderBy((post) => post.createdAt.desc())
  .limit(10)
  .include('author')
  .include('comments', (comments) =>
    comments.count(),
  )
  .all();`,
    /** What the editor offers for .include(), from the contract. */
    autocomplete: [
      { name: "author", type: "User" },
      { name: "comments", type: "Comment[]" },
    ],
    sql: `SELECT
  "Post"."authorId" AS "authorId",
  "Post"."createdAt" AS "createdAt",
  "Post"."id" AS "id",
  "Post"."title" AS "title",
  (SELECT coalesce(json_agg(json_build_object(
    'email', "author__rows"."email",
    'id', "author__rows"."id",
    'name', "author__rows"."name"
  )), json_build_array()) AS "author"
  FROM (SELECT
    "User"."email" AS "email",
    "User"."id" AS "id",
    "User"."name" AS "name"
    FROM "public"."User"
    WHERE "User"."id" = "Post"."authorId"
  ) AS "author__rows") AS "author",
  (SELECT json_build_object('value', CAST(COUNT(*) AS text)) AS "comments"
  FROM "public"."Comment"
  WHERE "Comment"."postId" = "Post"."id") AS "comments"
FROM "public"."Post"
ORDER BY "Post"."createdAt" DESC
LIMIT 10`,
  },
  change: {
    file: "contract.prisma",
    text: "Keeping your database up to date is as easy as changing your contract. Rename a field, add a model or change a relationship, and Prisma migrates your database to match. If it can't tell whether you renamed a field or removed it, it asks.",
    code: `model Like {
  postId Int
  post   Post @relation(fields: [postId], references: [id])
  userId Int
  user   User @relation(fields: [userId], references: [id])

  @@id([postId, userId])
}`,
    sql: `CREATE TABLE "public"."Like" (
  "postId" int4 NOT NULL,
  "userId" int4 NOT NULL,
  PRIMARY KEY ("postId", "userId")
);
CREATE INDEX "Like_postId_idx_a7a72715" ON "public"."Like" ("postId");
CREATE INDEX "Like_userId_idx_a489d58a" ON "public"."Like" ("userId");
ALTER TABLE "public"."Like"
ADD CONSTRAINT "Like_postId_fkey"
FOREIGN KEY ("postId")
REFERENCES "public"."Post" ("id");
ALTER TABLE "public"."Like"
ADD CONSTRAINT "Like_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id");`,
  },
};

export const ormMerging = {
  heading: "Merge topic branches without breaking your migrations",
  body: [
    "With Prisma ORM, your team, and your agents in their worktrees, can merge quickly and reliably. Every migration records which version of your contract it starts from, so the [migration graph](https://www.prisma.io/docs/orm/migrations/the-migration-graph) can work out which ones your database needs, and in what order. If two branches don't fit together, Prisma catches it and gives you the tools to reconcile them, before anything reaches production.",
  ],
  database: "Production",
  /** The caption of each step of the picture. */
  steps: [
    "Production is up to date with main.",
    "Two branches change your models. One adds Like, and the other adds Message.",
    "The first branch merges into main, and production moves with it.",
    "Both branches have merged, and production is up to date again.",
  ],
  promise: {
    first: "No more out-of-order SQL migration files.",
    second: "In fact, no more SQL migration files at all.",
    instead: "You merge your changes, and Prisma figures out what your database needs next.",
    files: [
      "0014_add_like.sql",
      "0012_add_tag.sql",
      "0015_add_bio.sql",
      "0013_add_pin.sql",
      "0014_message.sql",
      "0011_views.sql",
      "0016_fix.sql",
      "0013_drafts.sql",
      "0017_fix_2.sql",
    ],
  },
};

/** What the agents are asked for, in turn, the migration that each makes, and what Prisma may catch. */
const AGENT_TASKS: { title: string; migration: string; mistake: "field" | "type" | "loss" }[] = [
  { title: "Let readers like a post", migration: "add_like", mistake: "type" },
  { title: "Tag posts by topic", migration: "add_tag", mistake: "field" },
  { title: "Stop duplicate likes", migration: "unique_like", mistake: "loss" },
  { title: "Follow an author", migration: "add_follow", mistake: "type" },
  { title: "Reply to a comment", migration: "add_reply", mistake: "field" },
  { title: "Speed up search", migration: "index_title", mistake: "field" },
  { title: "Add author bios", migration: "add_bio", mistake: "type" },
  { title: "Pin a post", migration: "add_pin", mistake: "field" },
  { title: "Report a comment", migration: "add_report", mistake: "type" },
  { title: "Save posts for later", migration: "add_bookmark", mistake: "field" },
  { title: "Fix missing authors", migration: "fix_author", mistake: "loss" },
  { title: "Count views", migration: "add_views", mistake: "type" },
  { title: "Write a draft", migration: "add_draft", mistake: "type" },
  { title: "Speed up the feed", migration: "index_feed", mistake: "field" },
  { title: "Invite an editor", migration: "add_editor", mistake: "field" },
  { title: "Mention a reader", migration: "add_mention", mistake: "type" },
];

export const ormAgents = {
  heading: "Leave the database to your agents, and build your app",
  lead: "Put as many agents to work as you like. Prisma brings their work together, and catches their mistakes before they reach your database.",
  points: [
    {
      id: "parallel",
      title: "They work in parallel",
      body: "The CLI plans and runs every migration, with the same result every time. The migration graph joins up their work, and gives each database what it needs.",
    },
    {
      id: "caught",
      title: "Every query and migration is verified",
      body: "TypeScript checks each query against your contract. The migration system checks your database before and after every change.",
    },
    {
      id: "fixed",
      title: "They fix their own mistakes",
      body: "When a check fails, the agent knows within seconds. A structured error tells it what's wrong, and how to fix it.",
    },
  ],
  skills:
    "New projects come with [skills](https://www.prisma.io/docs/ai/tools/skills#available-skills-for-prisma-8), so your agents are Prisma experts from day one.",
  picture:
    "Many agents work at the same time, each on its own task, and merge whenever they finish. When Prisma catches a mistake, the agent fixes it. Every migration joins one graph. Staging and production each find their own way through it, and they're in sync when they reach the same contract.",
  titles: { agents: "Agents", graph: "Migration graph" },
  databases: { production: "Production", staging: "Staging", synced: "In sync" },
  statuses: {
    working: "Working",
    fixing: "Fixing it",
    ready: "Ready to merge",
    merged: "Merged",
  },
  mistakes: {
    field: "Prisma caught a wrong field",
    type: "Prisma caught a wrong type",
    loss: "Prisma prevented data loss",
  },
  tasks: AGENT_TASKS,
};

export type OrmExtension = {
  /** In the directory at /extensions, or, with an href, somewhere else. */
  slug: string;
  name: string;
  does: string;
  by: string;
  href?: string;
};

export const ormExtensions = {
  heading: "Browse and install extensions to add new functionality",
  body: "When your app needs something that isn't built into Prisma, install an extension. Choose from vector search with pgvector, geospatial queries with PostGIS, caching, and lots more, or [create your own](https://www.prisma.io/docs/orm/extensions#publish-your-own-extension).",
  independence:
    "We build our own extensions with the same tools you get. Prisma ORM is open to everyone, and we've [committed to keeping it independent](https://www.prisma.io/blog/prisma-orm-manifesto-2026).",
  /** PostGIS, from a real run: install it, use it in a model, and query it. */
  example: {
    command: "npm install @prisma/orm-extension-postgis",
    model: {
      file: "contract.prisma",
      code: `extension postgis {}

model Post {
  id       Int    @id @default(autoincrement())
  title    String
  location postgis.Geometry(4326)
}`,
      added: [0, 5],
    },
    query: {
      file: "nearby.ts",
      code: `await Post
  .where((post) =>
    post.location
      .stDwithinMeters(here, 5000),
  )
  .all();`,
      added: [2, 3],
    },
  },
  link: { label: "Browse the extensions", href: "/extensions" },
  /** The most impressive first. */
  cards: [
    {
      slug: "cipherstash",
      name: "CipherStash",
      does: "Encrypt sensitive fields, and still search them.",
      by: "CipherStash",
      href: "https://cipherstash.com/docs/integrations/prisma",
    },
    {
      slug: "pgvector",
      name: "pgvector",
      does: "Find content with a similar meaning.",
      by: "Prisma",
    },
    {
      slug: "postgis",
      name: "PostGIS",
      does: "Store places, and search by distance.",
      by: "Prisma",
    },
    {
      slug: "indexeddb",
      name: "IndexedDB",
      does: "Use Prisma with a database in the browser.",
      by: "Yash Kolekar",
    },
    {
      slug: "supabase",
      name: "Supabase",
      does: "Query Supabase's auth and storage tables, with row-level security.",
      by: "Prisma",
    },
    {
      slug: "multitenancy",
      name: "Multitenancy",
      does: "Keep each customer's data apart.",
      by: "ModelHub Solutions",
    },
    {
      slug: "middleware-cache",
      name: "Cache",
      does: "Skip queries you've just run.",
      by: "Prisma",
    },
    {
      slug: "zod-json",
      name: "Zod JSON",
      does: "Type and check JSON fields with a Zod schema.",
      by: "Omar Dulaimi",
    },
    {
      slug: "arktype-json",
      name: "ArkType JSON",
      does: "Type and check JSON fields with an ArkType schema.",
      by: "Prisma",
    },
    {
      slug: "typed-json",
      name: "Typed JSON",
      does: "Give JSON fields a type, without a validator.",
      by: "Omar Dulaimi",
    },
    {
      slug: "citext",
      name: "citext",
      does: "Text that ignores upper and lower case.",
      by: "Myles Carrick",
    },
  ] as OrmExtension[],
};

export type OrmSupportStatus = "ready" | "early-access";

export const ORM_SUPPORT_LABELS: Record<OrmSupportStatus, string> = {
  ready: "Ready for production",
  "early-access": "Early Access",
};

export const ormSupport = {
  heading: "Database support",
  link: { label: "What Early Access means", href: `${DOCS}/orm/supported-databases` },
  databases: [
    { name: "PostgreSQL", icon: "postgresql", status: "ready" },
    { name: "MySQL", icon: "mysqlsimple", status: "early-access" },
    { name: "MariaDB", icon: "mariadb", status: "early-access" },
    { name: "SQLite", icon: "sqlite", status: "early-access" },
    { name: "MongoDB", icon: "mongodbsimple", status: "early-access" },
  ] as { name: string; icon: string; status: OrmSupportStatus }[],
};

/** The launch post's figures. */
export const ormSpeed = {
  heading: "Speed and size",
  ours: "Prisma ORM\u00a08",
  charts: [
    {
      title: "Requests per second",
      bars: [
        { name: "PostgreSQL driver", value: 14579, label: "14,579" },
        { name: "Prisma ORM\u00a08", value: 13336, label: "13,336" },
        { name: "Prisma\u00a07", value: 9393, label: "9,393" },
      ],
    },
    {
      title: "Size, compressed",
      bars: [
        { name: "Prisma ORM\u00a08", value: 270, label: "270 KB" },
        { name: "Prisma\u00a07", value: 1300, label: "1.3 MB" },
      ],
    },
  ],
  note: "A mix of requests on PostgreSQL. Prisma ORM\u00a08 ran prepared queries built with its SQL query builder, and Prisma\u00a07 used client methods such as findMany.",
  link: {
    label: "How we measured it",
    href: "/blog/prisma-orm-8#42-faster-80-smaller-100-typescript",
  },
};

export const ormHosting = {
  heading: "When you're ready, deploy to Prisma Compute and Prisma Postgres",
  body: "Your app needs a database and somewhere to run. [Prisma Postgres](/postgres) and [Prisma Compute](/compute) give you both. Start on the [free tier](/pricing), without a credit card.",
  start: { label: "Get started free", href: "https://console.prisma.io/sign-up" },
  elsewhere: `Already have a host? [Prisma ORM works with it too.](https://www.prisma.io/docs/guides)`,
  products: [
    {
      id: "compute",
      name: "Prisma Compute",
      href: "/compute",
      does: "Runs your app",
      free: [{ amount: "1 million", what: "requests a month, free" }],
    },
    {
      id: "postgres",
      name: "Prisma Postgres",
      href: "/postgres",
      does: "Hosts your database",
      free: [
        { amount: "50", what: "databases, free" },
        { amount: "2 GB", what: "of storage, free" },
      ],
    },
  ],
};

export const ormWhatsNew = {
  heading: "New in Prisma ORM\u00a08: the features you've always wanted",
  intro: "The migration graph and extensions are both new in this version. So are these.",
  wanted: {
    title: "You asked for",
    items: [
      { name: "Typed JSON fields", votes: 799, href: `${ISSUES}/3219` },
      { name: "PostGIS", votes: 669, href: `${ISSUES}/2789` },
      { name: "Polymorphic models", votes: 462, href: `${ISSUES}/2505` },
      { name: "Distinct counts", votes: 313, href: `${ISSUES}/4228` },
      { name: "pgvector", votes: 242, href: `${ISSUES}/18442` },
      { name: "Migrations in TypeScript", votes: 214, href: `${ISSUES}/4688` },
      { name: "Several totals at once", votes: 205, href: `${ISSUES}/15423` },
    ],
  },
  added: {
    title: "And some you never thought to ask for",
    items: [
      { id: "query", name: "Everything a page needs, in one query" },
      { id: "sql", name: "A type-safe SQL query builder" },
      { id: "skills", name: "Skills that make your agent an expert" },
      { id: "policy", name: "Protection for your production data" },
      { id: "create", name: "Tools to create your own extensions" },
      { id: "middleware", name: "Middleware that changes how queries run" },
      { id: "errors", name: "Errors your agent can act on" },
    ],
  },
  upgrade: { label: "Upgrade to Prisma ORM 8", href: `${DOCS}/guides/upgrade-prisma-orm` },
  allWanted: {
    label: "See all 330 issues we resolved",
    href: "/blog/prisma-orm-8-closes-330-most-requested-issues",
  },
  allNew: { label: "Read about everything new", href: "/blog/prisma-orm-8" },
};

/** Answers use the inline markup in lib/faq-answer.tsx: links and code only. */
export const ormQuestions = {
  heading: "Questions",
  items: [
    {
      question: "Why use an ORM if my agent can write SQL?",
      answer:
        "Because your agent needs to know when it's wrong. Prisma checks its queries against your contract before they run, and plans and checks its migrations, so it doesn't have to invent its own checks every time.",
    },
    {
      question: "Can I trust my agent with my production database?",
      answer:
        "Yes, once you've told Prisma to [refuse any migration that would lose data](https://www.prisma.io/docs/orm/migrations/database-policies). It can't judge SQL that your agent writes itself, and an agent with full access could change the setting.",
    },
    {
      question: "How is it different from a query builder?",
      answer:
        "With a query builder, you write SQL in TypeScript. With Prisma ORM, you query your models, and Prisma writes the SQL. And a query builder's checks stop at your code. Prisma checks the whole way, from your query to your production database. [See the comparisons](/compare)",
    },
    {
      question: "Is moving from Prisma 7 hard?",
      answer:
        "You can take it a piece at a time. On PostgreSQL, both versions run side by side in the same app. Your queries do change, and the [upgrade guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm) shows you how.",
    },
  ],
};

export const ormStart = {
  heading: { first: "Go build", second: "your app" },
  body: "Prisma and your agents will handle the database.",
  command: ORM_START_COMMAND,
  prompt: {
    label: "Copy a prompt for your agent",
    copied: "Copied. Paste it to your agent",
    text: `Create a new app with Prisma ORM 8. Run "${ORM_START_COMMAND} -- my-app --yes --no-deploy", and read the Prisma skills that it installs. Then ask me what I want to build.`,
  },
  primary: { label: "Start a new project", href: `${DOCS}/prisma-orm/quickstart/postgresql` },
};
