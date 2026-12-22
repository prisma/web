import { securityHeaders } from "../../packages/ui/security-headers.mjs";
import { composerNextConfig, composerPublicDocumentHeaders } from "../../composer/next-config.mjs";
import { createMDX } from "fumadocs-mdx/next";
import { writePublicImageVersions } from "./scripts/public-image-versions.ts";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js";

const withMDX = createMDX();

/**
 * `Link` headers that point agents at the blog's Markdown, the way apps/docs
 * and apps/site point at theirs. Every page names /blog/llms.txt, and a post
 * also names its own `.md` rendition. When two rules set `Link` on the same
 * path, Next.js keeps the later one, so the post rule repeats the llms.txt
 * entry.
 */
const llmsTxtHeader = {
  key: "Link",
  value: '</blog/llms.txt>; rel="llms-txt"',
};

const postMarkdownHeaders = [
  ...composerPublicDocumentHeaders,
  {
    key: "Link",
    value:
      '</blog/:slug.md>; rel="alternate"; type="text/markdown", </blog/llms.txt>; rel="llms-txt"',
  },
];

/**
 * A post URL: one path segment of letters, digits, `-` and `_` that is not one
 * of the blog's other routes. Keep it in step with `getPostSlug` and
 * `RESERVED_SEGMENTS` in src/lib/agent-markdown.ts; post-markdown-headers.test.ts
 * checks that the two agree.
 */
export const POST_HEADER_SOURCE =
  "/:slug((?!(?:api|author|blog-static|llms|monitoring|og|page|series|sitemap|tag)$)[A-Za-z0-9_-]+)";

const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "localhost,127.0.0.1,192.168.1.48")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  ...composerNextConfig,
  reactCompiler: true,
  async redirects() {
    const tagSlugs = [
      "ai",
      "announcement",
      "platform",
      "education",
      "orm",
      "prisma-postgres",
      "case-study",
    ];

    return [
      {
        source: "/",
        destination: "/blog",
        permanent: false,
        basePath: false,
      },
      // Direct hits on the blog origin host (blog.prisma.io/robots.txt) get a
      // disallow-all robots.txt so the duplicate host is not crawled. Search
      // Console shows blog.prisma.io URLs indexed with impressions but zero
      // clicks. Google follows robots.txt redirects and treats the target as
      // this host's robots file. A basePath-free rewrite is not allowed for
      // internal destinations, hence the redirect. The canonical
      // www.prisma.io/robots.txt is served by apps/site and never reaches
      // this app.
      {
        source: "/robots.txt",
        destination: "/blog/robots-origin.txt",
        permanent: false,
        basePath: false,
      },
      {
        source: "/optimize-now-generally-available",
        destination: "/",
        permanent: true,
      },
      // Recovered dead slugs. Exact series URLs only, so live /blog/series/* pages stay.
      {
        source: "/graphqlgen-fj3s0ssc1jsx",
        destination: "/prisma-and-graphql-mfl5y2r7t49c",
        permanent: true,
      },
      {
        source: "/prisma-next-evolution",
        destination: "/the-next-evolution-of-prisma-orm",
        permanent: true,
      },
      {
        source: "/series/fullstack-remix-prisma-mongodb-MaTVLuwpaICD",
        destination: "/series/fullstack-remix-prisma-mongodb",
        permanent: true,
      },
      {
        source: "/series/improving-query-performance-using-indexes-2gozGfdxjevI",
        destination: "/series/improving-query-performance-using-indexes",
        permanent: true,
      },
      {
        source: "/series/nestjs-prisma-kges29apbbik",
        destination: "/series/nestjs-prisma-rest-api",
        permanent: true,
      },
      {
        source: "/series/prisma-orm-the-complete-rust-to-typescript-migration-journey",
        destination: "/series/rust-to-typescript-migration-journey",
        permanent: true,
      },
      {
        source: "/series/ultimate-guide-to-testing-eTzz0U4wwV",
        destination: "/series/testing-with-prisma",
        permanent: true,
      },
      {
        source: "/series/what-is-nexus-wsobadcm7oju",
        destination:
          "/introducing-graphql-nexus-code-first-graphql-server-development-ll6s1yy5cxl5",
        permanent: true,
      },
      {
        source: "/experimental-graphql-106b07424435",
        destination: "/prisma-and-graphql-mfl5y2r7t49c",
        permanent: true,
      },
      {
        source: "/prisma-2-is-coming-soon-mwwfhevie993",
        destination: "/announcing-prisma-2-n0v98rzc8br1",
        permanent: true,
      },
      {
        source: "/series/modern-backend-bdes2ps5kibb",
        destination: "/backend-prisma-typescript-orm-with-postgresql-data-modeling-tsjs1ps7kip1",
        permanent: true,
      },
      {
        source: "/series/e2e-typesafety-graphql-react-yiw81oBkun",
        destination: "/e2e-type-safety-graphql-react-1-I2GxIfxkSZ",
        permanent: true,
      },
      {
        source: "/how-prisma-orm-became-the-mostdownloaded-orm-for-node-js",
        destination: "/how-prisma-orm-became-the-most-downloaded-orm-for-node-js",
        permanent: true,
      },
      {
        source:
          "/graphql-server-basics-demystifying-the-info-argumentin-graphql-resolvers-6f26249f613a",
        destination:
          "/graphql-server-basics-demystifying-the-info-argument-in-graphql-resolvers-6f26249f613a",
        permanent: true,
      },
      // Stray ] in an inbound URL. Next.js matches the decoded path; keep the
      // encoded form too in case the request is not decoded first.
      {
        source: "/graphql-server-basics-the-network-layer-51d97d21861]",
        destination: "/graphql-server-basics-the-network-layer-51d97d21861",
        permanent: true,
      },
      {
        source: "/graphql-server-basics-the-network-layer-51d97d21861%5D",
        destination: "/graphql-server-basics-the-network-layer-51d97d21861",
        permanent: true,
      },
      { source: "/prisma-7", destination: "/announcing-prisma-orm-7-0-0", permanent: true },
      { source: "/trpc-a-new-way-to-build-apis-tRPC-yQvVq00oF", destination: "/", permanent: true },
      {
        source: "/vscode-thieghu7shoo",
        destination: "/vscode-extension-prisma-rust-webassembly",
        permanent: true,
      },
      {
        source: "/reusing-and-composing-graphql-apis-with-graphql-bindings-80a4aa37cff5",
        destination: "/prisma-and-graphql-mfl5y2r7t49c",
        permanent: true,
      },
      {
        source: "/prisma-client-beta-ahph4o1umail",
        destination: "/prisma-client-preview-ahph4o1umail",
        permanent: true,
      },
      {
        source: "/performance-release-aeduv0rei0ji",
        destination: "/prisma-orm-without-rust-latest-performance-benchmarks",
        permanent: true,
      },
      {
        source:
          "/graphql-binding-2-0-improved-api-schema-transforms-automatic-codegen-5934cd039db1",
        destination: "/prisma-and-graphql-mfl5y2r7t49c",
        permanent: true,
      },
      { source: "/state-of-databases-2024", destination: "/", permanent: true },
      {
        source: "/the-database-should-not-become-the-product",
        destination: "/how-xeito-builds-features-not-database-infrastructure-with-prisma",
        permanent: true,
      },
      {
        source: "/series/prisma-next",
        destination: "/series/prisma-8",
        permanent: true,
      },
      // Mis-cased legacy slugs (e.g. the all-lowercase copy of
      // /nestjs-prisma-authentication-7D056s1s0k3l) are NOT handled here.
      // Next.js matches redirect `source` case-insensitively, so a rule whose
      // source and destination differ only in case matches its own destination
      // and 308-redirects forever. The case-insensitive fallback lives in
      // src/app/(blog)/[slug]/page.tsx instead.
      {
        source: "/xeito-prisma-customer-story",
        destination: "/how-xeito-builds-features-not-database-infrastructure-with-prisma",
        permanent: true,
      },
      {
        source: "/search-encrypted-data-with-prisma-next-and-cipherstash",
        destination: "/search-encrypted-data-with-prisma-8-and-cipherstash",
        permanent: true,
      },
      {
        source: "/series/agentic-software-development",
        destination: "/series/agentic-engineering",
        permanent: true,
      },
      // Legacy query-string listings. `/blog?page=2` and `/blog?tag=orm` were
      // the only way to reach a page of the archive before it had real URLs;
      // they are now static routes. `has` matches the query string, and the
      // named groups are substituted into the destination.
      //
      // Order matters: Next.js applies the first rule that matches, and a rule
      // listing only `tag` also matches a URL that carries `page`, so the
      // combined forms come first. `?page=1` is deliberately not matched: the
      // destination would be this very URL (Next.js forwards the source's query
      // string to a redirect destination), which is a loop. It renders page 1
      // and canonicalises to /blog, which is what it already did.
      {
        source: "/",
        has: [
          { type: "query", key: "tag", value: "(?<tag>[a-z0-9-]+)" },
          { type: "query", key: "page", value: "(?<n>[2-9]|[1-9][0-9]+)" },
        ],
        destination: "/tag/:tag/page/:n",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "query", key: "tag", value: "(?<tag>[a-z0-9-]+)" }],
        destination: "/tag/:tag",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "query", key: "page", value: "(?<n>[2-9]|[1-9][0-9]+)" }],
        destination: "/page/:n",
        permanent: true,
      },
      // The bare tag slugs (/blog/orm) used to chain through the query form:
      // /orm -> /?tag=orm -> (now) /tag/orm. They point at the final URL.
      ...tagSlugs.map((tag) => ({
        source: `/${tag}`,
        destination: `/tag/${tag}`,
        permanent: true,
      })),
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
      // Match docs: agents request the conventional .md suffix too, and the
      // docs Link headers advertise it. Both suffixes serve the same
      // markdown rendition.
      {
        source: "/:path*.md",
        destination: "/llms.mdx/:path*",
      },
    ];
  },
  basePath: "/blog",
  assetPrefix: "/blog-static",
  allowedDevOrigins,
  reactStrictMode: true,
  images: { unoptimized: true },
  transpilePackages: ["@prisma/eclipse"],
  experimental: {
    ...composerNextConfig.experimental,
    globalNotFound: true,
  },
  async headers() {
    return [
      {
        // Next adds /blog; social crawlers can fetch cards without indexing them.
        source: "/og/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:path*",
        headers: [...securityHeaders, llmsTxtHeader],
      },
      {
        source: POST_HEADER_SOURCE,
        headers: postMarkdownHeaders,
      },
    ];
  },
};

export default async function nextConfig(phase) {
  if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER)
    await writePublicImageVersions();
  return withMDX(config);
}
