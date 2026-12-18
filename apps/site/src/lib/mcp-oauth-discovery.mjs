/**
 * OAuth discovery for MCP clients that were pointed at https://www.prisma.io/mcp
 * instead of the real server, https://mcp.prisma.io/mcp.
 *
 * MCP protocol traffic on www.prisma.io/mcp is already forwarded to
 * mcp.prisma.io by header-matched rewrites in next.config.mjs, and the 401 it
 * returns names the right metadata URL in `WWW-Authenticate`. Some clients
 * ignore that and look for the OAuth metadata on the origin they were given
 * instead. Codex (`codex-mcp-client`) probes exactly the paths below on
 * www.prisma.io; they all returned 404 (Ora Agent Front, 2026-11-19 to 11-25:
 * about 271 attempts each). Without that metadata Codex decides the server has
 * no OAuth and its login fails.
 *
 * Each path is rewritten to the document mcp.prisma.io serves for the same
 * question, so a client sees what it would have seen had it been configured
 * with the right URL. The proxy (src/proxy.ts) keeps these paths away from Ora,
 * as it does for /mcp, so the metadata always comes from the MCP server.
 */

const MCP_SERVER_ORIGIN = "https://mcp.prisma.io";

/** RFC 9728 protected-resource metadata for https://mcp.prisma.io/mcp. */
const PROTECTED_RESOURCE = `${MCP_SERVER_ORIGIN}/.well-known/oauth-protected-resource/mcp`;

/**
 * RFC 8414 authorization-server metadata. OIDC-style probes get the same
 * document, as mcp.prisma.io serves no openid-configuration of its own.
 */
const AUTHORIZATION_SERVER = `${MCP_SERVER_ORIGIN}/.well-known/oauth-authorization-server`;

/** @type {ReadonlyArray<{ source: string; destination: string }>} */
export const mcpOAuthDiscoveryRewrites = [
  { source: "/.well-known/oauth-protected-resource/mcp", destination: PROTECTED_RESOURCE },
  { source: "/.well-known/oauth-protected-resource", destination: PROTECTED_RESOURCE },
  { source: "/mcp/.well-known/oauth-protected-resource", destination: PROTECTED_RESOURCE },
  { source: "/.well-known/oauth-authorization-server/mcp", destination: AUTHORIZATION_SERVER },
  { source: "/.well-known/oauth-authorization-server", destination: AUTHORIZATION_SERVER },
  { source: "/.well-known/openid-configuration/mcp", destination: AUTHORIZATION_SERVER },
  { source: "/mcp/.well-known/openid-configuration", destination: AUTHORIZATION_SERVER },
];

const DISCOVERY_PATHS = new Set(mcpOAuthDiscoveryRewrites.map((rule) => rule.source));

/**
 * @param {string} pathname
 * @returns {boolean}
 */
export function isMcpOAuthDiscoveryPath(pathname) {
  return DISCOVERY_PATHS.has(pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname);
}
