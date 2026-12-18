import assert from "node:assert/strict";
import test from "node:test";
import {
  AGENT_RETRIEVAL_ENDPOINT,
  AGENT_RETRIEVAL_MARKDOWN_NOTE,
  AGENT_RETRIEVAL_REQUEST,
  buildAgentRetrievalSection,
} from "./agent-retrieval";

test("the request names the endpoint and keeps the question placeholder", () => {
  assert.equal(AGENT_RETRIEVAL_REQUEST, `GET ${AGENT_RETRIEVAL_ENDPOINT}?q=<question>`);
});

// `<question>` is a valid inline HTML tag in CommonMark. Outside a code span a
// renderer drops it, and the note then tells agents to send an empty `q`.
test("the Markdown note keeps the request inside a code span", () => {
  assert.ok(AGENT_RETRIEVAL_MARKDOWN_NOTE.includes(`\`${AGENT_RETRIEVAL_REQUEST}\``));
  const outsideCode = AGENT_RETRIEVAL_MARKDOWN_NOTE.replace(/`[^`]*`/g, "");
  assert.doesNotMatch(outsideCode, /<[a-z]/i);
});

test("the Markdown note carries the version and privacy cautions", () => {
  assert.match(AGENT_RETRIEVAL_MARKDOWN_NOTE, /source_url/);
  assert.match(AGENT_RETRIEVAL_MARKDOWN_NOTE, /secrets and personal data/);
});

test("the llms.txt section keeps the request inside a fenced block", () => {
  const section = buildAgentRetrievalSection();
  assert.ok(section.includes(`\`\`\`\n${AGENT_RETRIEVAL_REQUEST}\n\`\`\``));
  const outsideCode = section.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  assert.doesNotMatch(outsideCode, /<[a-z]/i);
});
