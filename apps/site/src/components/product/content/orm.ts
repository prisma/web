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
  text: "Prisma lets you and your agents write your app with models and relations, like users and their posts. You define your models in the easy-to-read Prisma language, and query them in TypeScript. Prisma writes the SQL so you don't have to, and migrates your database when your models change.",
  thesis: "Go build your app. Let Prisma handle the database.",
  addToApp: {
    label: "Add it to your app",
    href: `${DOCS}/prisma-orm/add-to-existing-project/postgresql`,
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
    migration: "SQL for your tables",
    statement: "SQL for your query",
  },
};

export const ormLanguage = {
  heading: "Speak the language of your app, not your database",
  contract: {
    file: "contract.prisma",
    opening:
      "Prisma lets you write your code the way you'd talk about your app: users, posts and comments, not tables and joins. A `User` has posts, and a `Post` has an author. So the code your agent writes isn't SQL. It's models and function calls that read a lot like what you asked for.",
    prompt: "Make me a blog app",
    reply: "Sure, here's a simple data contract with users, posts and comments.",
    text: "Your [data contract](https://www.prisma.io/docs/orm/contract-authoring/the-data-contract) is where your models live. It's written in the Prisma schema language, which is easy for you and your agent to read and write.",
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
    prompt: "Make the home page show the ten newest posts, with their authors and comment counts",
    reply: "Done. The home page now runs this query.",
    sqlHeading: "Prisma writes the SQL",
    text: "Queries are type-checked against your data contract, so your agent can check its own work before you see it. Prisma turns them into SQL, the language of your database, so you and your agent can keep talking about models and their relations.",
    code: `await Post
  .orderBy((post) => post.createdAt.desc())
  .limit(10)
  .include('author')
  .include('comments', (comments) =>
    comments.count(),
  )
  .all();`,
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
    prompt: "Add a like button to every post",
    reply: "Sure. First I'll add a model to store the likes.",
    sqlHeading: "Prisma runs the SQL",
    text: "When your app changes, just update your contract. The Prisma CLI deterministically generates the migration that brings your database up to date, and checks that it worked. So your agent can rely on Prisma to write the migrations, instead of using its own judgement.",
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

export type MergingOperation = {
  kind: "branch" | "migration" | "merge" | "deploy";
  does: string;
  name: string;
  into?: string;
  note?: string;
};

export const ormMerging = {
  heading: "Merge topic branches without breaking your migrations",
  lead: "Prisma does for your schema what git does for your code.",
  body: "When two developers work on separate branches, and each one changes your models, Prisma knows [which migrations to run](https://www.prisma.io/docs/orm/migrations/the-migration-graph) and which can be ignored.",
  story:
    "Alice adds `Like` on her topic branch, merges it into main and deploys. Meanwhile, Bob adds `Message` on his own. Before he merges, he brings in Alice's change and asks Prisma for one more migration, `bob_merge`, which adds `Message` to a database that already has `Like`. Now main has both sets of changes, and three new migrations. When Bob deploys, Prisma runs only `bob_merge`, and ignores `add_message`, because production doesn't need it. Prisma navigates the shared history of your database the way git navigates the shared history of your code.",
  database: "Production",
  start: "Production is up to date with main.",
  /** What happens in the picture, in order. The title explains it, and the operation joins the list. */
  steps: [
    {
      title: "Alice starts a topic branch.",
      operation: { kind: "branch", does: "New branch", name: "alice/add_likes" },
    },
    {
      title: "Alice adds `Like` on her branch.",
      operation: { kind: "migration", does: "New migration", name: "add_like" },
    },
    {
      title: "Bob starts his own topic branch.",
      operation: { kind: "branch", does: "New branch", name: "bob/add_messages" },
    },
    {
      title: "Bob adds `Message` on his branch.",
      operation: { kind: "migration", does: "New migration", name: "add_message" },
    },
    {
      title: "Alice merges her branch into main.",
      operation: { kind: "merge", does: "Merge", name: "alice/add_likes", into: "into main" },
    },
    {
      title: "Alice deploys main.",
      operation: {
        kind: "deploy",
        does: "Deploy",
        name: "main",
        into: "to production",
        note: "Runs add_like",
      },
    },
    {
      title: "Bob brings main into his branch. Now it has both models.",
      operation: { kind: "merge", does: "Merge", name: "main", into: "into bob/add_messages" },
    },
    {
      title: "Production has `Like`. Bob asks Prisma for a migration that adds `Message`.",
      operation: { kind: "migration", does: "New migration", name: "bob_merge" },
    },
    {
      title: "Bob merges his branch. Now main has both changes too.",
      operation: { kind: "merge", does: "Merge", name: "bob/add_messages", into: "into main" },
    },
    {
      title: "Bob deploys main. Prisma runs `bob_merge`, and ignores `add_message`.",
      operation: {
        kind: "deploy",
        does: "Deploy",
        name: "main",
        into: "to production",
        note: "Runs bob_merge",
      },
    },
  ] as { title: string; operation: MergingOperation }[],
  promise: {
    first: "No more out-of-order SQL migration files.",
    second: "In fact, no more SQL migration files at all.",
    instead:
      "Prisma plans your migrations from your models. Each one is a TypeScript file, and Prisma generates the SQL.",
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

/** What the agents are asked for, in turn, the migration that each makes, and a mistake that Prisma may catch. */
const AGENT_TASKS: { title: string; migration: string; mistake: string }[] = [
  { title: "Add a like button", migration: "add_like", mistake: "postId must be a number" },
  { title: "Tag posts by topic", migration: "add_tag", mistake: "Post has no field tag" },
  { title: "Stop duplicate likes", migration: "unique_like", mistake: "12 likes are duplicates" },
  { title: "Follow an author", migration: "add_follow", mistake: "authorId must be a number" },
  { title: "Reply to a comment", migration: "add_reply", mistake: "Comment has no field reply" },
  { title: "Speed up search", migration: "index_title", mistake: "Post has no field headline" },
  { title: "Add author bios", migration: "add_bio", mistake: "bio must be text" },
  { title: "Pin a post", migration: "add_pin", mistake: "Post has no field pin" },
  { title: "Report a comment", migration: "add_report", mistake: "reason must be text" },
  {
    title: "Save posts for later",
    migration: "add_bookmark",
    mistake: "Post has no field savedBy",
  },
  { title: "Require an author", migration: "require_author", mistake: "3 posts have no author" },
  { title: "Count views", migration: "add_views", mistake: "views must be a number" },
  { title: "Write a draft", migration: "add_draft", mistake: "publishedAt must be a date" },
  { title: "Speed up the feed", migration: "index_feed", mistake: "Post has no field date" },
  { title: "Invite an editor", migration: "add_editor", mistake: "User has no field role" },
  { title: "Mention a reader", migration: "add_mention", mistake: "userId must be a number" },
];

export const ormAgents = {
  heading: "Work with many agents in parallel, while Prisma does the database work",
  lead: "Prisma lets one agent add likes while another adds search and a third adds author bios. When one of them breaks a query or a migration, it finds out straight away and fixes it, and you hear about the finished feature.",
  points: [
    {
      id: "skills",
      title: "Skills for your agents",
      body: "New projects come with [skills](https://www.prisma.io/docs/ai/tools/skills#available-skills-for-prisma-8) that teach your agents to use Prisma.",
    },
    {
      id: "caught",
      title: "Broken queries and migrations don't get through",
      body: "A query for a field that doesn't exist won't compile, and a migration that doesn't fit your database won't run.",
    },
    {
      id: "fixed",
      title: "Errors say how to fix them",
      body: "The Prisma CLI tells your agent what's wrong, why, and often which command to run next.",
    },
  ],
  picture:
    "Many agents each work on a feature, and merge whenever they finish. If Prisma stops one agent's query or migration, that agent fixes it, and the others keep working.",
  titles: { agents: "Agents", graph: "Migrations" },
  databases: { production: "Production", staging: "Staging", synced: "In sync" },
  statuses: {
    working: "Working",
    fixing: "Fixing it",
    ready: "Ready to merge",
    merged: "Merged",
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
  heading: "Install extensions for Prisma, or build your own",
  body: "When your app needs vector search, or has to find places nearby, install an extension. If nobody has built the one you need, you can [create it](https://www.prisma.io/docs/orm/extensions#publish-your-own-extension).",
  independence: "We build our own extensions with the same tools you get.",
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

export const ormHosting = {
  heading: "When you're ready, deploy to Prisma Compute and Prisma Postgres",
  body: "Start on the [free tier](/pricing), without a credit card.",
  start: { label: "Get started free", href: "https://console.prisma.io/sign-up" },
  elsewhere:
    "Already have a host? Prisma ORM is free and open source, and [works the same way wherever your database is hosted](/blog/prisma-orm-manifesto-2026).",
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
  heading: "New in Prisma ORM\u00a08: the features you voted for",
  intro: "You voted for these on GitHub, some of you for years. Now they're here.",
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
      { id: "query", name: "A post, its author and its comments in one query" },
      { id: "sql", name: "A type-safe SQL query builder" },
      { id: "skills", name: "Skills that teach your agent Prisma" },
      { id: "policy", name: "A policy that blocks migrations that lose data" },
      { id: "create", name: "Tools to create your own extensions" },
      { id: "middleware", name: "Middleware to cache or log your queries" },
      { id: "errors", name: "Errors that say which command to run next" },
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
        "Because somebody has to review the SQL. With Prisma, you review a query about users and posts, and Prisma writes the SQL.",
    },
    {
      question: "Can I trust my agent with my production database?",
      answer:
        "With migrations, yes, once you tell Prisma to [refuse any migration that would lose data](https://www.prisma.io/docs/orm/migrations/database-policies). That doesn't cover SQL that your agent writes itself, or an agent that's allowed to turn this off.",
    },
    {
      question: "How is it different from a query builder?",
      answer:
        "With a query builder, you write SQL in TypeScript. With Prisma ORM, you query your models, and Prisma writes the SQL. Prisma also checks that your database matches those models after every migration. And when you want to write SQL, Prisma has a type-safe [SQL query builder](https://www.prisma.io/docs/orm/reference/sql-query-builder) too. [See the comparisons](/compare)",
    },
    {
      question: "I already use Prisma. Is upgrading hard?",
      answer:
        "You do rewrite your queries, and the [upgrade guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm) shows you how. From Prisma 7 on PostgreSQL, you can move one query at a time, because both versions run side by side in the same app. If you're on Prisma 6, it's time to move: it no longer gets updates.",
    },
  ],
};

export const ormStart = {
  heading: { first: "Go build", second: "your app" },
  body: "Let Prisma handle the database.",
  command: ORM_START_COMMAND,
  prompt: {
    label: "Copy a prompt for your agent",
    copied: "Copied. Paste it to your agent",
    text: `Create a new app with Prisma ORM 8. Run "${ORM_START_COMMAND} -- my-app --yes --no-deploy", and read the Prisma skills that it installs. Then ask me what I want to build.`,
  },
  primary: { label: "Start a new project", href: `${DOCS}/prisma-orm/quickstart/postgresql` },
};
