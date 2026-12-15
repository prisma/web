import assert from "node:assert/strict";
import { test } from "node:test";
import { isMcpOAuthDiscoveryPath, mcpOAuthDiscoveryRewrites } from "./mcp-oauth-discovery.mjs";

type Rewrite = { source: string; destination: string; has?: unknown; missing?: unknown };
const config = (await import(new URL("../../next.config.mjs", import.meta.url).href)).default as {
  rewrites(): Promise<{ beforeFiles: Rewrite[] }>;
};

// The seven paths codex-mcp-client probed on www.prisma.io (all 404 before).
const CODEX_PROBES = [
  "/.well-known/oauth-protected-resource",
  "/.well-known/oauth-authorization-server",
  "/.well-known/openid-configuration/mcp",
  "/.well-known/oauth-protected-resource/mcp",
  "/.well-known/oauth-authorization-server/mcp",
  "/mcp/.well-known/oauth-protected-resource",
  "/mcp/.well-known/openid-configuration",
];

test("every path Codex probes is rewritten to mcp.prisma.io metadata", async () => {
  const { beforeFiles } = await config.rewrites();
  for (const path of CODEX_PROBES) {
    const rule = beforeFiles.find((rewrite) => rewrite.source === path);
    assert.ok(rule, `${path} has no rewrite`);
    // Unconditional: discovery GETs carry no MCP headers to match on.
    assert.equal(rule.has, undefined, path);
    assert.equal(rule.missing, undefined, path);
    assert.match(rule.destination, /^https:\/\/mcp\.prisma\.io\/\.well-known\/oauth-/, path);
  }
  assert.equal(mcpOAuthDiscoveryRewrites.length, CODEX_PROBES.length);
});

test("protected-resource probes get resource metadata, the rest get server metadata", () => {
  for (const { source, destination } of mcpOAuthDiscoveryRewrites) {
    const expected = source.includes("oauth-protected-resource")
      ? "https://mcp.prisma.io/.well-known/oauth-protected-resource/mcp"
      : "https://mcp.prisma.io/.well-known/oauth-authorization-server";
    assert.equal(destination, expected, source);
  }
});

test("only the discovery paths are claimed", () => {
  for (const path of CODEX_PROBES) assert.equal(isMcpOAuthDiscoveryPath(path), true, path);
  assert.equal(isMcpOAuthDiscoveryPath("/.well-known/oauth-protected-resource/"), true);
  for (const path of [
    "/.well-known/mcp.json",
    "/.well-known/mcp",
    "/.well-known/security.txt",
    "/.well-known/openid-configuration",
    "/mcp",
    "/",
  ]) {
    assert.equal(isMcpOAuthDiscoveryPath(path), false, path);
  }
});
