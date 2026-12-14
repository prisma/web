import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  AGENT_RETRIEVAL_ENDPOINT,
  AGENT_RETRIEVAL_REQUEST,
  buildLlmsIndexContent,
  crossAppKeyPages,
} from "./llms-content";

const appsRoot = new URL("../../../", import.meta.url).pathname;

/** Where each cross-app Key Page's frontmatter lives, keyed by its site path. */
const SOURCES: Record<string, string> = {
  "/blog/host-a-test-version-without-replacing-production":
    "blog/content/blog/host-a-test-version-without-replacing-production/index.mdx",
  "/docs/compute/deploy-on-push": "docs/content/docs/compute/deploy-on-push.mdx",
};

function readMetaTitle(relativePath: string) {
  const source = readFileSync(`${appsRoot}${relativePath}`, "utf8");
  const frontmatter = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const value = frontmatter.match(/^metaTitle:\s*(.+)$/m)?.[1]?.trim() ?? "";
  return value.replace(/^(["'])(.*)\1$/, "$2");
}

test("every cross-app Key Page has a known source file", () => {
  assert.deepEqual(crossAppKeyPages.map((page) => page.path).sort(), Object.keys(SOURCES).sort());
});

for (const page of crossAppKeyPages) {
  test(`llms.txt title for ${page.path} matches the page's metaTitle`, () => {
    assert.equal(page.title, readMetaTitle(SOURCES[page.path]));
  });
}

test("the retrieval endpoint matches the one the docs app advertises", () => {
  const source = readFileSync(`${appsRoot}docs/src/lib/agent-retrieval.ts`, "utf8");
  const docsEndpoint = source.match(/AGENT_RETRIEVAL_ENDPOINT\s*=\s*"([^"]+)"/)?.[1];
  assert.equal(AGENT_RETRIEVAL_ENDPOINT, docsEndpoint);
});

test("llms.txt offers the retrieval endpoint under Quick answers for agents", () => {
  const content = buildLlmsIndexContent("https://www.prisma.io");
  const quickAnswers = content.slice(
    content.indexOf("## Quick answers for agents"),
    content.indexOf("## Key Pages"),
  );
  assert.ok(quickAnswers.includes(`\`${AGENT_RETRIEVAL_REQUEST}\``));
  assert.ok(
    AGENT_RETRIEVAL_REQUEST.startsWith(`GET ${AGENT_RETRIEVAL_ENDPOINT}?src=site-llms-txt&q=`),
  );
  assert.ok(quickAnswers.includes("https://www.prisma.io/docs/llms.txt"));
});
