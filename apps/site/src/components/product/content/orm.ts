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

export const ORM_START_COMMAND = "npm create prisma@latest -- --no-deploy";

export const ormHero = {
  name: "Prisma ORM",
  headline: "Write models, not SQL",
  subheadline: "Turn your models into type-safe queries and migrations, for you and your agents.",
  addToApp: {
    label: "Add it to your app",
    href: `${DOCS}/prisma-orm/add-to-existing-project/postgresql`,
  },
  facts: ["Ready for production on PostgreSQL, from any provider", "Free and open source"],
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
  id       Int    @id @default(autoincrement())
  title    String
  authorId Int
  author   User   @relation(fields: [authorId], references: [id])
}`,
  query: `await User.where({ name: 'Alice' })
  .include('posts')
  .first();`,
  migration: `CREATE TABLE "public"."Post" (
  "authorId" int4 NOT NULL,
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
    'id', "posts__rows"."id",
    'title', "posts__rows"."title"
  )), json_build_array()) AS "posts"
  FROM (SELECT
    "Post"."authorId" AS "authorId",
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

export const ormModels = {
  heading: "Speak the language of your app, not your database",
  body: "Hundreds of thousands of developers love the Prisma schema language, because it's so easy to read, reason about and change. It's concise and declarative: you say what your models are and how they relate, and nothing else gets in the way.",
  proof: {
    label: "Used in more than 780,000 public projects on GitHub",
    href: "https://github.com/prisma/orm/network/dependents",
  },
  contract:
    "Your models are also your Data Contract: TypeScript checks your queries against them, and Prisma checks that your database matches.",
  link: {
    label: "Learn about the Data Contract",
    href: `${DOCS}/orm/contract-authoring/the-data-contract`,
  },
  /** The video types these lines in order. `added` lines arrive last, as a change. */
  lines: [
    { code: "model User {", says: "Your app has users." },
    { code: "  name  String", says: "Every user has a name." },
    { code: "  posts Post[]", says: "A user writes posts." },
    { code: "}" },
    { code: "" },
    { code: "model Post {", says: "Your app has posts." },
    { code: "  title    String", says: "Every post has a title." },
    { code: "  subtitle String?", says: "A post can have a subtitle.", added: true },
    { code: "  author   User @relation(…)", says: "Every post has an author." },
    { code: "}" },
  ] as { code: string; says?: string; added?: boolean }[],
};

export const ormQueries = {
  heading: "Query your models and relationships, not tables and joins",
  intro:
    "Your app has posts, authors and comments, so that's what you ask for. Here are the latest posts, each with its author and a comment count:",
  code: {
    app: `const posts = await Post
  .orderBy((post) => post.createdAt.desc())
  .limit(10)
  .include('author')
  .include('comments', (comments) =>
    comments.count(),
  )
  .all();

posts[0].author.name; // string
posts[0].comments; // number`,
    database: `SELECT
  "Post"."authorId" AS "authorId",
  "Post"."createdAt" AS "createdAt",
  "Post"."id" AS "id",
  "Post"."subtitle" AS "subtitle",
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
  body: "You get posts, each with its author, and no rows to put back together. Prisma fetches it all in one query, and TypeScript knows exactly what comes back.",
  escape: {
    text: "When the ORM can't express a query, or you need to tune one by hand, drop down to the type-safe [SQL query builder](https://www.prisma.io/docs/orm/reference/sql-query-builder), or write [raw SQL](https://www.prisma.io/docs/orm/reference/raw-queries).",
  },
  link: { label: "See what queries can do", href: `${DOCS}/orm/reference/orm-client` },
};

export const ormDatabase = {
  heading: "Change your models, and Prisma updates your database",
  intro: "Say you want to add likes to your posts. That's one new model:",
  code: {
    app: `model Like {
  post Post @relation(…)
  user User @relation(…)
  // …
}`,
    database: `CREATE TABLE "public"."Like" (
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
  plan: "Add a Like table, linked to Post and User",
  tables: [
    { name: "User", columns: ["id", "name", "email"] },
    { name: "Post", columns: ["id", "title", "subtitle", "createdAt", "authorId → User"] },
    { name: "Comment", columns: ["id", "body", "postId → Post", "authorId → User"] },
    { name: "Like", columns: ["postId → Post", "userId → User"], added: true },
  ] as { name: string; columns: string[]; added?: boolean }[],
  body: "Prisma works out the rest. Your database gets a table for the likes, linked to your posts and your users, and you see every step before anything changes.",
  safety:
    "If a change would lose data, Prisma asks you first, so a field you've only renamed doesn't get deleted by mistake.",
  link: {
    label: "See how it works, step by step",
    href: `${DOCS}/orm/migrations/how-migrations-work`,
  },
};

export const ormMerging = {
  heading: "Merge topic branches without breaking your migrations",
  body: [
    "Your teammates and your agents are changing the models too, each on their own branch. One branch adds likes, another adds messages, and when they merge, two databases need different things.",
    "Prisma works from the migration graph, a map of every version of your models. After a merge, you plan one step from each branch, and every database takes its own path. The graph also covers the cases where a folder of SQL files lets you down:",
  ],
  cases: [
    {
      title: "One branch renames a field, and another still uses the old name.",
      body: "Prisma points it out before anything runs.",
    },
    {
      title: "An old branch left a migration behind.",
      body: "Production doesn't need it, so Prisma doesn't run it.",
    },
  ],
  link: {
    label: "Explore the migration graph",
    href: `${DOCS}/orm/migrations/the-migration-graph`,
  },
  paths: [
    {
      id: "production",
      database: "Production",
      summary: "Production already has the likes, so it only gets the messages.",
    },
    {
      id: "teammate",
      database: "Your teammate's database",
      summary: "Your teammate's database already has the messages, so it only gets the likes.",
    },
  ],
};

export const ormAgents = {
  heading: "Leave the database to your agents, and build your app",
  intro:
    "We designed Prisma ORM for your agents as much as for you. Put several to work at once, each on its own branch. You can't check every line they write, so your tools have to.",
  agents: [
    {
      branch: "saved-posts",
      prompt: "Let readers save a post for later.",
      code: `model SavedPost {
  post   Post @relation(…)
  reader User @relation(…)
  // …
}`,
    },
    {
      branch: "pinned-posts",
      prompt: "Let authors pin a post to the top of their page.",
      code: `model Post {
  // …
  pinned Boolean @default(false)
}`,
    },
    {
      branch: "tags",
      prompt: "Let authors tag their posts.",
      code: `model Tag {
  name String
  post Post @relation(…)
  // …
}`,
    },
  ],
  steps: ["Migrations planned", "Database checked before and after"],
  destination: "Production",
  points: {
    work: {
      title: "Prisma does the database work for them.",
      body: "Your agents change the models. Prisma writes the migrations, decides what to run and in what order, and checks the database before and after each one. The same command gives the same result every time, so your agents don't have to improvise.",
    },
    safety: {
      title: "You can block migrations that would lose data.",
      body: "In production, you can [make Prisma refuse them outright](https://www.prisma.io/docs/orm/migrations/database-policies). The setting is stored in the database itself, so Prisma refuses even when an agent mistakes production for a test database:",
      terminal: `$ npx prisma db migrate

✘ This database's data protection policy forbids data loss
  … Drop column "subtitle" from "Post" …`,
      link: { label: "See how to keep production safe", href: "#production-safety" },
    },
    feedback: {
      title: "Mistakes show up straight away.",
      body: "If a query doesn't fit your models, TypeScript tells the agent before the code runs:",
      code: "await Post.where((post) =>\n  post.publishedAt.isNull(),\n).all();",
      wrong: "publishedAt",
      error: "Property 'publishedAt' does not exist",
    },
    skills: {
      title: "Your agents are Prisma experts from day one.",
      body: "New projects come with [skills](https://www.prisma.io/docs/ai/tools/skills#available-skills-for-prisma-8) for Prisma ORM 8, and one command adds them to an app you already have. Your agents can ask Prisma which migrations exist and which version production should be on, instead of piecing it together from SQL files.",
    },
  },
};

export const ormExtensions = {
  heading: "Browse and install extensions to add new functionality",
  intro:
    "Prisma ORM doesn't stop at what's built in. Extensions add data types, queries and behaviour.",
  /** Slugs in @prisma-docs/ui/data/extensions, in the order shown, and what each lets you do. */
  featured: [
    { slug: "pgvector", does: "Find posts with a similar meaning." },
    { slug: "postgis", does: "Store places, and search by distance." },
    { slug: "zod-json", does: "Give your JSON fields a type, with a Zod schema." },
    { slug: "middleware-cache", does: "Skip queries you've just run." },
    { slug: "indexeddb", does: "Keep a database in the browser, described in a Prisma schema." },
    { slug: "multitenancy", does: "Keep each customer's data apart." },
  ],
  example: {
    text: "For example, install [PostGIS](https://www.prisma.io/docs/orm/extensions/postgis), and you can find the posts within 5 km of you:",
    code: "await Post.where((post) =>\n  post.location\n    .distanceSphere(here)\n    .lt(5000),\n).all();",
  },
  link: { label: "Browse the extensions", href: "/extensions" },
};

export const ormFramework = {
  diagram: {
    core: "Prisma ORM core",
    parts: [
      { name: "PostgreSQL", by: "By Prisma" },
      { name: "pgvector", by: "By Prisma" },
      { name: "IndexedDB", by: "By the community" },
      { name: "CipherStash", by: "By the community" },
    ],
  },
  heading: "Prisma ORM is an open framework. The community builds on it, and we look after it.",
  body: [
    "Everything on top of the core is an extension, including our own support for PostgreSQL. The community has the same tools we do, and has already used them to add [IndexedDB](https://github.com/prisma-idb/prisma-idb) support and [CipherStash](https://cipherstash.com/docs/integrations/prisma)'s searchable encryption.",
    "Our job is to keep the framework stable and documented, and to help the people who build on it. Our own products get the same access as everyone else's, and no more.",
  ],
  links: [
    { label: "Build an extension", href: `${DOCS}/orm/extensions#publish-your-own` },
    {
      label: "Write middleware",
      href: `${DOCS}/orm/middleware/authoring-custom-middleware`,
    },
    { label: "Read the Prisma ORM Manifesto", href: "/blog/prisma-orm-manifesto-2026" },
  ],
};

export type OrmSupportStatus = "ready" | "early-access" | "best-effort" | "soon";

export const ORM_SUPPORT_LABELS: Record<OrmSupportStatus, string> = {
  ready: "Ready for production",
  "early-access": "Early Access",
  "best-effort": "Best effort",
  soon: "Coming soon",
};

export const ormSupport = {
  heading: "Ready for production on PostgreSQL, wherever you run it",
  intro:
    "Will Prisma ORM 8 work with what you have? If you're on PostgreSQL 15 or newer, yes, with any provider and on any host. And there are guides for the frameworks people use most.",
  databases: [
    { name: "PostgreSQL", note: "15 or newer", status: "ready" },
    { name: "MySQL", status: "early-access" },
    { name: "MariaDB", status: "early-access" },
    { name: "SQLite", status: "early-access" },
    { name: "MongoDB", status: "early-access" },
    { name: "SQL Server", status: "soon" },
  ] as { name: string; note?: string; status: OrmSupportStatus }[],
  runtimes: [
    { name: "Node.js", note: "22, 24 and 26", status: "ready" },
    { name: "Bun", note: "1.3 or newer", status: "best-effort" },
  ] as { name: string; note?: string; status: OrmSupportStatus }[],
  statusLink: {
    label: "Supported databases, and what Early Access means",
    href: `${DOCS}/orm/supported-databases`,
  },
  guides: [
    {
      title: "PostgreSQL providers",
      names: [
        { name: "Supabase" },
        { name: "Neon" },
        { name: "Railway" },
        { name: "Render" },
        { name: "AWS RDS" },
        { name: "Google Cloud SQL" },
        { name: "Prisma Postgres", href: `/postgres` },
      ],
    },
    {
      title: "Frameworks",
      names: [
        { name: "Next.js", href: `${DOCS}/guides/frameworks/nextjs` },
        { name: "NestJS", href: `${DOCS}/guides/frameworks/nestjs` },
        { name: "Hono", href: `${DOCS}/guides/frameworks/hono` },
        { name: "Express", href: `${DOCS}/guides/frameworks/express` },
        { name: "Nuxt", href: `${DOCS}/guides/frameworks/nuxt` },
        { name: "SvelteKit", href: `${DOCS}/guides/frameworks/sveltekit` },
        { name: "Astro", href: `${DOCS}/guides/frameworks/astro` },
        { name: "TanStack Start", href: `${DOCS}/guides/frameworks/tanstack-start` },
        { name: "React Router", href: `${DOCS}/guides/frameworks/react-router-7` },
        { name: "Remix 3", href: `${DOCS}/guides/frameworks/remix` },
        { name: "SolidStart", href: `${DOCS}/guides/frameworks/solid-start` },
        { name: "Elysia", href: `${DOCS}/guides/frameworks/elysia` },
        { name: "Nitro", href: `${DOCS}/guides/frameworks/nitro` },
        { name: "Vike", href: `${DOCS}/guides/frameworks/vike` },
      ],
    },
    {
      title: "Hosts",
      names: [
        { name: "Vercel", href: `${DOCS}/guides/deployment/vercel` },
        { name: "Cloudflare Workers", href: `${DOCS}/guides/deployment/cloudflare-workers` },
        { name: "Sevalla", href: `${DOCS}/guides/deployment/sevalla` },
        { name: "Docker", href: `${DOCS}/guides/deployment/docker` },
        { name: "Prisma Compute", href: `/compute` },
      ],
    },
  ] as { title: string; names: { name: string; href?: string }[] }[],
  guidesLink: { label: "Find your guide", href: `${DOCS}/guides` },
  existing: {
    title: "Already have a database?",
    body: "Prisma reads its tables and writes the models for you, and your data stays where it is.",
    link: {
      label: "Add Prisma ORM to your database",
      href: `${DOCS}/prisma-orm/add-to-existing-project/postgresql`,
    },
  },
  size: "About 270 KB, and 100% TypeScript.",
  sizeLink: { label: "See the benchmarks", href: "https://benchmarks.prisma.io" },
};

export const ormHosting = {
  heading: "When you're ready, deploy to Prisma Compute and Prisma Postgres",
  intro:
    "Your app needs a database, and somewhere to run. You can start on the free tier without a credit card.",
  products: [
    {
      id: "compute",
      name: "Prisma Compute",
      href: "/compute",
      does: "Runs your app, and scales to zero when nobody's using it.",
      free: [{ amount: "1 million", what: "requests a month" }],
    },
    {
      id: "postgres",
      name: "Prisma Postgres",
      href: "/postgres",
      does: "Hosts your database, with connection pooling built in.",
      free: [
        { amount: "50", what: "databases" },
        { amount: "2 GB", what: "of storage" },
        { amount: "200,000", what: "operations a month" },
      ],
    },
  ],
  link: { label: "See what's free", href: "/pricing" },
  elsewhere: {
    text: "Already have a host?",
    label: "Prisma ORM works with it too",
    href: `${DOCS}/guides`,
  },
};

export const ormWhatsNew = {
  heading:
    "Prisma ORM 8 has the features you've wanted for years, and some you never thought to ask for",
  wanted: {
    title: "Wanted for years",
    items: [
      { name: "Typed JSON fields", votes: 799, href: `${ISSUES}/3219` },
      { name: "PostGIS", votes: 669, href: `${ISSUES}/2789` },
      { name: "Polymorphic models", votes: 462, href: `${ISSUES}/2505` },
      { name: "pgvector", votes: 242, href: `${ISSUES}/18442` },
      { name: "Migrations in TypeScript", votes: 214, href: `${ISSUES}/4688` },
    ],
  },
  added: {
    title: "New in Prisma ORM 8",
    items: [
      "A migration graph, so merging branches doesn't break your migrations",
      "Extensions you can install, or build",
      "A type-safe SQL query builder",
      "Skills that make your agent a Prisma expert",
      "A setting that stops migrations from losing production data",
    ],
  },
  links: [
    { label: "Read what's new", href: "/blog/prisma-orm-8" },
    {
      label: "See all 330 issues we resolved",
      href: "/blog/prisma-orm-8-closes-330-most-requested-issues",
    },
    { label: "Find your upgrade guide", href: `${DOCS}/guides/upgrade-prisma-orm` },
  ],
};

/** Answers use the inline markup in lib/faq-answer.tsx: links and code only. */
export const ormQuestions = {
  heading: "Questions",
  items: [
    {
      question: "Why use an ORM if my agent can write SQL?",
      answer:
        "Because somebody has to check it, and you can't read every line. With Prisma ORM, much of the checking is done for you. Queries have to fit your models before the code runs. A command plans the migrations, and checks the database before and after each one. And production can refuse any migration that would lose data.",
    },
    {
      id: "production-safety",
      question: "Can I trust my agent with my production database?",
      answer:
        "Yes, for the migrations Prisma runs, once you've set production to block any that would lose data. After that, Prisma won't run one, even if your agent approves it. Changing the setting takes an explicit flag, so keep that decision for yourself. Prisma can't judge SQL your agent writes itself, so review that. [See what the setting covers](https://www.prisma.io/docs/orm/migrations/database-policies)",
    },
    {
      question: "How is it different from a query builder?",
      answer:
        "With a query builder, you write SQL in TypeScript. With Prisma ORM, you query your models, and Prisma writes the SQL. It looks after changes to your database, too: you change your models, and Prisma plans the migration. When two branches both change them, Prisma plans the way forward from each one. [See the comparisons](/compare)",
    },
    {
      question: "Will upgrades break my code?",
      answer:
        "Not within a major version, apart from rare cases such as security fixes. Databases in Early Access are the exception: any release can change those. [Read the policy](https://www.prisma.io/docs/versioning-and-support)",
    },
    {
      question: "Is it free?",
      answer: "Yes. Prisma ORM is free and open source, under the Apache 2.0 license.",
    },
  ] as { id?: string; question: string; answer: string }[],
};

export const ormStart = {
  heading: "Try Prisma ORM 8 today",
  body: "One command gives you a new project, set up for you and your agent:",
  command: ORM_START_COMMAND,
  needs: "You need Node.js 22, 24 or 26, and a PostgreSQL database.",
  database: {
    label: "No database yet? Get one in a minute",
    href: `${DOCS}/prisma-orm/local-database`,
  },
  primary: { label: "Start a new project", href: `${DOCS}/prisma-orm/quickstart/postgresql` },
  links: [
    { label: "Add it to your app", href: `${DOCS}/prisma-orm/add-to-existing-project/postgresql` },
    { label: "Upgrade from Prisma 6 or 7", href: `${DOCS}/guides/upgrade-prisma-orm` },
  ],
};
