/**
 * Plain data for the /studio page.
 *
 * Kept React-free so both the page and its Markdown rendition
 * (`@/lib/markdown/studio`) can read the same copy without a route handler
 * pulling components in.
 */

export const CONSOLE_SIGN_UP_URL = "https://console.prisma.io/sign-up";
export const STUDIO_VSCODE_URL =
  "https://www.prisma.io/docs/studio/integrations/vscode-integration";
// Studio ships only in the Prisma ORM 7 CLI (npm tag `prev`), and Prisma ORM 8
// has no studio command, so the project-agnostic form is the one that works
// everywhere. Inside a Prisma ORM 8 project it must run from outside the
// project folder (QUICK_ACCESS.local.note). See
// apps/docs/content/docs/studio/prisma-next.mdx.
export const OPEN_STUDIO_COMMAND = 'npx prisma@prev studio --url "postgresql://..."';
/**
 * The seeded starter, one step per line; the command box copies it as one &&
 * chain. The starter pins Prisma 7.0.0, whose own `prisma studio` opens an
 * older Studio, so the last step uses the newest Prisma 7 CLI (`prev`), which
 * reads the starter's config and opens the current generation. Drop the tag
 * once prisma-examples bumps its pin.
 */
export const TRY_STUDIO_STEPS = [
  "npx try-prisma@latest --template orm/starter",
  "cd hello-prisma",
  "npx prisma@prev studio",
] as const;

// Hero copy follows the 2026-11 SEO review: the primary query is "prisma
// studio", so the H1 carries the name and the subheadline is the definition
// (a Postgres GUI in the browser, with or without Prisma ORM). Facts checked
// against apps/docs/content/docs/studio: any database via --url, no Prisma ORM
// required, local server on port 5555.
export const STUDIO_HERO = {
  headline: "Prisma Studio: see and edit your database",
  subheadline:
    "Prisma Studio is a PostgreSQL GUI that opens in your browser. Browse, edit and query your Postgres data in one place, with or without Prisma ORM.",
  // The page's goal is new Prisma Postgres users: sign-up gives a visitor a
  // free database with Studio built in, nothing to install. The secondary
  // link is for people who only want Studio on their own database: it jumps
  // to the launch command in Quick access below.
  primaryCta: { label: "Get started free", href: CONSOLE_SIGN_UP_URL },
  secondaryCta: { label: "Run it locally", href: "#quick-access" },
};

// The first section under the hero: the two ways to open Studio. It took
// over from three intro cards; their copy carries over, with "No setup
// required" and "Real-time collaboration" folded into the Console path they
// described.
export const QUICK_ACCESS = {
  title: "Quick access to your database",
  intro: "Connect to your Prisma Postgres database or bring your own.",
  local: {
    title: "On your machine",
    description:
      "Point Studio at any database with one command, or start from a seeded example. It opens in your browser at localhost:5555.",
    note: "In a Prisma ORM 8 project, run the Any database command from the parent folder.",
  },
  console: {
    title: "In Prisma Console",
    description:
      "Studio is included with Prisma's [Postgres hosting](/postgres), right in Prisma Console. Skip installation and go straight to your data.",
    points: [
      "No local setup or configuration",
      "Your whole team works on the same database, with role-based access",
    ],
    // Sign-up, not login: most visitors here have no Console account yet.
    cta: { label: "Open Prisma Console", href: CONSOLE_SIGN_UP_URL },
    // The same Console route inside the editor: the Prisma extension signs in
    // to Prisma Console and opens a database in Studio.
    secondaryCta: { label: "Use it in VS Code", href: STUDIO_VSCODE_URL },
  },
} as const;

/**
 * The feature tour under Quick access: six stops, each shown as a scene
 * rebuilt in HTML from the page's Studio captures (_components/tour-scenes).
 * imageAlt describes the scene for screen readers.
 */
export const STUDIO_TOUR = {
  title: "Browse, query and change your Postgres data",
  // The heading's second line (HTML only; /studio.md keeps the title alone).
  titleMuted: "from one tab in your browser",
  stops: [
    {
      label: "Relations",
      title: "Navigate complex relationships",
      description:
        "Explore data relationships with clickable, model-aware navigation. Follow any record to the rows it links to.",
      scene: "relations",
      imageAlt:
        "Prisma Studio organizations table with each row's tier and arrow links to its feature flags, incidents and team members",
    },
    {
      label: "Filtering",
      title: "Find exactly the rows you need",
      description:
        "Browse with filters and search, no SQL required. Filter on any column, or write a raw SQL WHERE clause when point-and-click isn't enough.",
      scene: "filtering",
      imageAlt:
        "Prisma Studio filter menu over the team_members table, listing each column with its type and a SQL WHERE clause option",
    },
    {
      label: "Visualizer",
      title: "See your whole schema at a glance",
      description:
        "Studio's schema visualizer lays out every table, column and relation on one canvas. Primary keys, foreign keys and nullable fields are marked.",
      scene: "visualizer",
      imageAlt:
        "Prisma Studio's schema visualizer showing the task table linked to tag, task_tag, attachment, comment, project and milestone",
    },
    {
      label: "SQL editor",
      title: "Drop into SQL when you need it",
      description:
        "Write a query and run it with Cmd/Ctrl+Enter, right next to your tables. Studio's Console panel lists each statement it runs, with its parameters.",
      scene: "sql",
      imageAlt:
        "Prisma Studio SQL editor running a select on team_members, with names, titles and skills in the results",
    },
    {
      label: "Query insights",
      title: "Find your slowest queries",
      description:
        "In Prisma Console, watch queries per second and average latency for your Prisma Postgres database. Each query shows its latency, executions and rows returned.",
      scene: "queries",
      imageAlt:
        "Prisma Studio Queries view with a latency chart and recent queries with their latency, executions and rows returned",
    },
    {
      label: "Migrations",
      title: "See what every migration changed",
      description:
        "Step through applied Prisma ORM 8 migrations on PostgreSQL and the SQL each one ran, with destructive changes flagged. Migrations recorded with a schema snapshot also open as a visual diff of what they added, changed or removed.",
      scene: "migrations",
      imageAlt:
        "Prisma Studio Migrations timeline with Add Attachments open as a schema diff of the new Attachment table",
    },
  ],
} as const;

// Docs pages the comparison and FAQ link to.
export const STUDIO_PRISMA_ORM_URL = "https://www.prisma.io/docs/studio/prisma-next";
export const STUDIO_EMBED_URL = "https://www.prisma.io/docs/studio/integrations/embedding";
export const STUDIO_CLI_URL = "https://www.prisma.io/docs/cli/studio";

/**
 * Embedding Studio with `@prisma/studio-core`, between the tour and the
 * comparison. Facts and the Markdown snippet follow apps/docs/content/docs/studio/
 * integrations/embedding.mdx (its minimal PostgreSQL example, with the adapter
 * built once at module level instead of in useMemo). Licence and branding as
 * in the FAQ.
 */
export const STUDIO_EMBED = {
  title: "Embed Studio in your own app",
  intro:
    "`@prisma/studio-core` gives you Studio as a React component. It sends each query to an endpoint in your own backend, which runs it against your database.",
  useCases: [
    "Admin dashboards for editing data",
    "Multi-tenant apps where each customer has their own database",
    "Let your users view and edit their own data",
  ],
  // One line under each use case, in the same order.
  useCaseDetails: [
    "Give your team a data editor inside the tools they already use.",
    "Point the same component at each customer's database from your backend.",
    "Ship a spreadsheet-like view of their records, with your branding.",
  ],
  // As in the embedding guide's install step.
  install: "npm install @prisma/studio-core",
  facts:
    "Built for PostgreSQL, and also works with MySQL and SQLite. Free for production use under Apache 2.0, and you can remove or replace the Prisma branding.",
  cta: { label: "Read the embedding guide", href: STUDIO_EMBED_URL },
  demo: { label: "See the demo on GitHub", href: "https://github.com/prisma/studio-core-demo" },
  // The minimal setup. /studio.md carries it; the page shows the screenshot.
  code: `import { Studio } from "@prisma/studio-core/ui";
import { createPostgresAdapter } from "@prisma/studio-core/data/postgres-core";
import { createStudioBFFClient } from "@prisma/studio-core/data/bff";
import "@prisma/studio-core/ui/index.css";

// Each query goes to the /studio endpoint in your backend.
const adapter = createPostgresAdapter({
  executor: createStudioBFFClient({ url: "http://localhost:4242/studio" }),
});

export function AdminData() {
  return <Studio adapter={adapter} />;
}`,
} as const;

/**
 * Prisma Studio next to the database GUIs people compare it with.
 *
 * Every cell was checked on 2026-11-19 (PostgresGUI on 2026-12-15) against at least three sources: the
 * vendor's own site, docs or pricing page, plus the tool's repo, changelog or
 * a recent independent review. Rows where a competitor's answer rested only on
 * the absence of evidence (ER diagrams, migration history, AI) were left out
 * rather than guessed. Prices are in USD as each vendor shows them; recheck
 * them before changing this table, they move.
 */
export const STUDIO_COMPARISON = {
  title: "How Prisma Studio compares",
  intro:
    "Prisma Studio is built for browsing and editing data, from one command or inside Prisma Console. Most desktop clients do more database administration; here is how they line up.",
  corner: "Feature",
  columns: ["Prisma Studio", "pgAdmin", "DBeaver", "TablePlus", "PostgresGUI", "Drizzle Studio"],
  // Each product's own mark, in column order, shown in monochrome in the
  // header. Sources: Prisma from the brand lockup (public/logo/black.svg), Drizzle from this repo, pgAdmin from
  // pgadmin-org/pgadmin4 (pkg/mac icon assets), DBeaver from dbeaver/dbeaver
  // (ui.app.standalone icons), TablePlus from tableplus.com's app icon,
  // PostgresGUI from postgresgui.com's elephant (postgresgui-elephant.png),
  // greyscaled.
  columnLogos: [
    "/logos/prisma-mark.svg",
    "/logos/pgadmin.svg",
    "/logos/dbeaver.png",
    "/logos/tableplus.png",
    "/logos/postgresgui.png",
    "/icons/technologies/drizzle_light.svg",
  ],
  // The same marks in full colour, which fade in over the monochrome ones when
  // a header link is hovered or focused. Sources: Prisma's brand mark
  // (public/logos/prisma-logo-mark.svg), pgadmin-org/pgadmin4
  // (pkg/linux/pgadmin4-128x128.png), dbeaver/dbeaver
  // (ui.app.standalone/icons/dbeaver256.png, with its white backdrop cut away
  // and cropped to the monochrome mark's framing), tableplus.com's
  // apple-icon-180x180.png, postgresgui.com's postgresgui-elephant.png
  // (cropped to the elephant). Drizzle's light-theme mark is already black, so it
  // has no colour version.
  columnLogosColor: [
    "/logos/prisma-logo-mark.svg",
    "/logos/pgadmin-color.png",
    "/logos/dbeaver-mark-color.png",
    "/logos/tableplus-color.png",
    "/logos/postgresgui-color.png",
    null,
  ],
  // Where each column header links, in column order: Prisma Studio to its
  // docs, every other tool to its own site, except Drizzle Studio, which
  // deliberately links to drizzle the weather.
  columnLinks: [
    "https://www.prisma.io/docs/studio",
    "https://www.pgadmin.org",
    "https://dbeaver.io",
    "https://tableplus.com",
    "https://postgresgui.com",
    "https://en.wikipedia.org/wiki/Drizzle",
  ],
  rows: [
    {
      label: "Price",
      cells: [
        "Free",
        "Free, open source",
        "Community edition free; paid editions from $113 a year",
        "Free version (2 tabs, 2 windows); licences from $99",
        "$22.99 once on the Mac App Store, or build it from source for free",
        "Free for local use",
      ],
    },
    {
      label: "How it runs",
      cells: [
        "In your browser, from one CLI command, or inside Prisma Console",
        "Desktop app, or a self-hosted web server",
        "Desktop app; the web version is CloudBeaver",
        "Native desktop app, plus iOS",
        "Native Mac app (macOS 26 or later)",
        "In your browser, from drizzle-kit",
      ],
    },
    {
      label: "Databases",
      cells: [
        "PostgreSQL, MySQL, SQLite",
        "PostgreSQL",
        "100+, including PostgreSQL, MySQL, SQLite",
        "20+, including PostgreSQL, MySQL, SQLite",
        "PostgreSQL",
        "PostgreSQL, MySQL, SQLite and more",
      ],
    },
    {
      label: "Setup",
      cells: [
        "None beyond Node.js: point it at any database with a connection string",
        "Install the app",
        "Install the app",
        "Install the app",
        "Install the app",
        "Needs drizzle-kit and a drizzle.config.ts",
      ],
    },
    {
      label: "Edit rows in a grid",
      cells: ["Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
    },
    {
      label: "SQL editor",
      cells: ["Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
    },
    {
      label: "Shared team access",
      cells: [
        "Prisma Console, on every plan",
        "Self-hosted server mode",
        "Paid editions (CloudBeaver Enterprise, Team Edition)",
        "No shared workspace",
        "No shared workspace",
        "Self-hosted Drizzle Gateway",
      ],
    },
    {
      label: "Embed in your own app",
      cells: [
        "Free React component (Apache 2.0)",
        "Not offered",
        "Not offered",
        "Not offered",
        "Not offered",
        "Paid component, price on request",
      ],
    },
  ],
  note: "Checked November and December 2026 against each vendor's site and docs. Prices are in USD as each vendor lists them.",
  sources: [
    { label: "pgAdmin", href: "https://www.pgadmin.org" },
    { label: "DBeaver editions", href: "https://dbeaver.com/edition/" },
    { label: "TablePlus pricing", href: "https://tableplus.com/pricing" },
    { label: "PostgresGUI", href: "https://postgresgui.com" },
    { label: "Drizzle Studio", href: "https://orm.drizzle.team/drizzle-studio/overview" },
  ],
} as const;

/**
 * Questions people search for about Prisma Studio. Answers are plain strings
 * with the FAQ renderer's inline markup (links, `code`), so the same text
 * feeds the accordion, the FAQPage JSON-LD and /studio.md. Facts checked on
 * 2026-11-19 against the Studio docs, the npm registry and the prisma/studio
 * repo.
 */
export const STUDIO_FAQ = [
  {
    question: "Is Prisma Studio free?",
    answer:
      "Yes. Studio is free to run locally, and Studio in Prisma Console is included on every plan, including Free. Embedding it in your own app with `@prisma/studio-core` is free for production use under Apache 2.0, and you can remove or replace the Prisma branding. Start with [free PostgreSQL hosting](/postgres/free-postgresql-hosting) and view your data in Studio straight away.",
  },
  {
    question: "How do I open Prisma Studio?",
    answer: `In a Prisma ORM 7 project, run \`npx prisma studio\`. It opens in your browser at http://localhost:5555. For any database, pass a connection string instead: \`npx prisma@prev studio --url "postgresql://..."\`. Prisma ORM 8 has no studio command of its own, so run that from a directory outside your project. See [Studio with Prisma ORM](${STUDIO_PRISMA_ORM_URL}).`,
  },
  {
    // The desktop app's last release was v0.474.0 on 2022-09-12
    // (github.com/prisma/studio/releases); none since.
    question: "Is there a Prisma Studio download or desktop app?",
    answer:
      'No download is needed. Studio opens in your browser with one command, `npx prisma@prev studio --url "postgresql://..."`, or inside Prisma Console. The old desktop app stopped getting updates in 2022.',
  },
  {
    question: "Does Prisma Studio work with any PostgreSQL database?",
    answer:
      "Yes. Studio is built for PostgreSQL first: point it at any Postgres database with a connection string, whether it runs on your machine, on Prisma Postgres or with another host. It also supports MySQL and SQLite, for existing projects on those databases.",
  },
  {
    question: "Do I need Prisma ORM to use Prisma Studio?",
    answer:
      "No. Start it with `--url` and a connection string, and Studio reads the tables straight from your database. It works the same whether or not the project uses [Prisma ORM](/orm).",
  },
  {
    question: "Can I change the port Prisma Studio runs on?",
    answer: `Yes. Studio uses port 5555 by default; pass \`--port\` to pick another, and \`--browser none\` to start it without opening a browser tab. See the [studio command reference](${STUDIO_CLI_URL}).`,
  },
  {
    question: "Can my team use Prisma Studio together?",
    answer:
      "Yes, in Prisma Console. Every Prisma Postgres database has a Studio tab, so nobody needs a local setup, and workspace members with the Admin or Developer role can use it.",
  },
  {
    question: "Can I embed Prisma Studio in my own app?",
    answer: `Yes. \`@prisma/studio-core\` gives you a React component that calls an endpoint in your own backend, which runs the queries against PostgreSQL, MySQL or SQLite. Use it for admin dashboards, multi-tenant apps, or to let your users edit their own data. See [Embed Studio](${STUDIO_EMBED_URL}).`,
  },
  {
    question: "How is Prisma Studio different from a desktop Postgres client?",
    answer:
      "Desktop clients are built for broad database administration. Studio opens in your browser from one command, lives in Prisma Console so your team can use it without a local setup, and can be embedded in your own app with `@prisma/studio-core`.",
  },
] as const;
