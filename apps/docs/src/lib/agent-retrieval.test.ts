import assert from "node:assert/strict";
import test from "node:test";
import {
  AGENT_RETRIEVAL_ENDPOINT,
  AGENT_RETRIEVAL_HTML_REQUEST,
  AGENT_RETRIEVAL_LLMS_TXT_REQUEST,
  AGENT_RETRIEVAL_MARKDOWN_NOTE,
  AGENT_RETRIEVAL_MARKDOWN_REQUEST,
  buildAgentRetrievalSection,
} from "./agent-retrieval";
import { AGENT_RETRIEVAL_SOURCES } from "./agent-retrieval-proxy";

test("each surface's request names the endpoint, its src and the question placeholder", () => {
  const requests = [
    [AGENT_RETRIEVAL_HTML_REQUEST, "docs-html"],
    [AGENT_RETRIEVAL_MARKDOWN_REQUEST, "docs-md"],
    [AGENT_RETRIEVAL_LLMS_TXT_REQUEST, "docs-llms-txt"],
  ] as const;
  for (const [request, src] of requests) {
    assert.ok((AGENT_RETRIEVAL_SOURCES as readonly string[]).includes(src));
    assert.equal(request, `GET ${AGENT_RETRIEVAL_ENDPOINT}?src=${src}&q=<question>`);
  }
});

// robots.txt disallows /docs/api/, and agents that honour it would skip the endpoint.
test("the endpoint is on www.prisma.io and outside /docs/api/", () => {
  const url = new URL(AGENT_RETRIEVAL_ENDPOINT);
  assert.equal(url.origin, "https://www.prisma.io");
  assert.ok(!url.pathname.startsWith("/docs/api/"));
});

// `<question>` is a valid inline HTML tag in CommonMark. Outside a code span a
// renderer drops it, and the note then tells agents to send an empty `q`.
test("the Markdown note keeps the request inside a code span", () => {
  assert.ok(AGENT_RETRIEVAL_MARKDOWN_NOTE.includes(`\`${AGENT_RETRIEVAL_MARKDOWN_REQUEST}\``));
  const outsideCode = AGENT_RETRIEVAL_MARKDOWN_NOTE.replace(/`[^`]*`/g, "");
  assert.doesNotMatch(outsideCode, /<[a-z]/i);
});

test("the Markdown note carries the version and privacy cautions", () => {
  assert.match(AGENT_RETRIEVAL_MARKDOWN_NOTE, /source_url/);
  assert.match(AGENT_RETRIEVAL_MARKDOWN_NOTE, /secrets and personal data/);
});

test("the llms.txt section keeps the request inside a fenced block", () => {
  const section = buildAgentRetrievalSection();
  assert.ok(section.includes(`\`\`\`\n${AGENT_RETRIEVAL_LLMS_TXT_REQUEST}\n\`\`\``));
  const outsideCode = section.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  assert.doesNotMatch(outsideCode, /<[a-z]/i);
});
