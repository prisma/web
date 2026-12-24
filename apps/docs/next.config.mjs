import { securityHeaders } from "../../packages/ui/security-headers.mjs";
import { withMarkdownSuffixes } from "./markdown-redirects.mjs";
import {
  composerBuild,
  composerNextConfig,
  composerPublicDocumentHeaders,
} from "../../composer/next-config.mjs";
import { fileURLToPath } from "node:url";
import { withSentryConfig } from "@sentry/nextjs/config";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

const llmsTxtHeader = {
  key: "Link",
  value: '</docs/llms.txt>; rel="llms-txt"',
};

const docsMarkdownHeaders = [
  {
    key: "Link",
    value:
      '</docs/:path.md>; rel="alternate"; type="text/markdown", </docs/llms.txt>; rel="llms-txt"',
  },
];

// The root page's Markdown is /docs/index.md, not /docs.md: the `.md` rewrite
// below sits under basePath /docs and never sees a request for /docs.md.
const docsRootMarkdownHeaders = [
  {
    key: "Link",
    value:
      '</docs/index.md>; rel="alternate"; type="text/markdown", </docs/llms.txt>; rel="llms-txt"',
  },
];

const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "localhost,127.0.0.1,192.168.1.48")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  ...composerNextConfig,
  async redirects() {
    const redirects = [
      {
        source: "/",
        destination: "/docs",
        permanent: true,
        basePath: false,
      },
      // Direct hits on the docs origin host (docs.prisma.io/robots.txt) get a
      // disallow-all robots.txt so the duplicate host is not crawled. Google
      // follows robots.txt redirects and treats the target as this host's
      // robots file. A basePath-free rewrite is not allowed for internal
      // destinations, hence the redirect. The canonical
      // www.prisma.io/robots.txt is served by apps/site and never reaches
      // this app.
      {
        source: "/robots.txt",
        destination: "/docs/robots-origin.txt",
        permanent: false,
        basePath: false,
      },
      // ── Docs pages removed in earlier versions of the docs ────────────────
      // These entries answer URLs that were docs pages at some point between
      // 2020 and 2026 (this repository's history) and returned 404 until now.
      // Each goes in one permanent hop to the page that covers the same topic
      // today. scripts/retired-docs-redirects.fixture.json lists every such
      // URL with its destination, and scripts/retired-docs-redirects.test.ts
      // checks each one, checks that every destination is a docs page in the
      // sitemap, and checks that no entry answers a current page. The patterns
      // stay inside the retired sections, so outside them URLs that never
      // existed keep returning 404. These entries sit above the Prisma 7
      // wildcards further down, which would otherwise send the
      // /orm/prisma-client/* and /orm/prisma-migrate/* URLs below to v7 pages
      // that do not exist.
      // vercel.json runs first, so a URL it already redirects never reaches
      // these entries.
      //
      // Getting-started tutorials (2020 to 2025): one entry per database and
      // tutorial, covering the tutorial's index, its step pages and both the
      // TypeScript and Node.js variants, which all end in the database name.
      // PostgreSQL and MongoDB go to the Prisma ORM 8 guides, the other
      // databases to their Prisma ORM 7 guides.
      {
        source: "/getting-started/setup-prisma/:path(start-from-scratch[a-z/-]*-prisma[Pp]ostgres)",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source:
          "/getting-started/setup-prisma/:path(start-from-scratch(?:/mongodb/next-steps|[a-z/-]*-mongodb))",
        destination: "/prisma-orm/quickstart/mongodb",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(start-from-scratch[a-z/-]*-postgres(?:ql)?)",
        destination: "/prisma-orm/quickstart/postgresql",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(start-from-scratch[a-z/-]*-mysql)",
        destination: "/v7/prisma-orm/quickstart/mysql",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(start-from-scratch[a-z/-]*-sqlserver)",
        destination: "/v7/prisma-orm/quickstart/sql-server",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(start-from-scratch[a-z/-]*-cockroachdb)",
        destination: "/v7/prisma-orm/quickstart/cockroachdb",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(start-from-scratch[a-z/-]*-planetscale)",
        destination: "/v7/prisma-orm/quickstart/planetscale",
        permanent: true,
      },
      {
        source:
          "/getting-started/setup-prisma/:path(add-to-existing-project(?:/mongodb/next-steps|[a-z/-]*-mongodb))",
        destination: "/prisma-orm/add-to-existing-project/mongodb",
        permanent: true,
      },
      {
        source:
          "/getting-started/setup-prisma/:path(add-to-existing-project[a-z/-]*-postgres(?:ql)?)",
        destination: "/prisma-orm/add-to-existing-project/postgresql",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(add-to-existing-project[a-z/-]*-mysql)",
        destination: "/v7/prisma-orm/add-to-existing-project/mysql",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(add-to-existing-project[a-z/-]*-sqlserver)",
        destination: "/v7/prisma-orm/add-to-existing-project/sql-server",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(add-to-existing-project[a-z/-]*-cockroachdb)",
        destination: "/v7/prisma-orm/add-to-existing-project/cockroachdb",
        permanent: true,
      },
      {
        source: "/getting-started/setup-prisma/:path(add-to-existing-project[a-z/-]*-planetscale)",
        destination: "/v7/prisma-orm/add-to-existing-project/planetscale",
        permanent: true,
      },
      {
        source:
          "/getting-started/setup-prisma/add-to-existing-project/relational-databases/next-steps",
        destination: "/getting-started",
        permanent: true,
      },
      // Prisma 7 pages with no page of the same name in /orm/v7: the Prisma 7
      // or Prisma 6 page on the same topic, or the Prisma ORM 8 page on the
      // same task.
      {
        source: "/orm/prisma-client/client-extensions/middleware/logging-middleware",
        destination: "/orm/middleware/authoring-custom-middleware",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/debugging-and-troubleshooting",
        destination: "/orm/v7/prisma-client/debugging-and-troubleshooting/debugging",
        permanent: true,
      },
      {
        source:
          "/orm/prisma-client/debugging-and-troubleshooting/troubleshooting-binary-size-issues",
        destination:
          "/orm/v6/prisma-client/debugging-and-troubleshooting/troubleshooting-binary-size-issues",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/deployment/traditional",
        destination: "/orm/v6/prisma-client/deployment/traditional",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/special-fields-and-types/working-with-geometry-fields",
        destination: "/orm/extensions/postgis",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/understanding-prisma-migrate/legacy-migrate",
        destination: "/orm/v6/prisma-migrate/understanding-prisma-migrate/legacy-migrate",
        permanent: true,
      },
      // Prisma Pulse (2023 to 2025) was retired. Its pages go to the Prisma
      // Postgres overview, as the Pulse entries in vercel.json already do.
      { source: "/pulse/:path+", destination: "/postgres", permanent: true },
      { source: "/data-platform/pulse/:path+", destination: "/postgres", permanent: true },
      { source: "/postgres/real-time-events", destination: "/postgres", permanent: true },
      // Accelerate's first docs (2023) sat under /data-platform/accelerate.
      // vercel.json already sends that section's other pages to /accelerate;
      // these five go to the Accelerate page on the same topic.
      {
        source: "/data-platform/accelerate/api-reference",
        destination: "/accelerate/reference/api-reference",
        permanent: true,
      },
      {
        source: "/data-platform/accelerate/:page(faq|feedback)",
        destination: "/accelerate/more/:page",
        permanent: true,
      },
      {
        source: "/data-platform/accelerate/:page(limitations|current-limitations)",
        destination: "/accelerate/more/known-limitations",
        permanent: true,
      },
      // Prisma Data Platform, its classic projects and the first Platform
      // Console docs (2022 to 2024) were retired. Their pages go to the Console
      // page on the same topic, or the Console overview; Data Proxy pages go to
      // Prisma Postgres connection pooling.
      {
        source: "/data-platform/data-proxy/:path+",
        destination: "/postgres/database/connection-pooling",
        permanent: true,
      },
      {
        source: "/:area(data-platform|platform)/classic-projects/data-proxy/:path*",
        destination: "/postgres/database/connection-pooling",
        permanent: true,
      },
      {
        source: "/:area(data-platform|platform)/classic-projects/platform/billing/:path+",
        destination: "/console/more/billing",
        permanent: true,
      },
      {
        source:
          "/:area(data-platform|platform)/classic-projects/platform/members/:page(roles-permissions|change-role)",
        destination: "/console/workspace-access",
        permanent: true,
      },
      {
        source: "/:area(data-platform|platform)/classic-projects/platform/members/:path*",
        destination: "/console/more/workspaces",
        permanent: true,
      },
      {
        source:
          "/:area(data-platform/classic-projects|data-platform/platform-console|platform/platform-console)/support",
        destination: "/console/more/support",
        permanent: true,
      },
      {
        source: "/:area(data-platform|platform)/platform-console/maturity-levels",
        destination: "/console/more/feature-maturity",
        permanent: true,
      },
      {
        source: "/:area(data-platform|platform)/platform-console/concepts/:path*",
        destination: "/console/concepts",
        permanent: true,
      },
      {
        source: "/:area(data-platform|platform)/:section(classic-projects|platform-console)/:path*",
        destination: "/console",
        permanent: true,
      },
      {
        source: "/data-platform/projects/add-project/:path*",
        destination: "/console/getting-started",
        permanent: true,
      },
      { source: "/concepts/data-platform/:path*", destination: "/console", permanent: true },
      { source: "/platform/limits", destination: "/console", permanent: true },
      // Single pages that moved.
      {
        source:
          "/:page(accelerate/static-ip|guides/v7/integrations/neon-accelerate|guides/v7/integrations/supabase-accelerate)",
        destination: "/accelerate",
        permanent: true,
      },
      {
        source:
          "/:page(getting-started/prisma-postgres/upgrade-from-early-access|postgres/migrate-from-ea-to-ga)",
        destination: "/postgres",
        permanent: true,
      },
      { source: "/composer/cli-reference", destination: "/cli", permanent: true },
      // Guides, concepts and reference pages from 2020 to 2023, page to page.
      // Where the page has a Prisma ORM 8 equivalent it goes there, otherwise
      // to the Prisma 7 page of the same name, otherwise to the Prisma 6 one.
      {
        source: "/guides/deployment/:page(patching-production|production-troubleshooting)",
        destination: "/orm/v7/prisma-migrate/workflows/patching-and-hotfixing",
        permanent: true,
      },
      {
        source: "/guides/deployment/deploying-to-:host(azure-functions|netlify|vercel)",
        destination: "/orm/v7/prisma-client/deployment/serverless/deploy-to-:host",
        permanent: true,
      },
      {
        source: "/guides/deployment/deploying-to-heroku",
        destination: "/orm/v7/prisma-client/deployment/traditional/deploy-to-heroku",
        permanent: true,
      },
      {
        source: "/guides/prisma-guides/prisma-client-transactions-guide",
        destination: "/orm/fundamentals/transactions",
        permanent: true,
      },
      {
        source: "/guides/prisma-guides/query-optimization-performance",
        destination: "/orm/v7/prisma-client/queries/advanced/query-optimization-performance",
        permanent: true,
      },
      {
        source:
          "/guides/:area(application-lifecycle|prisma-guides)/add-prisma-migrate-to-a-project",
        destination: "/orm/v7/prisma-migrate/getting-started",
        permanent: true,
      },
      {
        source: "/guides/:area(application-lifecycle|prisma-guides)/seed-database",
        destination: "/orm/v7/prisma-migrate/workflows/seeding",
        permanent: true,
      },
      {
        source: "/guides/:area(application-lifecycle|database)/developing-with-prisma-migrate",
        destination: "/orm/migrations/how-migrations-work",
        permanent: true,
      },
      {
        source:
          "/guides/application-lifecycle/developing-with-prisma-migrate/advanced-migrate-scenarios",
        destination: "/orm/migrations/editing-a-migration",
        permanent: true,
      },
      {
        source: "/guides/application-lifecycle/developing-with-prisma-migrate/team-development",
        destination: "/orm/v6/prisma-migrate/workflows/team-development",
        permanent: true,
      },
      {
        source:
          "/guides/application-lifecycle/developing-with-prisma-migrate/troubleshooting-development",
        destination: "/orm/v7/prisma-migrate/workflows/troubleshooting",
        permanent: true,
      },
      {
        source: "/guides/application-lifecycle/prototyping-schema-db-push",
        destination: "/orm/v7/prisma-migrate/workflows/prototyping-your-schema",
        permanent: true,
      },
      {
        source:
          "/guides/database/developing-with-prisma-migrate/include-unsupported-database-features",
        destination: "/orm/v7/prisma-migrate/workflows/unsupported-database-features",
        permanent: true,
      },
      {
        source: "/guides/database/developing-with-prisma-migrate/enable-native-database-functions",
        destination: "/orm/v7/prisma-migrate/workflows/native-database-functions",
        permanent: true,
      },
      {
        source: "/guides/database/using-prisma-with-:db(planetscale|cockroachdb)",
        destination: "/orm/v6/overview/databases/:db",
        permanent: true,
      },
      {
        source:
          "/guides/:area(database-workflows|general-guides/database-workflows|database/advanced-database-tasks)/cascading-deletes/:db(mysql|postgresql|sqlite)?",
        destination: "/orm/v7/prisma-schema/data-model/relations/referential-actions",
        permanent: true,
      },
      {
        source:
          "/guides/:area(database-workflows|general-guides/database-workflows|database/advanced-database-tasks|other/advanced-database-tasks)/data-validation/:db(postgresql)?",
        destination: "/orm/v7/more/troubleshooting/check-constraints",
        permanent: true,
      },
      {
        source: "/guides/database-workflows/foreign-keys/:db(mysql|postgresql|sqlite)?",
        destination: "/orm/data-modeling/relational-databases",
        permanent: true,
      },
      {
        source:
          "/guides/:area(database-workflows|general-guides/database-workflows)/unique-constraints-and-indexes/:db(mysql|postgresql|sqlite)?",
        destination: "/orm/v7/prisma-schema/data-model/indexes",
        permanent: true,
      },
      {
        source: "/guides/database-workflows/sql-views-:db(mysql|postgres)",
        destination: "/orm/v7/prisma-schema/data-model/views",
        permanent: true,
      },
      {
        source:
          "/:area(guides/database/troubleshooting-orm|guides/other/troubleshooting-orm|support)/help-articles/:page(working-with-many-to-many-relations|implicit-to-explicit-conversion)",
        destination: "/orm/v7/more/troubleshooting/many-to-many-relations",
        permanent: true,
      },
      {
        source:
          "/:area(guides/database/troubleshooting-orm|guides/other/troubleshooting-orm|support)/help-articles/comparing-columns-through-raw-queries",
        destination: "/orm/v7/more/troubleshooting/raw-sql-comparisons",
        permanent: true,
      },
      {
        source:
          "/:area(guides/database/troubleshooting-orm|guides/other/troubleshooting-orm|support)/help-articles/finding-entities-based-on-relation",
        destination: "/orm/fundamentals/relations-and-joins",
        permanent: true,
      },
      {
        source:
          "/guides/:area(database|other)/troubleshooting-orm/help-articles/autocompletion-in-graphql-resolvers-with-js",
        destination: "/orm/v7/more/troubleshooting/graphql-autocompletion",
        permanent: true,
      },
      {
        source: "/guides/:area(database|other)/troubleshooting-orm/help-articles/pkg-issue",
        destination: "/orm/v7/more/troubleshooting/bundler-issues",
        permanent: true,
      },
      {
        source: "/guides/database/troubleshooting-orm/help-articles/nextjs-prisma-client-monorepo",
        destination: "/orm/v7/more/troubleshooting/nextjs",
        permanent: true,
      },
      {
        source: "/guides/migrate-to-prisma/migrate-from-mongoose",
        destination: "/guides/switch-to-prisma-orm/from-mongoose",
        permanent: true,
      },
      {
        source: "/guides/migrate-to-prisma/:page(migrate-from-sequelize)?",
        destination: "/guides/switch-to-prisma-orm/from-sql-orms",
        permanent: true,
      },
      {
        source: "/guides/upgrade-guides/upgrade-from-prisma-1/:path*",
        destination: "/guides/upgrade-prisma-orm/v1",
        permanent: true,
      },
      {
        source: "/guides/upgrade-guides/upgrade-from-graphcool",
        destination: "/guides/upgrade-prisma-orm/v1",
        permanent: true,
      },
      {
        source:
          "/guides/upgrade-guides/upgrading-to-use-preview-features/:page(enabling-named-constraints)?",
        destination: "/guides/upgrade-prisma-orm/v3",
        permanent: true,
      },
      {
        source:
          "/guides/upgrade-guides/upgrading-versions/upgrading-to-prisma-3/referential-actions",
        destination: "/guides/upgrade-prisma-orm/v3",
        permanent: true,
      },
      {
        source:
          "/guides/upgrade-guides/upgrading-versions/upgrading-to-prisma-5/:page(jsonprotocol-changes|rejectonnotfound-changes)?",
        destination: "/guides/upgrade-prisma-orm/v5",
        permanent: true,
      },
      {
        source: "/guides/upgrade-guides/:page(upgrading-to-latest|upgrading-versions)",
        destination: "/guides/upgrade-prisma-orm",
        permanent: true,
      },
      {
        source: "/guides/:page(prisma-guides|general-guides|other)",
        destination: "/guides",
        permanent: true,
      },
      {
        source: "/concepts/more/comparisons/prisma-and-:orm(drizzle|mongoose|sequelize)",
        destination: "/orm/v7/more/comparisons/prisma-and-:orm",
        permanent: true,
      },
      {
        source:
          "/:area(concepts/overview/why-prisma|understand-prisma)/api-comparisons/prisma-and-:orm(mongoose|sequelize|typeorm)",
        destination: "/orm/v7/more/comparisons/prisma-and-:orm",
        permanent: true,
      },
      {
        source: "/:area(concepts/overview/why-prisma|understand-prisma)/api-comparisons",
        destination: "/guides/switch-to-prisma-orm/from-sql-orms",
        permanent: true,
      },
      {
        source:
          "/concepts/components/preview-features/sql-server/sql-server-start-from-scratch-node",
        destination: "/v7/prisma-orm/quickstart/sql-server",
        permanent: true,
      },
      {
        source: "/reference/database-connectors",
        destination: "/orm/supported-databases",
        permanent: true,
      },
      {
        source: "/reference/database-connectors/sqlite",
        destination: "/orm/v7/core-concepts/supported-databases/sqlite",
        permanent: true,
      },
      {
        source: "/reference/more/editor-setup",
        destination: "/orm/v7/more/dev-environment/editor-setup",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-cli",
        destination: "/orm/v7/reference/prisma-cli-reference",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-studio",
        destination: "/studio/getting-started",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/configuring-the-prisma-client-api",
        destination: "/orm/v7/prisma-client/setup-and-configuration/custom-model-and-field-names",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/connection-management",
        destination:
          "/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/constructor",
        destination: "/orm/v7/reference/prisma-client-reference",
        permanent: true,
      },
      {
        source:
          "/reference/tools-and-interfaces/prisma-client/:page(database-polyfills|error-formatting)",
        destination: "/orm/v7/prisma-client/setup-and-configuration/:page",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/debugging",
        destination: "/orm/v7/prisma-client/debugging-and-troubleshooting/debugging",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/:page(field-selection|sorting)",
        destination: "/orm/fundamentals/reading-data",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/logging",
        destination: "/orm/v7/prisma-client/observability-and-logging/logging",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/middleware/logging-middleware",
        destination: "/orm/middleware/authoring-custom-middleware",
        permanent: true,
      },
      {
        source:
          "/reference/tools-and-interfaces/prisma-client/middleware/:page(session-data-middleware|soft-delete-middleware)",
        destination: "/orm/middleware/how-middleware-works",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/module-bundlers",
        destination: "/orm/v6/prisma-client/deployment/module-bundlers",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/null-and-undefined",
        destination: "/orm/v7/prisma-client/special-fields-and-types/null-and-undefined",
        permanent: true,
      },
      {
        source: "/reference/tools-and-interfaces/prisma-client/working-with-json",
        destination: "/orm/v7/prisma-client/special-fields-and-types/working-with-json-fields",
        permanent: true,
      },
      {
        source: "/understand-prisma",
        destination: "/orm/v6/overview/introduction/what-is-prisma",
        permanent: true,
      },
      {
        source: "/understand-prisma/prisma-in-your-stack",
        destination: "/orm/v6/overview/prisma-in-your-stack/is-prisma-an-orm",
        permanent: true,
      },
      {
        source: "/understand-prisma/under-the-hood",
        destination: "/orm/v6/more/internals/engines",
        permanent: true,
      },
      // The docs' own contributor guide (2020 to 2024): now "Writing guides".
      {
        source: "/about/prisma-docs/:page(about-the-docs|template|style-guide|docs-components)",
        destination: "/guides/making-guides",
        permanent: true,
      },
      {
        source: "/about/prisma-docs/:section(style-guide|docs-components)/:page+",
        destination: "/guides/making-guides",
        permanent: true,
      },
      {
        source: "/more/:page(about-the-docs|style-guide|style-guide/mdx-examples)",
        destination: "/guides/making-guides",
        permanent: true,
      },
      // ── End of docs pages removed in earlier versions of the docs ─────────
      // ── Aliases of pages that moved to the Prisma 7 tree ──────────────────
      // The version aliases (/orm/latest, /orm/v8, /cli/next, ...) and the
      // doubled /docs prefix below drop one path segment. A Prisma 7 page would
      // then land on its old URL and redirect again, so these entries go
      // straight to the page that URL reaches in the "Prisma 7 URL cutover"
      // block. scripts/redirect-chains.test.ts fails when a page is missing.
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-client/queries/relation-queries",
        destination: "/orm/fundamentals/relations-and-joins",
        permanent: true,
      },
      {
        source: "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-client/queries/transactions",
        destination: "/orm/fundamentals/transactions",
        permanent: true,
      },
      {
        source: "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-client/type-safety",
        destination: "/orm/fundamentals/types",
        permanent: true,
      },
      {
        source: "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/reference/supported-databases",
        destination: "/orm/supported-databases",
        permanent: true,
      },
      {
        source: "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-schema",
        destination: "/orm/v7/prisma-schema/overview",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-8",
        destination: "/guides/upgrade-prisma-orm",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-migrate/workflows/expand-and-contract",
        destination: "/guides/v7/database/data-migration",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/core-concepts/supported-databases/cockroachdb",
        destination: "/v7/prisma-orm/quickstart/cockroachdb",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/core-concepts/:page(api-patterns|data-modeling|supported-databases|supported-databases/(?:database-drivers|mongodb|mysql|postgresql|sql-server|sqlite))",
        destination: "/orm/v7/core-concepts/:page",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/more/:page(best-practices|dev-environment|releases|comparisons/(?:prisma-and-drizzle|prisma-and-mongoose|prisma-and-sequelize|prisma-and-typeorm)|dev-environment/(?:editor-setup|environment-variables)|troubleshooting/(?:bundler-issues|check-constraints|graphql-autocompletion|many-to-many-relations|nextjs|nuxt|raw-sql-comparisons|typescript-performance))",
        destination: "/orm/v7/more/:page",
        permanent: true,
      },
      {
        source: "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-client",
        destination: "/orm/v7/prisma-client",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-client/:page(client-extensions|special-fields-and-types|using-raw-sql|client-extensions/(?:client|extension-examples|model|query|result|shared-extensions|type-utilities)|client-extensions/shared-extensions/permit-rbac|debugging-and-troubleshooting/(?:debugging|handling-exceptions-and-errors)|deployment/(?:caveats-when-deploying-to-aws-platforms|deploy-database-changes-with-prisma-migrate|deploy-migrations-from-a-local-environment|deploy-prisma)|deployment/edge/(?:deploy-to-cloudflare|deploy-to-deno-deploy|deploy-to-vercel|overview)|deployment/serverless/(?:deploy-to-aws-lambda|deploy-to-azure-functions|deploy-to-netlify|deploy-to-vercel)|deployment/traditional/(?:deploy-to-flyio|deploy-to-heroku|deploy-to-koyeb|deploy-to-railway|deploy-to-render|deploy-to-sevalla)|observability-and-logging/(?:logging|opentelemetry-tracing|sql-comments)|queries/(?:aggregation-grouping-summarizing|crud|excluding-fields|filtering-and-sorting|full-text-search|pagination|select-fields)|queries/advanced/query-optimization-performance|setup-and-configuration/(?:custom-model-and-field-names|database-polyfills|databases-connections|error-formatting|generating-prisma-client|introduction|read-replicas)|setup-and-configuration/databases-connections/(?:connection-management|connection-pool|pgbouncer)|special-fields-and-types/(?:composite-types|null-and-undefined|working-with-composite-ids-and-constraints|working-with-json-fields|working-with-scalar-lists-arrays)|testing/(?:integration-testing|unit-testing)|type-safety/(?:operating-against-partial-structures-of-model-types|prisma-type-system)|using-raw-sql/(?:raw-queries|safeql|typedsql))",
        destination: "/orm/v7/prisma-client/:page",
        permanent: true,
      },
      {
        source: "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-migrate",
        destination: "/orm/v7/prisma-migrate",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-migrate/:page(getting-started|understanding-prisma-migrate/(?:limitations-and-known-issues|mental-model|migration-histories|shadow-database)|workflows/(?:baselining|customizing-migrations|development-and-production|generating-down-migrations|native-database-functions|native-database-types|patching-and-hotfixing|prototyping-your-schema|seeding|squashing-migrations|troubleshooting|unsupported-database-features))",
        destination: "/orm/v7/prisma-migrate/:page",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/prisma-schema/:page(introspection|overview|postgresql-extensions|data-model/(?:database-mapping|externally-managed-tables|indexes|models|multi-schema|relations|table-inheritance|unsupported-database-features|views)|data-model/relations/(?:many-to-many-relations|one-to-many-relations|one-to-one-relations|referential-actions|relation-mode|self-relations|troubleshooting-relations)|overview/(?:data-sources|generators|location))",
        destination: "/orm/v7/prisma-schema/:page",
        permanent: true,
      },
      {
        source:
          "/:alias(orm/latest|orm/v8|orm/next|docs/orm)/reference/:page(connection-urls|database-features|environment-variables-reference|errors|prisma-cli-reference|prisma-client-reference|prisma-config-reference|prisma-schema-reference|system-requirements|preview-features/(?:cli-preview-features|client-preview-features))",
        destination: "/orm/v7/reference/:page",
        permanent: true,
      },
      // These pages exist only in the Prisma ORM 6 docs. The /orm/more/:path+
      // wildcard below would send them to a missing page under /orm/v7.
      {
        source:
          "/:alias(orm|orm/v7|orm/latest|orm/v8|orm/next|docs/orm)/more/:page(upgrades/(?:preview-features|from-v1|older-versions)|internals/engines)",
        destination: "/orm/v6/more/:page",
        permanent: true,
      },
      {
        source:
          "/:alias(v8|next|orm/v8|orm/next|docs/prisma-orm)/:flow(quickstart|add-to-existing-project)/:db(cockroachdb|mysql|planetscale|sql-server|sqlite)",
        destination: "/v7/prisma-orm/:flow/:db",
        permanent: true,
      },
      {
        source: "/:alias(v8|next|orm/v8|orm/next|docs/prisma-orm)/quickstart/prisma-postgres",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source:
          "/:alias(v8|next|orm/v8|orm/next|docs/prisma-orm)/add-to-existing-project/prisma-postgres",
        destination: "/prisma-orm/add-to-existing-project/postgresql",
        permanent: true,
      },
      {
        source:
          "/:alias(cli/v8|cli/next|docs/cli)/:page(generate|validate|format|studio|debug|version|console|console/status|db|db/(?:execute|pull|push|seed)|dev/(?:ls|rm|start|stop)|migrate|migrate/(?:deploy|dev|diff|reset|resolve|status))",
        destination: "/cli/v7/:page",
        permanent: true,
      },
      {
        source: "/:alias(guides/v8|guides/next|docs/guides)/deployment/cloudflare-d1",
        destination: "/guides/v7/deployment/cloudflare-d1",
        permanent: true,
      },
      {
        source: "/docs/guides/runtimes/deno",
        destination: "/orm/supported-versions#runtimes",
        permanent: true,
      },
      {
        source: "/docs/prisma-orm",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/docs/postgres/iac/alchemy",
        destination: "/compute/alchemy",
        permanent: true,
      },
      {
        source: "/orm/latest",
        destination: "/orm",
        permanent: true,
      },
      {
        source: "/orm/latest/:path*",
        destination: "/orm/:path*",
        permanent: true,
      },
      {
        source: "/v6/orm",
        destination: "/orm/v6",
        permanent: true,
      },
      {
        source: "/v6/orm/:path*",
        destination: "/orm/v6/:path*",
        permanent: true,
      },
      // CLI rc.8 command-surface rework: init and build logs removed, composer
      // dev/deploy promoted to root-level dev/deploy, migrate renamed db migrate.
      { source: "/cli/platform-init", destination: "/cli/project", permanent: true },
      { source: "/compute/configuration", destination: "/compute", permanent: true },
      // /cli/build was redirected to /cli/service here; `build` is a command again
      // (build list, build logs) and has its own page, so the redirect is gone.
      { source: "/cli/composer", destination: "/cli/deploy", permanent: true },
      { source: "/cli/migration-apply", destination: "/cli/db-migrate", permanent: true },
      // CLI rc.9: the agent group is replaced by skills sync/list. No redirect
      // for the orm init page's move to /cli/orm-init: /cli/init is now the
      // top-level init command, so the source URL stays a page.
      { source: "/cli/agent", destination: "/cli/skills", permanent: true },
      // Pages that moved after their /v8 and /next copies were published. The
      // version-segment wildcards below would otherwise send these to the old
      // unversioned URL, which redirects again.
      {
        source: "/cli/:version(v8|next)/migration-apply",
        destination: "/cli/db-migrate",
        permanent: true,
      },
      {
        source: "/guides/:version(v8|next)/runtimes/deno",
        destination: "/orm/supported-versions#runtimes",
        permanent: true,
      },
      {
        source: "/orm/:version(v8|next)/middleware/:page(built-in-budgets|built-in-lints)",
        destination: "/orm/middleware/how-middleware-works",
        permanent: true,
      },
      // Two pages that a reader reaches by editing the version in the address.
      // Neither had a copy in that version; both go where the unversioned
      // address goes.
      {
        source: "/orm/v6/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-6",
        destination: "/guides/upgrade-prisma-orm/v6",
        permanent: true,
      },
      {
        source: "/orm/v7/overview/introduction/what-is-prisma",
        destination: "/orm/v6/overview/introduction/what-is-prisma",
        permanent: true,
      },
      // ── Prisma 8 is the default docs version ──────────────────────────────
      // The former /v8 (and older /next) version segments are now the
      // unversioned tree. Permanent: those URLs circulated during Early Access
      // and the Release Candidate and will not come back in that form.
      { source: "/v8", destination: "/prisma-postgres/quickstart/prisma-orm", permanent: true },
      { source: "/v8/getting-started", destination: "/getting-started", permanent: true },
      { source: "/v8/create-prisma", destination: "/prisma-orm/create-prisma", permanent: true },
      {
        source: "/v8/quickstart",
        destination: "/prisma-orm/quickstart/postgresql",
        permanent: true,
      },
      {
        source: "/v8/quickstart/:path*",
        destination: "/prisma-orm/quickstart/:path*",
        permanent: true,
      },
      {
        source: "/v8/add-to-existing-project/:path*",
        destination: "/prisma-orm/add-to-existing-project/:path*",
        permanent: true,
      },
      {
        source: "/v8/prisma-postgres/quickstart",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/v8/prisma-postgres/quickstart/prisma-next",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/v8/prisma-postgres/:path*",
        destination: "/prisma-postgres/:path*",
        permanent: true,
      },
      {
        source: "/v8/:path*",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/orm/v8/create-prisma",
        destination: "/prisma-orm/create-prisma",
        permanent: true,
      },
      {
        source: "/orm/v8/quickstart/:path*",
        destination: "/prisma-orm/quickstart/:path*",
        permanent: true,
      },
      {
        source: "/orm/v8/add-to-existing-project/:path*",
        destination: "/prisma-orm/add-to-existing-project/:path*",
        permanent: true,
      },
      { source: "/orm/v8", destination: "/orm", permanent: true },
      { source: "/orm/v8/:path*", destination: "/orm/:path*", permanent: true },
      { source: "/cli/v8", destination: "/cli", permanent: true },
      { source: "/cli/v8/:path+", destination: "/cli/:path+", permanent: true },
      { source: "/guides/v8", destination: "/guides", permanent: true },
      { source: "/guides/v8/:path*", destination: "/guides/:path*", permanent: true },
      { source: "/llms/v8.txt", destination: "/llms/orm.txt", permanent: true },
      { source: "/next", destination: "/prisma-postgres/quickstart/prisma-orm", permanent: true },
      { source: "/next/getting-started", destination: "/getting-started", permanent: true },
      { source: "/next/create-prisma", destination: "/prisma-orm/create-prisma", permanent: true },
      {
        source: "/next/quickstart",
        destination: "/prisma-orm/quickstart/postgresql",
        permanent: true,
      },
      {
        source: "/next/quickstart/:path*",
        destination: "/prisma-orm/quickstart/:path*",
        permanent: true,
      },
      {
        source: "/next/add-to-existing-project/:path*",
        destination: "/prisma-orm/add-to-existing-project/:path*",
        permanent: true,
      },
      {
        source: "/next/prisma-postgres/quickstart",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/next/prisma-postgres/quickstart/prisma-next",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/next/prisma-postgres/:path*",
        destination: "/prisma-postgres/:path*",
        permanent: true,
      },
      {
        source: "/next/:path*",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/orm/next/create-prisma",
        destination: "/prisma-orm/create-prisma",
        permanent: true,
      },
      {
        source: "/orm/next/quickstart/:path*",
        destination: "/prisma-orm/quickstart/:path*",
        permanent: true,
      },
      {
        source: "/orm/next/add-to-existing-project/:path*",
        destination: "/prisma-orm/add-to-existing-project/:path*",
        permanent: true,
      },
      { source: "/orm/next", destination: "/orm", permanent: true },
      { source: "/orm/next/:path*", destination: "/orm/:path*", permanent: true },
      { source: "/cli/next", destination: "/cli", permanent: true },
      { source: "/cli/next/:path+", destination: "/cli/:path+", permanent: true },
      { source: "/guides/next", destination: "/guides", permanent: true },
      { source: "/guides/next/:path*", destination: "/guides/:path*", permanent: true },
      { source: "/llms/next.txt", destination: "/llms/orm.txt", permanent: true },
      // A doubled /docs prefix: /docs/docs/<page> is /docs/<page>.
      { source: "/docs/:path+", destination: "/:path+", permanent: true },
      {
        source:
          "/v7/getting-started/prisma-orm/quickstart/:db(cockroachdb|mongodb|mysql|planetscale|postgresql|prisma-postgres|sql-server|sqlite)",
        destination: "/v7/prisma-orm/quickstart/:db",
        permanent: true,
      },
      { source: "/accelerate/troubleshooting", destination: "/accelerate", permanent: true },
      {
        source: "/postgres/integrations/northflank",
        destination: "/postgres/database/connecting-to-your-database",
        permanent: true,
      },
      // TODO(paradedb-hidden): the ParadeDB page is temporarily hidden.
      // Remove this rule when it is listed again.
      { source: "/orm/extensions/paradedb", destination: "/orm/extensions", permanent: false },
      {
        source: "/guides/deployment/bun-workspaces",
        destination: "/guides/deployment/pnpm-workspaces",
        permanent: false,
      },
      {
        source: "/orm/middleware/:page(built-in-budgets|built-in-lints)",
        destination: "/orm/middleware/how-middleware-works",
        permanent: true,
      },
      {
        source: "/guides/runtimes/deno",
        destination: "/orm/supported-versions#runtimes",
        permanent: true,
      },
      {
        source: "/orm/versioning-and-support",
        destination: "/versioning-and-support",
        permanent: true,
      },
      { source: "/composer/quickstart", destination: "/composer/getting-started", permanent: true },
      { source: "/prisma-orm/release-status", destination: "/orm/release-status", permanent: true },
      {
        source: "/prisma-orm/supported-databases",
        destination: "/orm/supported-databases",
        permanent: true,
      },
      // The CLI engine composes structured-error docsUrls as
      // <docsBaseUrl>/<CODE> (path form); the pages anchor codes as #<CODE>.
      {
        source: "/cli/error-reference/:code",
        destination: "/cli/error-reference#:code",
        permanent: false,
      },
      {
        source: "/orm/reference/error-reference/:code",
        destination: "/orm/reference/error-reference#:code",
        permanent: false,
      },
      // Temporary on purpose, so browsers do not cache it: prisma/orm#31151
      // links the Prisma 7 CLI's update notice here, and a dedicated v8
      // upgrade page may take this URL later. This is the only rule for the
      // URL (prisma/web#8889, which would have added it to vercel.json, was
      // closed). Drop it when a v8 page ships.
      {
        source: "/guides/upgrade-prisma-orm/v8",
        destination: "/guides/upgrade-prisma-orm",
        permanent: false,
      },
      {
        source: "/prisma-postgres/quickstart/prisma-next",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      // Management API endpoint pages renamed in March 2026 (#7592): the
      // generator now spells out each path parameter (`databases-id` became
      // `databases-by-database-id`). The section wildcard below keeps the old
      // slug, so these old URLs still 404 without an exact entry. Each entry
      // goes straight to the current page under /rest-api, for both the old
      // /management-api URL and the /rest-api URL it used to land on.
      {
        source: "/management-api/endpoints/connections/delete-connections",
        destination: "/rest-api/endpoints/connections/delete-connections-by-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/connections/delete-connections",
        destination: "/rest-api/endpoints/connections/delete-connections-by-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases-connections/delete-connections",
        destination: "/rest-api/endpoints/connections/delete-connections-by-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases-connections/delete-connections",
        destination: "/rest-api/endpoints/connections/delete-connections-by-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases-connections/get-databases-id-connections",
        destination:
          "/rest-api/endpoints/databases-connections/get-databases-by-database-id-connections",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases-connections/get-databases-id-connections",
        destination:
          "/rest-api/endpoints/databases-connections/get-databases-by-database-id-connections",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases-connections/post-databases-id-connections",
        destination:
          "/rest-api/endpoints/databases-connections/post-databases-by-database-id-connections",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases-connections/post-databases-id-connections",
        destination:
          "/rest-api/endpoints/databases-connections/post-databases-by-database-id-connections",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/database-backups/get-databases-id-backups",
        destination: "/rest-api/endpoints/database-backups/get-databases-by-database-id-backups",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/database-backups/get-databases-id-backups",
        destination: "/rest-api/endpoints/database-backups/get-databases-by-database-id-backups",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/database-usage/get-databases-id-usage",
        destination: "/rest-api/endpoints/database-usage/get-databases-by-database-id-usage",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/database-usage/get-databases-id-usage",
        destination: "/rest-api/endpoints/database-usage/get-databases-by-database-id-usage",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases/delete-databases-id",
        destination: "/rest-api/endpoints/databases/delete-databases-by-database-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases/delete-databases-id",
        destination: "/rest-api/endpoints/databases/delete-databases-by-database-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases/get-databases-id",
        destination: "/rest-api/endpoints/databases/get-databases-by-database-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases/get-databases-id",
        destination: "/rest-api/endpoints/databases/get-databases-by-database-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases/patch-databases-id",
        destination: "/rest-api/endpoints/databases/patch-databases-by-database-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases/patch-databases-id",
        destination: "/rest-api/endpoints/databases/patch-databases-by-database-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases/get-projects-id-databases",
        destination: "/rest-api/endpoints/databases/get-projects-by-project-id-databases",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases/get-projects-id-databases",
        destination: "/rest-api/endpoints/databases/get-projects-by-project-id-databases",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/databases/post-projects-id-databases",
        destination: "/rest-api/endpoints/databases/post-projects-by-project-id-databases",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/databases/post-projects-id-databases",
        destination: "/rest-api/endpoints/databases/post-projects-by-project-id-databases",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/integrations/delete-integrations",
        destination: "/rest-api/endpoints/integrations/delete-integrations-by-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/integrations/delete-integrations",
        destination: "/rest-api/endpoints/integrations/delete-integrations-by-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/integrations/delete-workspaces-id-integrations-id",
        destination:
          "/rest-api/endpoints/integrations/delete-workspaces-by-workspace-id-integrations-by-client-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/integrations/delete-workspaces-id-integrations-id",
        destination:
          "/rest-api/endpoints/integrations/delete-workspaces-by-workspace-id-integrations-by-client-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/integrations/get-workspaces-id-integrations",
        destination: "/rest-api/endpoints/integrations/get-workspaces-by-workspace-id-integrations",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/integrations/get-workspaces-id-integrations",
        destination: "/rest-api/endpoints/integrations/get-workspaces-by-workspace-id-integrations",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/projects/delete-projects",
        destination: "/rest-api/endpoints/projects/delete-projects-by-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/projects/delete-projects",
        destination: "/rest-api/endpoints/projects/delete-projects-by-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/projects/patch-projects",
        destination: "/rest-api/endpoints/projects/patch-projects-by-id",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/projects/patch-projects",
        destination: "/rest-api/endpoints/projects/patch-projects-by-id",
        permanent: true,
      },
      {
        source: "/management-api/endpoints/projects/post-projects-transfer",
        destination: "/rest-api/endpoints/projects/post-projects-by-id-transfer",
        permanent: true,
      },
      {
        source: "/rest-api/endpoints/projects/post-projects-transfer",
        destination: "/rest-api/endpoints/projects/post-projects-by-id-transfer",
        permanent: true,
      },
      // Moved or renamed docs pages that are still requested and returned 404.
      // Exact entries, ahead of the /orm/more/:path* wildcard below, which
      // would otherwise send the upgrade-guide URL to a page that does not exist.
      {
        source: "/postgres/extensions",
        destination: "/postgres/database/postgres-extensions",
        permanent: true,
      },
      { source: "/cli/mcp", destination: "/ai/tools/mcp-server", permanent: true },
      { source: "/ai/tools/server", destination: "/ai/tools/mcp-server", permanent: true },
      { source: "/quickstart", destination: "/getting-started", permanent: true },
      { source: "/prisma-postgres", destination: "/postgres", permanent: true },
      // Per-resource API keys were removed in March 2026 (#7608), when the docs
      // switched to connection strings; getting and using a connection string
      // is documented on the connecting-to-your-database page.
      {
        source: "/console/features/api-keys",
        destination: "/postgres/database/connecting-to-your-database",
        permanent: true,
      },
      {
        source: "/orm/more/upgrades/to-v7",
        destination: "/guides/upgrade-prisma-orm/v7",
        permanent: true,
      },
      {
        source: "/orm/v7/more/upgrades/to-v7",
        destination: "/guides/upgrade-prisma-orm/v7",
        permanent: true,
      },
      // The pre-v7 URL of the same page, which the /orm/core-concepts/:path+
      // wildcard below would otherwise send to the /orm/v7 URL above, one hop
      // short of the page.
      {
        source: "/orm/core-concepts/supported-databases/cockroachdb",
        destination: "/v7/prisma-orm/quickstart/cockroachdb",
        permanent: true,
      },
      {
        source: "/orm/v7/core-concepts/supported-databases/cockroachdb",
        destination: "/v7/prisma-orm/quickstart/cockroachdb",
        permanent: true,
      },
      {
        source: "/orm/v7/overview/databases/planetscale",
        destination: "/orm/v6/overview/databases/planetscale",
        permanent: true,
      },
      // Renamed sections still linked from older blog posts and changelog entries.
      { source: "/management-api", destination: "/rest-api", permanent: true },
      { source: "/management-api/:path*", destination: "/rest-api/:path*", permanent: true },
      { source: "/compute/cli-reference", destination: "/cli", permanent: true },
      // ── Prisma 7 URL cutover (DR-8687) ────────────────────────────────────
      // The Prisma 7 tree moved to /orm/v7 (and /v7, /cli/v7, /guides/v7).
      // Each old URL goes to the page on its own topic: the Prisma 8 page
      // where one covers that same single topic, otherwise its /v7 twin. A
      // Prisma 8 page that merges several old pages (Reading data covers CRUD,
      // select, filtering, sorting and pagination), covers only part of an old
      // page's topic, or describes a rebuilt feature (Prisma 8 migrations in
      // place of Prisma Migrate) is not a match, so those old URLs keep their
      // Prisma 7 content at /v7. /orm/prisma-schema has no /v7 page of its own
      // and goes to the first page of that folder. Every entry in this block
      // is permanent and reaches its page in one hop, and
      // scripts/retired-docs-redirects.test.ts pins each destination apart
      // from /cli/{migrate,dev,db,console}.
      // Pages that exist in both trees (/orm, /orm/reference/error-reference,
      // /cli, /cli/init, /getting-started,
      // /prisma-orm/quickstart/{postgresql,mongodb}, the converted framework
      // and runtime guides) keep their URL and now serve Prisma 8.
      {
        source: "/orm/prisma-client",
        destination: "/orm/v7/prisma-client",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/crud",
        destination: "/orm/v7/prisma-client/queries/crud",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/select-fields",
        destination: "/orm/v7/prisma-client/queries/select-fields",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/filtering-and-sorting",
        destination: "/orm/v7/prisma-client/queries/filtering-and-sorting",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/pagination",
        destination: "/orm/v7/prisma-client/queries/pagination",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/aggregation-grouping-summarizing",
        destination: "/orm/v7/prisma-client/queries/aggregation-grouping-summarizing",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/relation-queries",
        destination: "/orm/fundamentals/relations-and-joins",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/transactions",
        destination: "/orm/fundamentals/transactions",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/using-raw-sql",
        destination: "/orm/v7/prisma-client/using-raw-sql",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/type-safety",
        destination: "/orm/fundamentals/types",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema",
        destination: "/orm/v7/prisma-schema/overview",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema/overview",
        destination: "/orm/v7/prisma-schema/overview",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema/overview/data-sources",
        destination: "/orm/v7/prisma-schema/overview/data-sources",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema/overview/location",
        destination: "/orm/v7/prisma-schema/overview/location",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema/data-model/models",
        destination: "/orm/v7/prisma-schema/data-model/models",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema/data-model/relations",
        destination: "/orm/v7/prisma-schema/data-model/relations",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate",
        destination: "/orm/v7/prisma-migrate",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/getting-started",
        destination: "/orm/v7/prisma-migrate/getting-started",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/understanding-prisma-migrate/mental-model",
        destination: "/orm/v7/prisma-migrate/understanding-prisma-migrate/mental-model",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/workflows/development-and-production",
        destination: "/orm/v7/prisma-migrate/workflows/development-and-production",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/workflows/customizing-migrations",
        destination: "/orm/v7/prisma-migrate/workflows/customizing-migrations",
        permanent: true,
      },
      {
        source: "/prisma-orm/quickstart/prisma-postgres",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: true,
      },
      {
        source: "/prisma-orm/add-to-existing-project/prisma-postgres",
        destination: "/prisma-orm/add-to-existing-project/postgresql",
        permanent: true,
      },
      // Page-to-page: the rest of the Prisma 7 ORM tree. The wildcards in this
      // block take `:path+`, which needs at least one segment, so none of them
      // answers its bare prefix: an exact entry here or in vercel.json does.
      {
        source: "/orm/prisma-client/:path+",
        destination: "/orm/v7/prisma-client/:path+",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema/:path+",
        destination: "/orm/v7/prisma-schema/:path+",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/:path+",
        destination: "/orm/v7/prisma-migrate/:path+",
        permanent: true,
      },
      // Nested Prisma 7 core-concepts pages only. `:path*` also matched the
      // Prisma 8 hub at /orm/core-concepts (core-concepts.mdx) and sent it to
      // /orm/v7/core-concepts/, which has no index and 404s (prisma/orm#30136).
      {
        source: "/orm/core-concepts/:path+",
        destination: "/orm/v7/core-concepts/:path+",
        permanent: true,
      },
      // The v7 tree has no upgrading-to-prisma-8 page, so the catch-all below
      // sent this URL to a 404. The Prisma 8 upgrade guide is the hub at
      // /guides/upgrade-prisma-orm, as the upgrading-to-prisma-6 and -7 URLs go
      // to /guides/upgrade-prisma-orm/v6 and /v7.
      {
        source: "/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-8",
        destination: "/guides/upgrade-prisma-orm",
        permanent: true,
      },
      { source: "/orm/more/:path+", destination: "/orm/v7/more/:path+", permanent: true },
      // Prisma 7 folders that never had an index page. Their bare URLs 404, so
      // send each to the first page its meta.json lists. /orm/v7/more lists
      // "..." (every page, alphabetically) and goes to its releases page.
      {
        source: "/orm/v7/core-concepts",
        destination: "/orm/v7/core-concepts/data-modeling",
        permanent: true,
      },
      {
        source: "/orm/v7/prisma-schema",
        destination: "/orm/v7/prisma-schema/overview",
        permanent: true,
      },
      { source: "/orm/v7/more", destination: "/orm/v7/more/releases", permanent: true },
      {
        source: "/orm/v7/reference/preview-features",
        destination: "/orm/v7/reference/preview-features/client-preview-features",
        permanent: true,
      },
      {
        source: "/orm/reference/prisma-cli-reference",
        destination: "/orm/v7/reference/prisma-cli-reference",
        permanent: true,
      },
      {
        source: "/orm/reference/prisma-client-reference",
        destination: "/orm/v7/reference/prisma-client-reference",
        permanent: true,
      },
      {
        source: "/orm/reference/prisma-schema-reference",
        destination: "/orm/v7/reference/prisma-schema-reference",
        permanent: true,
      },
      {
        source: "/orm/reference/prisma-config-reference",
        destination: "/orm/v7/reference/prisma-config-reference",
        permanent: true,
      },
      {
        source: "/orm/reference/connection-urls",
        destination: "/orm/v7/reference/connection-urls",
        permanent: true,
      },
      {
        source: "/orm/reference/environment-variables-reference",
        destination: "/orm/v7/reference/environment-variables-reference",
        permanent: true,
      },
      {
        source: "/orm/reference/database-features",
        destination: "/orm/v7/reference/database-features",
        permanent: true,
      },
      {
        source: "/orm/reference/supported-databases",
        destination: "/orm/supported-databases",
        permanent: true,
      },
      {
        source: "/orm/reference/system-requirements",
        destination: "/orm/v7/reference/system-requirements",
        permanent: true,
      },
      {
        source: "/orm/reference/errors",
        destination: "/orm/v7/reference/errors",
        permanent: true,
      },
      {
        source: "/orm/reference/preview-features/:path+",
        destination: "/orm/v7/reference/preview-features/:path+",
        permanent: true,
      },
      // Page-to-page: Prisma 7 getting-started pages with no Prisma 8 equivalent.
      {
        source: "/prisma-orm/quickstart/cockroachdb",
        destination: "/v7/prisma-orm/quickstart/cockroachdb",
        permanent: true,
      },
      {
        source: "/prisma-orm/quickstart/mysql",
        destination: "/v7/prisma-orm/quickstart/mysql",
        permanent: true,
      },
      {
        source: "/prisma-orm/quickstart/planetscale",
        destination: "/v7/prisma-orm/quickstart/planetscale",
        permanent: true,
      },
      {
        source: "/prisma-orm/quickstart/sql-server",
        destination: "/v7/prisma-orm/quickstart/sql-server",
        permanent: true,
      },
      {
        source: "/prisma-orm/quickstart/sqlite",
        destination: "/v7/prisma-orm/quickstart/sqlite",
        permanent: true,
      },
      {
        source: "/prisma-orm/add-to-existing-project/cockroachdb",
        destination: "/v7/prisma-orm/add-to-existing-project/cockroachdb",
        permanent: true,
      },
      {
        source: "/prisma-orm/add-to-existing-project/mysql",
        destination: "/v7/prisma-orm/add-to-existing-project/mysql",
        permanent: true,
      },
      {
        source: "/prisma-orm/add-to-existing-project/planetscale",
        destination: "/v7/prisma-orm/add-to-existing-project/planetscale",
        permanent: true,
      },
      {
        source: "/prisma-orm/add-to-existing-project/sql-server",
        destination: "/v7/prisma-orm/add-to-existing-project/sql-server",
        permanent: true,
      },
      {
        source: "/prisma-orm/add-to-existing-project/sqlite",
        destination: "/v7/prisma-orm/add-to-existing-project/sqlite",
        permanent: true,
      },
      // Page-to-page: the classic prisma CLI (Prisma 7).
      { source: "/cli/generate", destination: "/cli/v7/generate", permanent: true },
      { source: "/cli/validate", destination: "/cli/v7/validate", permanent: true },
      { source: "/cli/format", destination: "/cli/v7/format", permanent: true },
      { source: "/cli/studio", destination: "/cli/v7/studio", permanent: true },
      { source: "/cli/debug", destination: "/cli/v7/debug", permanent: true },
      { source: "/cli/version", destination: "/cli/v7/version", permanent: true },
      // `:path*` also matches the empty string, so `/cli/migrate` used to
      // rewrite to `/cli/v7/migrate/` and pick up a second 308 for the trailing
      // slash. Exact entries answer the bare prefix in one hop; `:path+`
      // requires at least one segment, so the wildcards only handle real
      // sub-paths. `/cli/dev` itself is the current `dev` page (the Prisma
      // Composer command), so it has no exact entry: only its sub-paths, which
      // are Prisma 7 `prisma dev` subcommands, go to /cli/v7/dev.
      { source: "/cli/migrate", destination: "/cli/v7/migrate", permanent: true },
      { source: "/cli/migrate/:path+", destination: "/cli/v7/migrate/:path+", permanent: true },
      { source: "/cli/dev/:path+", destination: "/cli/v7/dev/:path+", permanent: true },
      { source: "/cli/db", destination: "/cli/v7/db", permanent: true },
      { source: "/cli/db/:path+", destination: "/cli/v7/db/:path+", permanent: true },
      { source: "/cli/console", destination: "/cli/v7/console", permanent: true },
      { source: "/cli/console/:path+", destination: "/cli/v7/console/:path+", permanent: true },
      // ───────────────────────────────────────────────────────────────────────
    ];
    // Each rule also answers its own `.md` form (see markdown-redirects.mjs).
    // The helper skips the two `basePath: false` rules.
    return withMarkdownSuffixes(redirects, { basePath: "/docs" });
  },
  async rewrites() {
    return [
      {
        source: "/sitemap",
        destination: "/sitemap.xml",
      },
      {
        source: "/:path*.mdx",
        destination: "/llms.mdx/:path*",
      },
      // Redirects run before this rewrite and never see its result, so each
      // redirect above answers its own `.md` form; see markdown-redirects.mjs.
      {
        source: "/:path*.md",
        destination: "/llms.mdx/:path*",
      },
    ];
  },
  basePath: "/docs",
  assetPrefix: "/docs-static",
  ...(composerBuild
    ? {
        cacheHandler: fileURLToPath(new URL("../../composer/next-cache.cjs", import.meta.url)),
        images: { customCacheHandler: true },
      }
    : {}),
  allowedDevOrigins,
  reactStrictMode: true,

  transpilePackages: ["@prisma/eclipse"],
  experimental: {
    ...composerNextConfig.experimental,
    globalNotFound: true,
  },
  // No Cache-Control here, deliberately. The SEO audit's TTFB finding invited a
  // short browser `max-age` with `stale-while-revalidate` on HTML, and the
  // platform does not allow it: measured on production (2026-09-14) every 200
  // from this zone comes back as exactly `public, max-age=0, must-revalidate`
  // — the prerendered reference page (`x-nextjs-prerender: 1`,
  // `x-vercel-cache: HIT`), the prerendered `/docs/llms-full.txt`, and the
  // dynamic `/docs/api/search` alike — while `/docs-static/_next/**` comes
  // back as `public,max-age=31536000,immutable`. Vercel normalises the
  // client-facing header for every function and ISR response and owns
  // freshness itself through `x-nextjs-stale-time: 300` plus on-demand
  // revalidation. Setting one here would either be overwritten or, if it were
  // not, would pin a merged docs change in readers' browsers for the window
  // with no purge path (a deployment clears the edge cache, not browser
  // caches). Not worth fighting; the TTFB work that is left is the multi-zone
  // proxy hop and regional cache misses, which are infra, not this config.
  async headers() {
    return [
      {
        // Next adds /docs; social crawlers can fetch cards without indexing them.
        source: "/og/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:path*",
        headers: [...securityHeaders, llmsTxtHeader],
      },
      {
        source: "/",
        headers: [...docsRootMarkdownHeaders, ...composerPublicDocumentHeaders],
      },
      {
        source:
          "/:path((?!api(?:/|$)|llms(?:\\.|/|$)|og(?:/|$)|rss\\.xml$|sitemap(?:\\.xml)?$|favicon\\.ico$|.*\\.[^/]+$).+)",
        headers: [...docsMarkdownHeaders, ...composerPublicDocumentHeaders],
      },
    ];
  },
};

export default withSentryConfig(withMDX(config), {
  org: "prisma-ch",
  project: "javascript-nextjs",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  tunnelRoute: "/monitoring",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  webpack: {
    automaticVercelMonitors: true,
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
