const DOCS_BASE_PATH = "/docs";

/**
 * User-agent substrings that identify an agent asking for a docs page.
 *
 * Source of truth for both the runtime check below and the `user-agent`
 * matcher in `src/proxy.ts` — `proxy-matcher.test.ts` asserts the two agree,
 * because Next.js requires the middleware `config` export to be a literal and
 * so the matcher cannot import from here.
 *
 * The last four are user-triggered fetchers (a person asked about the page):
 * Perplexity-User, MistralAI-User, meta-externalfetcher and Google-Gemini-CLI,
 * as their vendors documented them on 2026-10-06. The same vendors' index,
 * training and ads crawlers (MistralAI-Index, MistralAI-Training,
 * meta-externalagent, meta-webindexer, meta-externalads, facebookexternalhit,
 * Googlebot) are deliberately not listed and must not match. Same list as
 * apps/site/src/lib/agent-markdown.ts, which names the source pages; keep the
 * two in step.
 */
export const AGENT_USER_AGENT_TOKENS = [
  "chatgpt-user",
  "gptbot",
  "claudebot",
  "claude-user",
  "perplexitybot",
  "cursor",
  "perplexity-user",
  "mistralai-user",
  "meta-externalfetcher",
  "google-gemini-cli",
] as const;

const AGENT_USER_AGENT_PATTERNS = AGENT_USER_AGENT_TOKENS.map((token) => new RegExp(token, "i"));

/**
 * The `Vary` value for a Markdown rendition. A docs page URL answers Markdown on
 * `Accept: text/markdown` or an agent user agent (`getAgentMarkdownSignal`),
 * so a shared cache has to key on both request headers. Same value as
 * apps/site/src/lib/agent-markdown.ts.
 *
 * Both src/proxy.ts (on the rewrite) and the Markdown route send it, because
 * on Vercel each one covers a different response (measured on www.prisma.io,
 * 2026-10-19). A 200 carries the route's own `Vary` and drops the proxy's;
 * before this the route sent none and the client got only Next's RSC `Vary`
 * (blog) or nothing (docs). A CDN 304 on a page URL carries the proxy's
 * `Vary` and not the route's.
 */
export const AGENT_MARKDOWN_VARY = "Accept, User-Agent";

// `/retrieve` is the agent retrieval endpoint: its callers are agents, so
// without this entry their requests would be rewritten to a Markdown page.
const SKIPPED_DOCS_PREFIXES = ["/api", "/llms", "/llms.mdx", "/og", "/retrieve"];
const SKIPPED_DOCS_PATHS = new Set(["/favicon.ico", "/rss.xml", "/sitemap", "/sitemap.xml"]);

function stripDocsBasePath(pathname: string) {
  if (pathname === DOCS_BASE_PATH) return "/";
  if (pathname.startsWith(`${DOCS_BASE_PATH}/`)) return pathname.slice(DOCS_BASE_PATH.length);
  return pathname;
}

function getDocsBasePath(pathname: string) {
  return pathname === DOCS_BASE_PATH || pathname.startsWith(`${DOCS_BASE_PATH}/`)
    ? DOCS_BASE_PATH
    : "";
}

function normalizeDocsPath(pathname: string) {
  const docsPath = stripDocsBasePath(pathname);
  if (docsPath.length > 1 && docsPath.endsWith("/")) return docsPath.slice(0, -1);
  return docsPath;
}

export function getAgentMarkdownSignal(headers: Headers) {
  const accept = headers.get("accept")?.toLowerCase() ?? "";
  if (accept.split(",").some((value) => value.trim().startsWith("text/markdown"))) {
    return "accept";
  }

  const userAgent = headers.get("user-agent") ?? "";
  if (AGENT_USER_AGENT_PATTERNS.some((pattern) => pattern.test(userAgent))) {
    return "user-agent";
  }

  return undefined;
}

export function getAgentMarkdownRewritePathname(pathname: string) {
  const docsPath = normalizeDocsPath(pathname);

  if (SKIPPED_DOCS_PATHS.has(docsPath)) return undefined;
  if (
    SKIPPED_DOCS_PREFIXES.some((prefix) => docsPath === prefix || docsPath.startsWith(`${prefix}/`))
  ) {
    return undefined;
  }
  if (/\/[^/]+\.[^/]+$/.test(docsPath)) return undefined;

  const basePath = getDocsBasePath(pathname);
  return docsPath === "/" ? `${basePath}/llms.mdx` : `${basePath}/llms.mdx${docsPath}`;
}
