import { securityHeaders } from "../../packages/ui/security-headers.mjs";
import { composerBuild, composerNextConfig } from "../../composer/next-config.mjs";
import { createMDX } from "fumadocs-mdx/next";
import { fileURLToPath } from "node:url";
import { mcpOAuthDiscoveryRewrites } from "./src/lib/mcp-oauth-discovery.mjs";

const withMDX = createMDX();

const DOCS_ORIGIN = process.env.NEXT_DOCS_ORIGIN || "https://docs.prisma.io";
const DOCS_ORIGIN_HOST = (() => {
  try {
    return new URL(DOCS_ORIGIN).hostname;
  } catch {
    return "docs.prisma.io";
  }
})();

const BLOG_ORIGIN = process.env.NEXT_BLOG_ORIGIN || "https://blog.prisma.io";
const BLOG_ORIGIN_HOST = (() => {
  try {
    return new URL(BLOG_ORIGIN).hostname;
  } catch {
    return "blog.prisma.io";
  }
})();

const imageRemoteHostnames = [
  "cdn.sanity.io",
  "prisma.io",
  "www.prisma.io",
  DOCS_ORIGIN_HOST,
  BLOG_ORIGIN_HOST,
];

if (
  process.env.NODE_ENV === "production" &&
  !composerBuild &&
  (!process.env.NEXT_DOCS_ORIGIN || !process.env.NEXT_BLOG_ORIGIN)
) {
  throw new Error(
    [
      !process.env.NEXT_DOCS_ORIGIN && "DOCS_ORIGIN is required in production",
      !process.env.NEXT_BLOG_ORIGIN && "BLOG_ORIGIN is required in production",
    ]
      .filter(Boolean)
      .join("; "),
  );
}

/**
 * The marketing pages that also have a Markdown rendition. Mirrors
 * AGENT_MARKDOWN_PATHS in src/lib/agent-markdown.ts;
 * src/lib/agent-markdown.test.ts asserts the two agree.
 */
const agentMarkdownPaths = [
  "/",
  "/orm",
  "/postgres",
  "/compute",
  "/pricing",
  "/studio",
  "/stack",
  "/enterprise",
  "/mcp",
  "/postgres/free-postgresql-hosting",
  "/compare",
  "/compare/convex",
  "/compare/kysely",
  "/compare/mongoose",
  "/compare/neon",
  "/compare/neon-vs-planetscale",
  "/compare/neon-vs-supabase",
  "/compare/planetscale-vs-supabase",
  "/compare/planetscale",
  "/compare/supabase",
  "/compare/vercel-neon-drizzle",
];

/**
 * Content-negotiation headers for the pages above.
 *
 * `Link` advertises the Markdown rendition to agents that read headers rather
 * than guessing at a suffix, the same way apps/docs advertises
 * `/docs/:path.md`. The homepage's rendition is `/index.md`, since `/.md` is
 * not a URL anybody would type.
 *
 * `Vary: Accept` says the same URL has an HTML and a Markdown variant, so a
 * shared cache must key them apart. Under `next start` it does not reach the
 * client on these pages: Next writes its own RSC `Vary` onto an
 * app-router response after both `headers()` and middleware headers have been
 * merged, and neither survives it (measured; a middleware `append` was tried
 * and dropped the same way, and apps/docs does not set it at all). It is
 * declared here anyway because the Markdown responses carry `Vary: Accept`
 * themselves, which is the direction that matters — a cache will not hand a
 * stored Markdown response to a browser — and because this is the right place
 * for it the moment Next stops overwriting it or Vercel's routing layer
 * applies it after the origin responds.
 */
function agentMarkdownHeaders(path) {
  const markdownPath = path === "/" ? "/index.md" : `${path}.md`;

  return {
    source: path,
    headers: [
      { key: "Vary", value: "Accept" },
      {
        key: "Link",
        value: `<${markdownPath}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="llms-txt"`,
      },
    ],
  };
}

/**
 * The product guides in content/answers, at `/postgres/<slug>` and
 * `/compute/<slug>`, get the same two headers, with each guide's own `.md`
 * URL in the `Link`. A guide URL is one lowercase, hyphenated slug segment
 * that is not one of the static routes beside the guides. Keep the reserved
 * segments in step with `ANSWER_PAGE_RESERVED_SEGMENTS` and `getAnswerPagePath`
 * in src/lib/agent-markdown.ts; src/lib/answer-page-markdown.test.ts checks
 * that the two agree.
 */
export const ANSWER_PAGE_HEADER_SOURCES = {
  postgres:
    "/postgres/:slug((?!(?:guides|hipaa|free-postgresql-hosting)$)[a-z0-9]+(?:-[a-z0-9]+)*)",
  compute: "/compute/:slug((?!(?:guides)$)[a-z0-9]+(?:-[a-z0-9]+)*)",
};

function answerPageMarkdownHeaders([product, source]) {
  return {
    source,
    headers: [
      { key: "Vary", value: "Accept" },
      {
        key: "Link",
        value: `</${product}/:slug.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="llms-txt"`,
      },
    ],
  };
}

const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "localhost,127.0.0.1,192.168.1.48")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  ...composerNextConfig,
  ...(composerBuild
    ? { cacheHandler: fileURLToPath(new URL("../../composer/next-cache.cjs", import.meta.url)) }
    : {}),
  reactCompiler: true,
  assetPrefix: "/site-static",
  allowedDevOrigins,
  reactStrictMode: true,
  images: {
    ...(composerBuild ? { customCacheHandler: true } : {}),
    unoptimized: false,
    remotePatterns: imageRemoteHostnames.map((hostname) => ({
      protocol: "https",
      hostname,
    })),
  },
  transpilePackages: ["@prisma/eclipse"],
  async redirects() {
    return [
      // Previously configured only in the Vercel dashboard. Export these so
      // the Composer gateway keeps the same canonical-host behavior too.
      {
        source: "/:path*",
        has: [{ type: "host", value: "prisma.io" }],
        destination: "https://www.prisma.io/:path*",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "host", value: "docs.prisma.io" }],
        destination: "https://www.prisma.io/docs",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "host", value: "blog.prisma.io" }],
        destination: "https://www.prisma.io/blog",
        permanent: false,
      },
      // ChatGPT ads landing pages (src/app/lp): noindex, linked only from the
      // ads. `utm_term=lp-<slug>` names the landing variant on every tagged
      // visit, so signups split by page even when variants share an ad
      // campaign. The redirect is a no-op when the ad URL is complete (see the
      // campaign URL in each page.tsx) and keeps the ad's own params and
      // `oppref`. A visit with no `utm_source` at all is left alone: it is not
      // evidence of a paid click, so the Console link falls back to
      // `ref=prisma.io/lp/<slug>` like any other direct visit.
      ...["compute", "postgres", "free", "1000-databases", "providers"].map((slug) => ({
        source: `/lp/${slug}`,
        has: [{ type: "query", key: "utm_source" }],
        missing: [{ type: "query", key: "utm_term" }],
        destination: `/lp/${slug}?utm_term=lp-${slug}`,
        permanent: false,
      })),
      // The free Postgres page lives at /postgres/free-postgresql-hosting.
      // Earlier URLs keep a permanent redirect onto that page. The HTML
      // sources do not match the .md rendition, which is rewritten to
      // /llms.mdx separately, so the old Markdown URL is redirected too.
      {
        source: "/free-postgresql-database",
        destination: "/postgres/free-postgresql-hosting",
        permanent: true,
      },
      {
        source: "/free-postgresql-hosting",
        destination: "/postgres/free-postgresql-hosting",
        permanent: true,
      },
      {
        source: "/free-postgresql-hosting.md",
        destination: "/postgres/free-postgresql-hosting.md",
        permanent: true,
      },
      // Short URL for the free Postgres page, with its Markdown rendition.
      {
        source: "/postgres/free",
        destination: "/postgres/free-postgresql-hosting",
        permanent: true,
      },
      {
        source: "/postgres/free.md",
        destination: "/postgres/free-postgresql-hosting.md",
        permanent: true,
      },
      { source: "/lp/start", destination: "/postgres", permanent: false },
      // `/hipaa` used to redirect to `/postgres/hipaa` as a short URL for the
      // organic page. It's now its own standalone paid-traffic ad landing
      // page (apps/site/src/app/hipaa), noindex, with the organic
      // `/postgres/hipaa` keeping the canonical SEO ranking.
      // Search Console 404s: published docs URLs missing the /docs base path.
      { source: "/ai/mcp-tools", destination: "/docs/ai/mcp-tools", permanent: true },
      { source: "/composer", destination: "/docs/composer", permanent: true },
      {
        source: "/postgres/npx-create-db",
        destination: "/docs/postgres/npx-create-db",
        permanent: true,
      },
      // Prisma ORM 7 pages that moved to /docs/orm/v7. The general rule below would
      // send them to the old docs URL, which redirects again. Each destination is
      // the one the docs app gives that old URL; scripts/redirect-chains.test.ts
      // fails when a moved page is missing here.
      {
        source: "/orm/prisma-client/queries/relation-queries:md([.]md|)",
        destination: "/docs/orm/fundamentals/relations-and-joins:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/transactions:md([.]md|)",
        destination: "/docs/orm/fundamentals/transactions:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/type-safety:md([.]md|)",
        destination: "/docs/orm/fundamentals/types:md",
        permanent: true,
      },
      {
        source: "/orm/reference/supported-databases:md([.]md|)",
        destination: "/docs/orm/supported-databases:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-schema:md([.]md|)",
        destination: "/docs/orm/v7/prisma-schema/overview:md",
        permanent: true,
      },
      {
        source: "/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-8:md([.]md|)",
        destination: "/docs/guides/upgrade-prisma-orm:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/workflows/expand-and-contract:md([.]md|)",
        destination: "/docs/guides/v7/database/data-migration:md",
        permanent: true,
      },
      {
        source: "/orm/core-concepts/supported-databases/cockroachdb:md([.]md|)",
        destination: "/docs/v7/prisma-orm/quickstart/cockroachdb:md",
        permanent: true,
      },
      {
        source:
          "/orm/core-concepts/:page((?:api-patterns|data-modeling|supported-databases|supported-databases/(?:database-drivers|mongodb|mysql|postgresql|sql-server|sqlite))(?:[.]md)?)",
        destination: "/docs/orm/v7/core-concepts/:page",
        permanent: true,
      },
      {
        source:
          "/orm/more/:page((?:best-practices|dev-environment|releases|comparisons/(?:prisma-and-drizzle|prisma-and-mongoose|prisma-and-sequelize|prisma-and-typeorm)|dev-environment/(?:editor-setup|environment-variables)|troubleshooting/(?:bundler-issues|check-constraints|graphql-autocompletion|many-to-many-relations|nextjs|nuxt|raw-sql-comparisons|typescript-performance))(?:[.]md)?)",
        destination: "/docs/orm/v7/more/:page",
        permanent: true,
      },
      {
        source: "/orm/prisma-client:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client:md",
        permanent: true,
      },
      {
        source:
          "/orm/prisma-client/:page((?:client-extensions|special-fields-and-types|using-raw-sql|client-extensions/(?:client|extension-examples|model|query|result|shared-extensions|type-utilities)|client-extensions/shared-extensions/permit-rbac|debugging-and-troubleshooting/(?:debugging|handling-exceptions-and-errors)|deployment/(?:caveats-when-deploying-to-aws-platforms|deploy-database-changes-with-prisma-migrate|deploy-migrations-from-a-local-environment|deploy-prisma)|deployment/edge/(?:deploy-to-cloudflare|deploy-to-deno-deploy|deploy-to-vercel|overview)|deployment/serverless/(?:deploy-to-aws-lambda|deploy-to-azure-functions|deploy-to-netlify|deploy-to-vercel)|deployment/traditional/(?:deploy-to-flyio|deploy-to-heroku|deploy-to-koyeb|deploy-to-railway|deploy-to-render|deploy-to-sevalla)|observability-and-logging/(?:logging|opentelemetry-tracing|sql-comments)|queries/(?:aggregation-grouping-summarizing|crud|excluding-fields|filtering-and-sorting|full-text-search|pagination|select-fields)|queries/advanced/query-optimization-performance|setup-and-configuration/(?:custom-model-and-field-names|database-polyfills|databases-connections|error-formatting|generating-prisma-client|introduction|read-replicas)|setup-and-configuration/databases-connections/(?:connection-management|connection-pool|pgbouncer)|special-fields-and-types/(?:composite-types|null-and-undefined|working-with-composite-ids-and-constraints|working-with-json-fields|working-with-scalar-lists-arrays)|testing/(?:integration-testing|unit-testing)|type-safety/(?:operating-against-partial-structures-of-model-types|prisma-type-system)|using-raw-sql/(?:raw-queries|safeql|typedsql))(?:[.]md)?)",
        destination: "/docs/orm/v7/prisma-client/:page",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate:md([.]md|)",
        destination: "/docs/orm/v7/prisma-migrate:md",
        permanent: true,
      },
      {
        source:
          "/orm/prisma-migrate/:page((?:getting-started|understanding-prisma-migrate/(?:limitations-and-known-issues|mental-model|migration-histories|shadow-database)|workflows/(?:baselining|customizing-migrations|development-and-production|generating-down-migrations|native-database-functions|native-database-types|patching-and-hotfixing|prototyping-your-schema|seeding|squashing-migrations|troubleshooting|unsupported-database-features))(?:[.]md)?)",
        destination: "/docs/orm/v7/prisma-migrate/:page",
        permanent: true,
      },
      {
        source:
          "/orm/prisma-schema/:page((?:introspection|overview|postgresql-extensions|data-model/(?:database-mapping|externally-managed-tables|indexes|models|multi-schema|relations|table-inheritance|unsupported-database-features|views)|data-model/relations/(?:many-to-many-relations|one-to-many-relations|one-to-one-relations|referential-actions|relation-mode|self-relations|troubleshooting-relations)|overview/(?:data-sources|generators|location))(?:[.]md)?)",
        destination: "/docs/orm/v7/prisma-schema/:page",
        permanent: true,
      },
      {
        source:
          "/orm/reference/:page((?:connection-urls|database-features|environment-variables-reference|errors|prisma-cli-reference|prisma-client-reference|prisma-config-reference|prisma-schema-reference|system-requirements|preview-features/(?:cli-preview-features|client-preview-features))(?:[.]md)?)",
        destination: "/docs/orm/v7/reference/:page",
        permanent: true,
      },
      // Prisma ORM 6 pages that were later moved, merged or kept under /docs/orm/v6.
      {
        source:
          "/orm/prisma-client/:page((?:setup-and-configuration/no-rust-engine|deployment/traditional|debugging-and-troubleshooting/troubleshooting-binary-size-issues|queries/computed-fields|queries/custom-models|queries/custom-validation|queries/case-sensitivity)(?:[.]md)?)",
        destination: "/docs/orm/v6/prisma-client/:page",
        permanent: true,
      },
      {
        source:
          "/orm/overview/:page((?:introduction/what-is-prisma|introduction/data-modeling|introduction/why-prisma|introduction/should-you-use-prisma|prisma-in-your-stack/graphql|prisma-in-your-stack/is-prisma-an-orm|prisma-in-your-stack/rest|prisma-in-your-stack/fullstack|databases/neon|databases/cloudflare-d1|databases/supabase|databases/cockroachdb|databases/planetscale|databases/sql-server/sql-server-docker|databases/sql-server/sql-server-local|beyond-prisma-orm)(?:[.]md)?)",
        destination: "/docs/orm/v6/overview/:page",
        permanent: true,
      },
      {
        source:
          "/orm/more/ai-tools/:page((?:github-copilot|windsurf|cursor|tabnine|chatgpt)(?:[.]md)?)",
        destination: "/docs/ai/tools/:page",
        permanent: true,
      },
      {
        source:
          "/orm/:version(v7/|)more/:page((?:upgrades/preview-features|upgrades/from-v1|upgrades/older-versions|internals/engines)(?:[.]md)?)",
        destination: "/docs/orm/v6/more/:page",
        permanent: true,
      },
      {
        source:
          "/orm/prisma-migrate/:page((?:understanding-prisma-migrate/legacy-migrate)(?:[.]md)?)",
        destination: "/docs/orm/v6/prisma-migrate/:page",
        permanent: true,
      },
      {
        source:
          "/orm/overview/databases/:db((?:database-drivers|postgresql|mysql|mongodb|sqlite|sql-server)(?:[.]md)?)",
        destination: "/docs/orm/v7/core-concepts/supported-databases/:db",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/setup-and-configuration/instantiate-prisma-client:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client/setup-and-configuration/introduction:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/type-safety/prisma-validator:md([.]md|)",
        destination: "/docs/orm/contract-authoring/the-data-contract:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/observability-and-logging/metrics:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client/observability-and-logging/logging:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/deployment/edge:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client/deployment/edge/overview:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/deployment/deploy-to-a-different-os:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client/deployment/deploy-prisma:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/deployment/module-bundlers:md([.]md|)",
        destination: "/docs/orm/v7/more/troubleshooting/bundler-issues:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/deployment/serverless:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-vercel:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/testing:md([.]md|)",
        destination: "/docs/orm/v7/prisma-client/testing/unit-testing:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-client/queries/query-optimization-performance:md([.]md|)",
        destination:
          "/docs/orm/v7/prisma-client/queries/advanced/query-optimization-performance:md",
        permanent: true,
      },
      {
        source: "/orm/overview/databases/turso:md([.]md|)",
        destination: "/docs/orm/v7/core-concepts/supported-databases/sqlite:md",
        permanent: true,
      },
      {
        source:
          "/orm/prisma-schema/data-model/relations/referential-actions/special-rules-for-referential-actions:md([.]md|)",
        destination:
          "/docs/orm/v7/prisma-schema/data-model/relations/referential-actions:md#special-rules-for-sql-server-and-mongodb",
        permanent: true,
      },
      {
        source: "/orm/more/upgrades/to-v7:md([.]md|)",
        destination: "/docs/guides/upgrade-prisma-orm/v7:md",
        permanent: true,
      },
      {
        source: "/orm/reference/preview-features:md([.]md|)",
        destination: "/docs/orm/v7/reference/preview-features/client-preview-features:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/workflows/data-migration:md([.]md|)",
        destination: "/docs/orm/migrations/editing-a-migration:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/workflows/team-development:md([.]md|)",
        destination: "/docs/guides/database/schema-changes:md",
        permanent: true,
      },
      {
        source: "/orm/prisma-migrate/understanding-prisma-migrate/overview:md([.]md|)",
        destination: "/docs/orm/migrations/the-migration-graph:md",
        permanent: true,
      },
      {
        source: "/orm/tools/prisma-studio:md([.]md|)",
        destination: "/docs/studio/getting-started:md",
        permanent: true,
      },
      {
        source: "/orm/tools/prisma-cli:md([.]md|)",
        destination: "/docs/orm/v7/reference/prisma-cli-reference:md",
        permanent: true,
      },
      // Every page below /orm lives in the docs. `:path+` leaves the /orm
      // product page alone, and a path the docs don't have still ends in a 404.
      { source: "/orm/:path+", destination: "/docs/orm/:path+", permanent: true },
      // TODO(paradedb-hidden): the ParadeDB extension page is temporarily
      // hidden. Remove this rule when it is listed again.
      { source: "/extensions/paradedb", destination: "/extensions", permanent: false },
      // 2026 rebrand: old-site URLs whose content moved in the redesign IA.
      { source: "/about", destination: "/company", permanent: true },
      { source: "/careers", destination: "/company/careers", permanent: true },
      { source: "/case-studies", destination: "/customers", permanent: true },
      { source: "/showcase", destination: "/customers", permanent: true },
      { source: "/privacy", destination: "/legal/privacy", permanent: true },
      { source: "/terms", destination: "/legal/terms", permanent: true },
      { source: "/sla", destination: "/legal/sla", permanent: true },
      { source: "/security", destination: "/legal/security-and-compliance", permanent: true },
      { source: "/startups", destination: "/programs/startups", permanent: true },
      { source: "/partners", destination: "/affiliates", permanent: true },
      // The affiliate terms are section 23 of the Terms of Service (no
      // separate agreement); Tolt's terms URL still points at /partners/tos.
      {
        source: "/partners/tos",
        destination: "/legal/terms#23.-affiliate-program",
        permanent: true,
      },
      // The partner page became the Prisma Affiliate Program at /affiliates.
      { source: "/programs/partners", destination: "/affiliates", permanent: true },
      { source: "/oss-friends", destination: "/programs/oss-friends", permanent: true },
      // Template gallery renamed to /apps.
      { source: "/templates", destination: "/apps", permanent: true },
      // ORM feature marketing absorbed by the new /orm product page.
      { source: "/client", destination: "/orm", permanent: true },
      { source: "/typedsql", destination: "/orm", permanent: true },
      { source: "/migrate", destination: "/orm", permanent: true },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "prisma.studio",
          },
        ],
        destination: "https://www.prisma.io/studio",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "prismagraphql.com",
          },
        ],
        destination: "https://www.prisma.io/:path*",
        permanent: true,
      },
      // The www. variants are separate entries on purpose: a host value is
      // matched as an anchored pattern (^value$), so the bare-host entry above
      // never matches the www. variant, and a literal value can be checked at
      // a glance where a pattern cannot.
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.prismagraphql.com",
          },
        ],
        destination: "https://www.prisma.io/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "prisma.sh",
          },
        ],
        destination: "https://www.prisma.io/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.prisma.sh",
          },
        ],
        destination: "https://www.prisma.io/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "jobs.prisma.io",
          },
        ],
        destination: "https://www.prisma.io/careers",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "careers.prisma.io",
          },
        ],
        destination: "https://www.prisma.io/careers",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "dataguide.prisma.io",
          },
        ],
        destination: "https://www.prisma.io/dataguide",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "slack.prisma.io",
          },
        ],
        destination: "https://pris.ly/discord",
        permanent: true,
      },
      {
        permanent: true,
        source: "/blog/introducing-graphql-playground-f1e0a018f05d",
        destination: "/blog/prisma-and-graphql-mfl5y2r7t49c",
      },
      {
        permanent: true,
        source: "/blog/introduction-to-databases-jmt9jwidtc2a",
        destination: "https://www.prisma.io/dataguide/intro/what-are-databases",
      },
      {
        permanent: true,
        source: "/blog/comparison-of-database-models-1iz9u29nwn37",
        destination: "https://www.prisma.io/dataguide/intro/comparing-database-types",
      },
      {
        permanent: true,
        source: "/blog/comparing-sql-query-builders-and-orms-dkuixe3aa5a2",
        destination:
          "https://www.prisma.io/dataguide/types/relational/comparing-sql-query-builders-and-orms",
      },
      {
        permanent: true,
        source: "/tutorials/postgres-why-choose-postgres-db08",
        destination: "https://www.prisma.io/dataguide/postgresql/benefits-of-postgresql",
      },
      {
        permanent: true,
        source: "/blog/ways-to-host-postgresql-w0xrhqqgp4zp",
        destination: "https://www.prisma.io/dataguide/postgresql/5-ways-to-host-postgresql",
      },
      {
        permanent: true,
        source: "/tutorials/postgres-connecting-to-databases-db05",
        destination:
          "https://www.prisma.io/dataguide/postgresql/connecting-to-postgresql-databases",
      },
      {
        permanent: true,
        source: "/tutorials/postgres-configuring-user-authentication-db06",
        destination:
          "/dataguide/postgresql/authentication-and-authorization/configuring-user-authentication",
      },
      {
        permanent: true,
        source: "/tutorials/postgres-create-databases-and-tables-db01",
        destination:
          "https://www.prisma.io/dataguide/postgresql/create-and-delete-databases-and-tables",
      },
      {
        permanent: true,
        source: "/tutorials/postgres-introduction-to-data-types-db02",
        destination: "https://www.prisma.io/dataguide/postgresql/introduction-to-data-types",
      },
      {
        permanent: true,
        source: "/tutorials/postgres-introduction-to-column-and-table-constraints-db03",
        destination: "https://www.prisma.io/dataguide/postgresql/column-and-table-constraints",
      },
      {
        permanent: true,
        source: "/blog/modern-backend-1-tsjs1ps7kip1",
        destination:
          "/blog/backend-prisma-typescript-orm-with-postgresql-data-modeling-tsjs1ps7kip1",
      },
      {
        permanent: true,
        source: "/blog/modern-backend-2-dcba1ps7kip3",
        destination:
          "/blog/backend-prisma-typescript-orm-with-postgresql-rest-api-validation-dcba1ps7kip3",
      },
      {
        permanent: true,
        source: "/blog/prisma-the-complete-orm-inw24qjeawmb",
        // The unversioned /docs/orm/overview/... path is redirected on to v6.
        destination: "/docs/orm/v6/overview/introduction/why-prisma",
      },
      {
        permanent: true,
        source: "/blog/comparison-prisma-typeorm-A9nlX0Pb5G1X",
        destination: "/docs/orm/v7/more/comparisons/prisma-and-typeorm",
      },
      // v1.prisma.io/forum and /tutorials 404. Exact /tutorials/postgres-* rules above still win.
      {
        permanent: true,
        source: "/forum/:any*",
        destination: "/community",
      },
      {
        permanent: true,
        source: "/tutorials/:any*",
        destination: "/docs/guides",
      },
      {
        permanent: true,
        source: "/docs/1.:any*/:any2*",
        destination: "https://v1.prisma.io/docs/1.:any*/:any2*",
      },
      {
        permanent: true,
        source: "/admin",
        destination: "https://github.com/prisma/studio",
      },
      {
        permanent: true,
        source: "/with-db-microservices",
        destination: "https://www.prisma.io",
      },
      {
        permanent: true,
        source: "/with-graphql",
        destination: "/docs/orm/v6/overview/prisma-in-your-stack/graphql",
      },
      {
        permanent: true,
        source: "/with-rest",
        destination: "/docs/orm/v7/core-concepts/api-patterns",
      },
      {
        permanent: true,
        source: "/client/client-javascript",
        destination: "/docs/orm/v7/reference/prisma-client-reference",
      },
      {
        permanent: true,
        source: "/client/client-typescript",
        destination: "/docs/orm/v7/reference/prisma-client-reference",
      },
      {
        permanent: true,
        source: "/client/client-go",
        destination: "https://github.com/prisma/prisma-client-go",
      },
      {
        permanent: true,
        source: "/features/bindings",
        destination: "/docs/orm/v6/overview/prisma-in-your-stack/graphql",
      },
      {
        permanent: true,
        source: "/features/data-modeling",
        destination: "/docs/orm/v6/overview/introduction/data-modeling",
      },
      {
        permanent: true,
        source: "/features/databases",
        destination: "/docs/orm/v7/core-concepts/supported-databases",
      },
      {
        permanent: true,
        source: "/features/graphql-api",
        destination: "/docs/orm/v6/overview/prisma-in-your-stack/graphql",
      },
      {
        permanent: true,
        source: "/features/query-engine",
        destination: "/docs/orm/v6/overview/prisma-in-your-stack/graphql",
      },
      {
        permanent: true,
        source: "/blog/prisma-admin-beta-pai5lah43soe",
        destination: "https://github.com/prisma/studio",
      },
      {
        permanent: true,
        source: "/blog/mongodb-preview-ow4wahkekaep",
        destination: "https://github.com/prisma/orm/issues/1277",
      },
      {
        permanent: true,
        source: "/blog/heroku-integration-homihof6eifi",
        destination:
          "https://www.prisma.io/docs/orm/v7/prisma-client/deployment/traditional/deploy-to-heroku",
      },
      {
        permanent: true,
        source: "/blog/prisma-now-supports-postgres-aad74ba479cb",
        destination: "/docs/orm/v7/core-concepts/supported-databases/postgresql",
      },
      {
        permanent: true,
        source: "/blog/introducing-prisma-cloud-a-graphql-database-platform-ed591baa8737",
        destination: "https://app.prisma.io",
      },
      {
        permanent: true,
        source: "/blog/introducing-prisma-1ff423fd629e",
        destination: "https://www.prisma.io/blog/announcing-prisma-2-n0v98rzc8br1",
      },
      {
        permanent: true,
        source: "/dataguide/postgresql/configuring-user-authentication",
        destination:
          "/dataguide/postgresql/authentication-and-authorization/configuring-user-authentication",
      },
      {
        permanent: true,
        source:
          "/dataguide/database-tools/top-nodejs-orms-query-builders-and-database-libraries-in-2020",
        destination:
          "/dataguide/database-tools/top-nodejs-orms-query-builders-and-database-libraries",
      },
      // These five moved again, so they skip the /data-platform step.
      { source: "/dataplatform/accelerate", destination: "/docs/accelerate", permanent: true },
      { source: "/dataplatform/optimize", destination: "/docs/query-insights", permanent: true },
      { source: "/dataplatform/pulse", destination: "/postgres", permanent: true },
      { source: "/dataplatform/proxy", destination: "/", permanent: true },
      {
        source: "/dataplatform/data-contracts",
        destination: "/docs/orm/contract-authoring/the-data-contract",
        permanent: true,
      },
      {
        source: "/dataplatform/:any*",
        destination: "/data-platform/:any*",
        permanent: true,
      },
      // Point straight at the final 200 destination, matching vercel.json:
      // Accelerate keeps its docs until it retires on December 8, 2026, and
      // Optimize was replaced by Query Insights (there is no /optimize page in
      // apps/docs). /pulse goes to /postgres.
      {
        source: "/data-platform/accelerate",
        destination: "/docs/accelerate",
        permanent: true,
      },
      {
        source: "/data-platform/pulse",
        destination: "/postgres",
        permanent: true,
      },
      {
        source: "/data-platform/optimize",
        destination: "/docs/query-insights",
        permanent: true,
      },
      {
        source: "/data-platform",
        destination: "https://console.prisma.io",
        permanent: true,
      },
      {
        source: "/optimise",
        destination: "/docs/query-insights",
        permanent: true,
      },
      {
        source: "/prisma-enterprise",
        destination: "/enterprise",
        permanent: true,
      },
      {
        source: "/prisma-in-your-ecosystem",
        destination: "/stack",
        permanent: true,
      },
      {
        source: "/prisma-in-your-stack",
        destination: "/stack",
        permanent: true,
      },
      {
        source: "/jobs",
        destination: "/company/careers",
        permanent: true,
      },
      {
        source: "/cloud",
        destination: "https://app.prisma.io",
        permanent: true,
      },
      {
        source: "/mongodblaunch",
        destination: "/mongodb",
        permanent: true,
      },
      {
        source: "/mongodb-launch",
        destination: "/mongodb",
        permanent: true,
      },
      {
        source: "/turso",
        destination: "https://pris.ly/turso",
        permanent: false,
      },
      {
        source: "/ambassador",
        destination: "/affiliates",
        permanent: true,
      },
      {
        source: "/changelogs",
        destination: "/changelog",
        permanent: true,
      },
      {
        source: "/login",
        destination: "https://console.prisma.io/login",
        permanent: true,
      },
      {
        source: "/sign-up",
        destination: "https://console.prisma.io/sign-up",
        permanent: true,
      },
      {
        source: "/pulse",
        destination: "/postgres",
        permanent: true,
      },
      {
        source: "/blog/prisma-studio-3rtf78dg99fe",
        // /docs/orm/tools/prisma-studio is redirected on to the Studio docs.
        destination: "/docs/studio/getting-started",
        permanent: true,
      },
      {
        source: "/blog/fullstack-remix-prisma-mongodb-1-7D0BfTXBmB6r",
        destination: "/docs/guides/frameworks/react-router-7",
        permanent: true,
      },
      {
        source: "/blog/series/fullstack-nextjs-and-graphql-md1tczpfz1",
        destination: "/docs/guides/frameworks/nextjs",
        permanent: true,
      },
      {
        source: "/blog/performance-engineering-aeduv0rei0jk",
        // /blog/optimize-now-generally-available is redirected to /blog by the
        // blog zone, so go there directly.
        destination: "/blog",
        permanent: true,
      },
      {
        source: "/:path*", // Match all routes under playground.prisma.io
        has: [
          {
            type: "host",
            value: "playground.prisma.io",
          },
        ],
        destination: "https://prisma.io/playground", // Redirect everything to this URL
        permanent: false, // Use true for a 301 permanent redirect
      },
      {
        permanent: true,
        source: "/blog/build-a-video-processing-pipeline",
        destination: "https://www.prisma.io/docs/postgres",
      },
      {
        permanent: true,
        source: "/blog/build-real-time-durable-workflows-with-pulse-and-inngest",
        destination: "https://www.prisma.io/docs/postgres",
      },
      {
        permanent: true,
        source: "/blog/increased-security-static-ip-support-prisma-pulse",
        destination: "https://www.prisma.io/docs/postgres",
      },
      {
        permanent: true,
        source: "/blog/prisma-pulse-introducing-delivery-guarantees-for-database-change-events",
        destination: "https://www.prisma.io/docs/postgres",
      },
      {
        permanent: true,
        source: "/blog/introducing-pulse-jtu4UPC8ujy4",
        destination: "https://www.prisma.io/docs/postgres",
      },
      {
        permanent: true,
        source: "/blog/build-a-real-time-app-with-nextjs-socketio-and-prisma-postgres",
        destination: "https://www.prisma.io/docs/postgres",
      },
      {
        permanent: true,
        source: "/blog/prisma-pulse-in-general-availability",
        destination: "https://www.prisma.io/docs/postgres",
      },
    ];
  },

  async rewrites() {
    const crossZone = (rule) => !composerBuild || !/^\/(docs|blog)(?:[/:.-]|$)/.test(rule.source);
    return {
      beforeFiles: [
        {
          source: "/sitemap",
          destination: "/sitemap-site.xml",
        },
        {
          source: "/sitemap-site",
          destination: "/sitemap-site.xml",
        },
        {
          source: "/docs/:path*.mdx",
          destination: `${DOCS_ORIGIN}/docs/:path*.mdx`,
          missing: [{ type: "host", value: DOCS_ORIGIN_HOST }],
        },
        // Blog markdown renditions must be forwarded to the blog zone before
        // the bare /:path*.mdx rule below captures them and rewrites into the
        // site app's stub llms.mdx route, which always 404s. The .md variant
        // matches docs, whose Link headers advertise the .md suffix to agents.
        {
          source: "/blog/:path*.mdx",
          destination: `${BLOG_ORIGIN}/blog/:path*.mdx`,
          missing: [{ type: "host", value: BLOG_ORIGIN_HOST }],
        },
        {
          source: "/blog/:path*.md",
          destination: `${BLOG_ORIGIN}/blog/:path*.md`,
          missing: [{ type: "host", value: BLOG_ORIGIN_HOST }],
        },
        {
          source: "/:path*.mdx",
          destination: "/llms.mdx/:path*",
        },
        // MCP protocol traffic on the conventional /mcp endpoint goes to the
        // real Prisma MCP server (OAuth-gated); plain browser GETs fall
        // through to the /mcp marketing page. The three header conditions
        // cover the MCP Streamable HTTP transport: POST messages send
        // `Accept: application/json, text/event-stream`, the server event
        // stream is opened with a text/event-stream GET, and session teardown
        // is a DELETE carrying only `Mcp-Session-Id`. Agent-readiness audits
        // probe this endpoint with an initialize request to decide whether an
        // MCP server is discoverable. /docs/mcp is the equivalent endpoint in
        // apps/docs (src/app/mcp/route.ts).
        {
          source: "/mcp",
          has: [{ type: "header", key: "accept", value: ".*text/event-stream.*" }],
          destination: "https://mcp.prisma.io/mcp",
        },
        {
          source: "/mcp",
          has: [{ type: "header", key: "content-type", value: "application/json.*" }],
          destination: "https://mcp.prisma.io/mcp",
        },
        {
          source: "/mcp",
          has: [{ type: "header", key: "mcp-session-id" }],
          destination: "https://mcp.prisma.io/mcp",
        },
        // OAuth metadata for MCP clients configured with www.prisma.io/mcp,
        // which look for it on this origin (see src/lib/mcp-oauth-discovery.mjs).
        ...mcpOAuthDiscoveryRewrites,
        // subdomains
        {
          source: "/:path*",
          has: [
            {
              type: "host",
              value: "accelerate-speed-test.prisma.io",
            },
          ],
          destination: "https://accelerate-speed-test.vercel.app/:path*",
        },

        // Proxy canonical docs path to docs infrastructure
        {
          source: "/docs",
          destination: `${DOCS_ORIGIN}/docs`,
          missing: [{ type: "host", value: DOCS_ORIGIN_HOST }],
        },
        {
          source: "/docs/:any*",
          destination: `${DOCS_ORIGIN}/docs/:any*`,
          missing: [{ type: "host", value: DOCS_ORIGIN_HOST }],
        },
        {
          source: "/docs-static/:path*",
          destination: `${DOCS_ORIGIN}/docs-static/:path*`,
          missing: [{ type: "host", value: DOCS_ORIGIN_HOST }],
        },

        // Proxy canonical blog path to blog infrastructure
        {
          source: "/blog",
          destination: `${BLOG_ORIGIN}/blog`,
          missing: [{ type: "host", value: BLOG_ORIGIN_HOST }],
        },
        {
          source: "/blog/:any*",
          destination: `${BLOG_ORIGIN}/blog/:any*`,
          missing: [{ type: "host", value: BLOG_ORIGIN_HOST }],
        },
        {
          source: "/blog-static/:path*",
          destination: `${BLOG_ORIGIN}/blog-static/:path*`,
          missing: [{ type: "host", value: BLOG_ORIGIN_HOST }],
        },
      ].filter(crossZone),
      afterFiles: [
        // Markdown renditions of the marketing pages: /orm.md, /pricing.md,
        // /index.md for the homepage, and so on, all handled by
        // src/app/llms.mdx/[[...slug]]/route.ts.
        //
        // This lives in afterFiles, not beforeFiles, for two reasons. Filesystem
        // routes are matched first, so the site's hand-written Markdown
        // responders (/changelog.md, /skill.md, /.well-known/agent-skills/
        // prisma/SKILL.md) keep serving themselves instead of being swallowed
        // by the catch-all. And the /docs/:any* and /blog/:any* zone forwards
        // in beforeFiles above have already claimed /docs/*.md and /blog/*.md,
        // so those keep going to the zones that render them.
        {
          source: "/:path*.md",
          destination: "/llms.mdx/:path*",
        },
      ],
      fallback: [
        // Files
        {
          source: "/ga.js",
          destination: "https://www.google-analytics.com/analytics.js",
        },
        {
          source: "/gastats.js",
          destination: "https://www.google-analytics.com/analytics.js",
        },

        // Pages
        // TODO We have a redirect for this above to /careers, so should probably be removed here?

        {
          source: "/dataguide/:any*",
          destination: "https://dataguide.vercel.app/dataguide/:any*",
        },
        // {
        //   source: "/rss.xml",
        //   destination: "https://prismablog.vercel.app/blog/rss.xml",
        // }
      ],
    };
  },
  async headers() {
    return [
      {
        // Keep social cards fetchable without indexing the generated images.
        source: "/og/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // Extends, rather than replaces, the rule above: Next.js applies every
      // matching headers() entry.
      ...agentMarkdownPaths.map(agentMarkdownHeaders),
      ...Object.entries(ANSWER_PAGE_HEADER_SOURCES).map(answerPageMarkdownHeaders),
      {
        source: "/console-analytics.html",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; script-src 'self' https://www.googletagmanager.com https://bzrcdn.openai.com https://freebuff.com; connect-src https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://*.doubleclick.net https://www.google.com https://www.google.es https://bzr.openai.com https://bzrcdn.openai.com https://freebuff.com; img-src https:; frame-ancestors https://console.prisma.io; base-uri 'none'; form-action 'none'",
          },
          { key: "Referrer-Policy", value: "origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default withMDX(config);
