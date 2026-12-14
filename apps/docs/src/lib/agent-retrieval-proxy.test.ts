import assert from "node:assert/strict";
import test from "node:test";
import {
  clientName,
  handleAgentRetrieval,
  parseIntegrationIds,
  type AgentRetrievalConfig,
} from "./agent-retrieval-proxy";
import { getAgentMarkdownRewritePathname } from "./agent-markdown";

const CONFIG: AgentRetrievalConfig = {
  KAPA_RETRIEVAL_API_KEY: "test-key",
  KAPA_PROJECT_ID: "project-1",
  KAPA_RETRIEVAL_INTEGRATION_ID: "default-integration",
  KAPA_RETRIEVAL_INTEGRATION_IDS: "docs-llms-txt:llms-integration, docs-md:md-integration",
};

function fakeKapa(response: Response = Response.json([{ content: "c", source_url: "u" }])) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchStub = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return response;
  }) as unknown as typeof fetch;
  return { calls, fetch: fetchStub, log: () => {} };
}

function get(query: string, headers: Record<string, string> = {}) {
  return new Request(`https://www.prisma.io/docs/retrieve${query}`, { headers });
}

test("forwards the question with the key, the src's integration and the agent name", async () => {
  const kapa = fakeKapa();
  const response = await handleAgentRetrieval(
    get("?src=docs-llms-txt&agent=claude-code&q=How+do+I+seed"),
    CONFIG,
    kapa,
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [{ content: "c", source_url: "u" }]);
  assert.equal(kapa.calls[0].url, "https://api.kapa.ai/query/v1/projects/project-1/retrieval/");
  assert.equal((kapa.calls[0].init.headers as Record<string, string>)["X-API-KEY"], "test-key");
  assert.deepEqual(JSON.parse(kapa.calls[0].init.body as string), {
    query: "How do I seed",
    integration_id: "llms-integration",
    mcp_client_meta: { name: "claude-code" },
  });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
});

test("falls back to the default integration and the User-Agent", async () => {
  const kapa = fakeKapa();
  await handleAgentRetrieval(
    get("?src=somewhere-else&q=hi", { "user-agent": "Claude-User/1.0" }),
    { ...CONFIG, KAPA_RETRIEVAL_SOURCE_GROUP_IDS: "g1, g2" },
    kapa,
  );
  assert.deepEqual(JSON.parse(kapa.calls[0].init.body as string), {
    query: "hi",
    integration_id: "default-integration",
    source_group_ids_include: ["g1", "g2"],
    mcp_client_meta: { name: "Claude-User/1.0" },
  });
});

test("rejects a missing or oversized question without calling Kapa", async () => {
  const kapa = fakeKapa();
  assert.equal((await handleAgentRetrieval(get("?q=%20"), CONFIG, kapa)).status, 400);
  assert.equal(
    (await handleAgentRetrieval(get(`?q=${"a".repeat(1001)}`), CONFIG, kapa)).status,
    400,
  );
  assert.equal(kapa.calls.length, 0);
});

test("answers 503 when a setting is missing", async () => {
  const kapa = fakeKapa();
  const response = await handleAgentRetrieval(
    get("?q=hi"),
    { ...CONFIG, KAPA_RETRIEVAL_API_KEY: "" },
    kapa,
  );
  assert.equal(response.status, 503);
  assert.equal(kapa.calls.length, 0);
});

test("passes Kapa's 429 through with Retry-After", async () => {
  const kapa = fakeKapa(
    new Response('{"detail":"rate limited"}', { status: 429, headers: { "Retry-After": "17" } }),
  );
  const response = await handleAgentRetrieval(get("?q=hi"), CONFIG, kapa);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "17");
});

test("answers 504 when Kapa does not respond", async () => {
  const failing = (async () => {
    throw new DOMException("timed out", "TimeoutError");
  }) as unknown as typeof fetch;
  const response = await handleAgentRetrieval(get("?q=hi"), CONFIG, {
    fetch: failing,
    log: () => {},
  });
  assert.equal(response.status, 504);
});

test("only GET and OPTIONS are allowed", async () => {
  const kapa = fakeKapa();
  const post = new Request("https://www.prisma.io/docs/retrieve?q=hi", { method: "POST" });
  assert.equal((await handleAgentRetrieval(post, CONFIG, kapa)).status, 405);
  const options = new Request("https://www.prisma.io/docs/retrieve", { method: "OPTIONS" });
  assert.equal((await handleAgentRetrieval(options, CONFIG, kapa)).status, 204);
});

test("never logs the question", async () => {
  const lines: unknown[] = [];
  await handleAgentRetrieval(get("?q=my+secret+schema"), CONFIG, {
    ...fakeKapa(),
    log: (_event, fields) => lines.push(fields),
  });
  assert.doesNotMatch(JSON.stringify(lines), /secret/);
});

test("parses src:integration pairs and skips malformed ones", () => {
  assert.deepEqual(
    [...parseIntegrationIds("a:1, b : 2, broken, :3, c:")],
    [
      ["a", "1"],
      ["b", "2"],
    ],
  );
});

test("caps the client name at Kapa's 200 characters", () => {
  assert.equal(clientName(null, "x".repeat(300))?.length, 200);
  assert.equal(clientName("  ", null), undefined);
});

// Agents call this endpoint with agent user-agents and `Accept: text/markdown`,
// which the docs proxy otherwise rewrites to a page's Markdown rendition.
test("the agent Markdown rewrite leaves /docs/retrieve alone", () => {
  assert.equal(getAgentMarkdownRewritePathname("/docs/retrieve"), undefined);
});
