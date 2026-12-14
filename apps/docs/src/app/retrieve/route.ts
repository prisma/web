/**
 * Agent retrieval endpoint at /docs/retrieve?q=<question>.
 *
 * Agents find it through /docs/llms.txt, every page's `.md`, a hidden note in
 * the HTML and the site's /llms.txt (see lib/agent-retrieval.ts). It lives
 * outside /docs/api/ because robots.txt disallows that path, and agents that
 * honour robots.txt would skip it. The handler is lib/agent-retrieval-proxy.ts.
 */
import { handleAgentRetrieval } from "@/lib/agent-retrieval-proxy";

export const dynamic = "force-dynamic";

function config() {
  return {
    KAPA_RETRIEVAL_API_KEY: process.env.KAPA_RETRIEVAL_API_KEY,
    KAPA_PROJECT_ID: process.env.KAPA_PROJECT_ID,
    KAPA_RETRIEVAL_INTEGRATION_ID: process.env.KAPA_RETRIEVAL_INTEGRATION_ID,
    KAPA_RETRIEVAL_INTEGRATION_IDS: process.env.KAPA_RETRIEVAL_INTEGRATION_IDS,
    KAPA_RETRIEVAL_SOURCE_GROUP_IDS: process.env.KAPA_RETRIEVAL_SOURCE_GROUP_IDS,
  };
}

export function GET(request: Request) {
  return handleAgentRetrieval(request, config());
}

export function OPTIONS(request: Request) {
  return handleAgentRetrieval(request, config());
}
