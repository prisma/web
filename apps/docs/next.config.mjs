import { securityHeaders } from "../../packages/ui/security-headers.mjs";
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
    return [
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
      { source: "/cli/build", destination: "/cli/service", permanent: true },
      { source: "/cli/composer", destination: "/cli/deploy", permanent: true },
      { source: "/cli/migration-apply", destination: "/cli/db-migrate", permanent: true },
      // CLI rc.9: the agent group is replaced by skills sync/list. No redirect
      // for the orm init page's move to /cli/orm-init: /cli/init is now the
      // top-level init command, so the source URL stays a page.
      { source: "/cli/agent", destination: "/cli/skills", permanent: true },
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
      { source: "/orm/versioning-and-support", destination: "/versioning-and-support", permanent: true },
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
      // Per-resource API keys were removed in March 2026 (#7608); service
      // tokens for the REST API are documented on its authentication page.
      {
        source: "/console/features/api-keys",
        destination: "/rest-api/authentication",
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
      // Pages with a Prisma 8 equivalent redirect to it (section owners'
      // maps: DR-8681 Fundamentals, DR-8680 Contract authoring, DR-8679 Data
      // modeling, PR #8025 Migrations, DR-8689 Guides). Every other page
      // redirects page-to-page to its /v7 twin. Pages that exist in both trees
      // (/orm, /orm/reference/error-reference, /cli, /cli/init, /getting-started,
      // /prisma-orm/quickstart/{postgresql,mongodb}, the converted framework
      // and runtime guides) keep their URL and now serve Prisma 8.
      {
        source: "/orm/prisma-client",
        destination: "/orm/fundamentals/reading-data",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/crud",
        destination: "/orm/fundamentals/reading-data",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/select-fields",
        destination: "/orm/fundamentals/reading-data",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/filtering-and-sorting",
        destination: "/orm/fundamentals/reading-data",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/pagination",
        destination: "/orm/fundamentals/reading-data",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/aggregation-grouping-summarizing",
        destination: "/orm/fundamentals/reading-data",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/relation-queries",
        destination: "/orm/fundamentals/relations-and-joins",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/queries/transactions",
        destination: "/orm/fundamentals/transactions",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/using-raw-sql",
        destination: "/orm/fundamentals/advanced-queries",
        permanent: false,
      },
      {
        source: "/orm/prisma-client/type-safety",
        destination: "/orm/contract-authoring/the-data-contract",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema",
        destination: "/orm/contract-authoring/the-data-contract",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema/overview",
        destination: "/orm/contract-authoring/psl-syntax",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema/overview/data-sources",
        destination: "/orm/contract-authoring/psl-syntax",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema/overview/location",
        destination: "/orm/contract-authoring/psl-syntax",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema/data-model/models",
        destination: "/orm/data-modeling",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema/data-model/relations",
        destination: "/orm/data-modeling/relational-databases",
        permanent: false,
      },
      {
        source: "/orm/prisma-migrate",
        destination: "/orm/migrations/how-migrations-work",
        permanent: false,
      },
      {
        source: "/orm/prisma-migrate/getting-started",
        destination: "/orm/migrations/how-migrations-work",
        permanent: false,
      },
      {
        source: "/orm/prisma-migrate/understanding-prisma-migrate/mental-model",
        destination: "/orm/migrations/the-migration-graph",
        permanent: false,
      },
      {
        source: "/orm/prisma-migrate/workflows/development-and-production",
        destination: "/orm/migrations/applying-a-migration",
        permanent: false,
      },
      {
        source: "/orm/prisma-migrate/workflows/customizing-migrations",
        destination: "/orm/migrations/editing-a-migration",
        permanent: false,
      },
      {
        source: "/prisma-orm/quickstart/prisma-postgres",
        destination: "/prisma-postgres/quickstart/prisma-orm",
        permanent: false,
      },
      {
        source: "/prisma-orm/add-to-existing-project/prisma-postgres",
        destination: "/prisma-orm/add-to-existing-project/postgresql",
        permanent: false,
      },
      // Page-to-page: the rest of the Prisma 7 ORM tree.
      {
        source: "/orm/prisma-client/:path*",
        destination: "/orm/v7/prisma-client/:path*",
        permanent: false,
      },
      {
        source: "/orm/prisma-schema/:path*",
        destination: "/orm/v7/prisma-schema/:path*",
        permanent: false,
      },
      {
        source: "/orm/prisma-migrate/:path*",
        destination: "/orm/v7/prisma-migrate/:path*",
        permanent: false,
      },
      // Nested Prisma 7 core-concepts pages only. `:path*` also matched the
      // Prisma 8 hub at /orm/core-concepts (core-concepts.mdx) and sent it to
      // /orm/v7/core-concepts/, which has no index and 404s (prisma/orm#30136).
      {
        source: "/orm/core-concepts/:path+",
        destination: "/orm/v7/core-concepts/:path+",
        permanent: false,
      },
      // The v7 tree has no upgrading-to-prisma-8 page, so the catch-all below
      // sent this URL to a 404. The ORM 8 upgrade guide is
      // /orm/coming-from-prisma-orm-7; /guides/upgrade-prisma-orm/v8 is the URL
      // the v3-v7 upgrade guides' pattern suggests.
      {
        source: "/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-8",
        destination: "/orm/coming-from-prisma-orm-7",
        permanent: false,
      },
      {
        source: "/guides/upgrade-prisma-orm/v8",
        destination: "/orm/coming-from-prisma-orm-7",
        permanent: false,
      },
      { source: "/orm/more/:path*", destination: "/orm/v7/more/:path*", permanent: false },
      // Prisma 7 folders that never had an index page. Their bare URLs 404, so
      // send them to the first page in each folder's meta.json.
      {
        source: "/orm/v7/core-concepts",
        destination: "/orm/v7/core-concepts/data-modeling",
        permanent: false,
      },
      {
        source: "/orm/v7/prisma-schema",
        destination: "/orm/v7/prisma-schema/overview",
        permanent: false,
      },
      { source: "/orm/v7/more", destination: "/orm/v7/more/releases", permanent: false },
      {
        source: "/orm/v7/reference/preview-features",
        destination: "/orm/v7/reference/preview-features/client-preview-features",
        permanent: false,
      },
      {
        source: "/orm/reference/prisma-cli-reference",
        destination: "/orm/v7/reference/prisma-cli-reference",
        permanent: false,
      },
      {
        source: "/orm/reference/prisma-client-reference",
        destination: "/orm/v7/reference/prisma-client-reference",
        permanent: false,
      },
      {
        source: "/orm/reference/prisma-schema-reference",
        destination: "/orm/v7/reference/prisma-schema-reference",
        permanent: false,
      },
      {
        source: "/orm/reference/prisma-config-reference",
        destination: "/orm/v7/reference/prisma-config-reference",
        permanent: false,
      },
      {
        source: "/orm/reference/connection-urls",
        destination: "/orm/v7/reference/connection-urls",
        permanent: false,
      },
      {
        source: "/orm/reference/environment-variables-reference",
        destination: "/orm/v7/reference/environment-variables-reference",
        permanent: false,
      },
      {
        source: "/orm/reference/database-features",
        destination: "/orm/v7/reference/database-features",
        permanent: false,
      },
      {
        source: "/orm/reference/supported-databases",
        destination: "/orm/supported-databases",
        permanent: true,
      },
      {
        source: "/orm/reference/system-requirements",
        destination: "/orm/v7/reference/system-requirements",
        permanent: false,
      },
      {
        source: "/orm/reference/errors/:path*",
        destination: "/orm/v7/reference/errors/:path*",
        permanent: false,
      },
      {
        source: "/orm/reference/preview-features/:path*",
        destination: "/orm/v7/reference/preview-features/:path*",
        permanent: false,
      },
      // Page-to-page: Prisma 7 getting-started pages with no Prisma 8 equivalent.
      {
        source: "/prisma-orm/quickstart/cockroachdb",
        destination: "/v7/prisma-orm/quickstart/cockroachdb",
        permanent: false,
      },
      {
        source: "/prisma-orm/quickstart/mysql",
        destination: "/v7/prisma-orm/quickstart/mysql",
        permanent: false,
      },
      {
        source: "/prisma-orm/quickstart/planetscale",
        destination: "/v7/prisma-orm/quickstart/planetscale",
        permanent: false,
      },
      {
        source: "/prisma-orm/quickstart/sql-server",
        destination: "/v7/prisma-orm/quickstart/sql-server",
        permanent: false,
      },
      {
        source: "/prisma-orm/quickstart/sqlite",
        destination: "/v7/prisma-orm/quickstart/sqlite",
        permanent: false,
      },
      {
        source: "/prisma-orm/add-to-existing-project/cockroachdb",
        destination: "/v7/prisma-orm/add-to-existing-project/cockroachdb",
        permanent: false,
      },
      {
        source: "/prisma-orm/add-to-existing-project/mysql",
        destination: "/v7/prisma-orm/add-to-existing-project/mysql",
        permanent: false,
      },
      {
        source: "/prisma-orm/add-to-existing-project/planetscale",
        destination: "/v7/prisma-orm/add-to-existing-project/planetscale",
        permanent: false,
      },
      {
        source: "/prisma-orm/add-to-existing-project/sql-server",
        destination: "/v7/prisma-orm/add-to-existing-project/sql-server",
        permanent: false,
      },
      {
        source: "/prisma-orm/add-to-existing-project/sqlite",
        destination: "/v7/prisma-orm/add-to-existing-project/sqlite",
        permanent: false,
      },
      // Page-to-page: the classic prisma CLI (Prisma 7).
      { source: "/cli/generate", destination: "/cli/v7/generate", permanent: false },
      { source: "/cli/validate", destination: "/cli/v7/validate", permanent: false },
      { source: "/cli/format", destination: "/cli/v7/format", permanent: false },
      { source: "/cli/studio", destination: "/cli/v7/studio", permanent: false },
      { source: "/cli/debug", destination: "/cli/v7/debug", permanent: false },
      { source: "/cli/version", destination: "/cli/v7/version", permanent: false },
      // `:path*` also matches the empty string, so `/cli/dev` used to rewrite to
      // `/cli/v7/dev/` and pick up a second 308 for the trailing slash. Exact
      // entries answer the bare prefix in one hop; `:path+` requires at least
      // one segment, so the wildcards only handle real sub-paths.
      { source: "/cli/migrate", destination: "/cli/v7/migrate", permanent: true },
      { source: "/cli/migrate/:path+", destination: "/cli/v7/migrate/:path+", permanent: true },
      { source: "/cli/dev", destination: "/cli/v7/dev", permanent: true },
      { source: "/cli/dev/:path+", destination: "/cli/v7/dev/:path+", permanent: true },
      { source: "/cli/db", destination: "/cli/v7/db", permanent: true },
      { source: "/cli/db/:path+", destination: "/cli/v7/db/:path+", permanent: true },
      { source: "/cli/console", destination: "/cli/v7/console", permanent: true },
      { source: "/cli/console/:path+", destination: "/cli/v7/console/:path+", permanent: true },
      // ───────────────────────────────────────────────────────────────────────
    ];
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
