/**
 * The handler behind `GET /docs/retrieve?q=<question>`: it adds Prisma's Kapa
 * API key and forwards the question to Kapa's Retrieval endpoint, so agents get
 * the most relevant docs passages without credentials of their own.
 *
 * It follows kapa-ai/kapa-open-retrieval-endpoint, with three additions for
 * Prisma:
 *
 * - `src` says which advertised link the agent followed. Kapa has no free-form
 *   metadata field, so each known `src` maps to its own HTTP API integration
 *   and shows up as a separate line in Kapa analytics and exports.
 * - `agent` (or, without it, the User-Agent) is sent as `mcp_client_meta.name`,
 *   which Kapa stores per query.
 * - One log line per request (never the question) records src, agent, status
 *   and latency in the Vercel logs.
 *
 * Rate limits: Kapa allows 60 retrieval requests a minute for the whole team,
 * shared with the MCP server. Its 429 carries `Retry-After`, which is passed
 * through. Per-caller limits belong in a Vercel Firewall rule on this path.
 */

const KAPA_API_ORIGIN = "https://api.kapa.ai";
const MAX_QUESTION_LENGTH = 1000;
const MAX_CLIENT_NAME_LENGTH = 200;
const UPSTREAM_TIMEOUT_MS = 20_000;

/** The `src` values the docs and site advertise, one per surface. */
export const AGENT_RETRIEVAL_SOURCES = [
  "docs-llms-txt",
  "docs-md",
  "docs-html",
  "site-llms-txt",
] as const;
export type AgentRetrievalSource = (typeof AGENT_RETRIEVAL_SOURCES)[number];

export interface AgentRetrievalConfig {
  KAPA_RETRIEVAL_API_KEY?: string;
  KAPA_PROJECT_ID?: string;
  /** Used for requests without a known `src`. */
  KAPA_RETRIEVAL_INTEGRATION_ID?: string;
  /** Optional `src:integration-id` pairs, comma-separated. */
  KAPA_RETRIEVAL_INTEGRATION_IDS?: string;
  /** Optional comma-separated source group IDs to restrict the search to. */
  KAPA_RETRIEVAL_SOURCE_GROUP_IDS?: string;
}

const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "X-Robots-Tag": "noindex",
};

function json(body: unknown, status: number, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
}

function splitList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseIntegrationIds(value: string | undefined): Map<string, string> {
  const ids = new Map<string, string>();
  for (const pair of splitList(value)) {
    const separator = pair.indexOf(":");
    if (separator <= 0) continue;
    const src = pair.slice(0, separator).trim();
    const id = pair.slice(separator + 1).trim();
    if (src && id) ids.set(src, id);
  }
  return ids;
}

export function normalizeSource(value: string | null): AgentRetrievalSource | "other" | "none" {
  if (!value) return "none";
  return (AGENT_RETRIEVAL_SOURCES as readonly string[]).includes(value)
    ? (value as AgentRetrievalSource)
    : "other";
}

/** The caller's name for Kapa: the `agent` parameter, else the User-Agent. */
export function clientName(agent: string | null, userAgent: string | null): string | undefined {
  const name = (agent?.trim() || userAgent?.trim() || "").replace(/\s+/g, " ");
  return name ? name.slice(0, MAX_CLIENT_NAME_LENGTH) : undefined;
}

export interface AgentRetrievalDeps {
  fetch?: typeof fetch;
  log?: (event: string, fields: Record<string, unknown>) => void;
  now?: () => number;
}

export async function handleAgentRetrieval(
  request: Request,
  config: AgentRetrievalConfig,
  deps: AgentRetrievalDeps = {},
): Promise<Response> {
  const doFetch = deps.fetch ?? fetch;
  const log = deps.log ?? ((event, fields) => console.info(event, fields));
  const now = deps.now ?? Date.now;

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (request.method !== "GET") return json({ error: "Use GET." }, 405, { Allow: "GET, OPTIONS" });

  if (
    !config.KAPA_RETRIEVAL_API_KEY ||
    !config.KAPA_PROJECT_ID ||
    !config.KAPA_RETRIEVAL_INTEGRATION_ID
  ) {
    log("docs:agent_retrieval_unconfigured", {});
    return json({ error: "The docs retrieval endpoint is not configured." }, 503);
  }

  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim();
  if (!query) {
    return json(
      {
        error:
          "Pass the question as the q query parameter, e.g. ?q=How+do+I+define+a+one-to-many+relation",
      },
      400,
    );
  }
  if (query.length > MAX_QUESTION_LENGTH) {
    return json({ error: `Keep the question under ${MAX_QUESTION_LENGTH} characters.` }, 400);
  }

  const src = normalizeSource(params.get("src"));
  const integrationId =
    parseIntegrationIds(config.KAPA_RETRIEVAL_INTEGRATION_IDS).get(src) ??
    config.KAPA_RETRIEVAL_INTEGRATION_ID;
  const name = clientName(params.get("agent"), request.headers.get("user-agent"));
  const sourceGroups = splitList(config.KAPA_RETRIEVAL_SOURCE_GROUP_IDS);

  const started = now();
  let upstream: Response;
  try {
    upstream = await doFetch(
      `${KAPA_API_ORIGIN}/query/v1/projects/${config.KAPA_PROJECT_ID}/retrieval/`,
      {
        method: "POST",
        headers: { "X-API-KEY": config.KAPA_RETRIEVAL_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          integration_id: integrationId,
          ...(sourceGroups.length > 0 && { source_group_ids_include: sourceGroups }),
          ...(name && { mcp_client_meta: { name } }),
        }),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      },
    );
  } catch (error) {
    log("docs:agent_retrieval", {
      src,
      agent: name,
      status: 504,
      ms: now() - started,
      error: error instanceof Error ? error.name : "unknown",
    });
    return json({ error: "The docs search did not answer in time. Try again." }, 504);
  }

  log("docs:agent_retrieval", { src, agent: name, status: upstream.status, ms: now() - started });

  const extra: Record<string, string> = {};
  const retryAfter = upstream.headers.get("retry-after");
  if (upstream.status === 429) extra["Retry-After"] = retryAfter ?? "60";

  // Pass the body and status through, but not the other upstream headers.
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { ...HEADERS, ...extra },
  });
}
