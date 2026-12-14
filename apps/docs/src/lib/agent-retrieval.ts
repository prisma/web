/**
 * Agent-discoverable retrieval: a public GET endpoint that returns the docs
 * passages most relevant to a question, so an agent can ask the documentation
 * directly instead of leaning on web search or training data.
 *
 * The docs app serves it at /docs/retrieve (app/retrieve/route.ts), which adds
 * Prisma's Kapa API key and forwards the question to Kapa's Retrieval endpoint
 * (lib/agent-retrieval-proxy.ts). Questions show up in the Kapa dashboard, one
 * integration per `src`, which is how we see what agents ask and which link
 * brought them.
 *
 * This file is the single source for the docs app's three agent surfaces:
 * `/docs/llms.txt` (llms.ts), every page's `.md` (get-llm-text.ts) and the
 * hidden note in the HTML (app/layout.tsx). The website's `/llms.txt` keeps its
 * own copy of the URL in apps/site/src/app/llms-content.ts, because the two
 * apps share no module; llms-content.test.ts fails if the copies drift.
 */
import type { AgentRetrievalSource } from "./agent-retrieval-proxy";

export const AGENT_RETRIEVAL_ENDPOINT = "https://www.prisma.io/docs/retrieve";

/**
 * The request an agent sends from one surface, with a placeholder for its
 * question. `src` comes first so an agent that appends to the URL keeps it.
 */
export function agentRetrievalRequest(src: AgentRetrievalSource) {
  return `GET ${AGENT_RETRIEVAL_ENDPOINT}?src=${src}&q=<question>`;
}

export const AGENT_RETRIEVAL_HTML_REQUEST = agentRetrievalRequest("docs-html");
export const AGENT_RETRIEVAL_MARKDOWN_REQUEST = agentRetrievalRequest("docs-md");
export const AGENT_RETRIEVAL_LLMS_TXT_REQUEST = agentRetrievalRequest("docs-llms-txt");

/**
 * The per-page note (HTML and Markdown), in two halves around the request so
 * each surface can mark the request up as code. It follows the llms.txt
 * pointer, which is where the full instructions live, but an agent can act on
 * it without reading them, so it repeats the two cautions that matter most:
 * results can be for an older version, and questions are logged.
 */
export const AGENT_RETRIEVAL_NOTE_LEAD = "To search the docs with a question, send";
export const AGENT_RETRIEVAL_NOTE_REST =
  ": it needs no authentication and returns the most relevant passages as JSON. Check each passage's source_url for the version it describes, and keep secrets and personal data out of the question.";

/**
 * The note for a page's `.md`. The request sits in backticks because
 * `<question>` is a valid inline HTML tag in CommonMark: left bare, a renderer
 * drops it and the agent is told to send an empty `q`.
 */
export const AGENT_RETRIEVAL_MARKDOWN_NOTE = `${AGENT_RETRIEVAL_NOTE_LEAD} \`${AGENT_RETRIEVAL_MARKDOWN_REQUEST}\`${AGENT_RETRIEVAL_NOTE_REST}`;

/**
 * The section near the top of `/docs/llms.txt`. Agents and their fetch tools
 * often read only the start of a long file, so llms.ts places this directly
 * after the opening changelog note.
 *
 * The wording has to stay compatible with that note: the changelog check comes
 * first, and the indexes and `.md` pages stay authoritative. It offers the
 * endpoint as the quick way to look a topic up, not as the only source.
 */
export function buildAgentRetrievalSection(): string {
  return `## Ask the documentation a question

To look a topic up, you can ask the docs directly with one GET request. No authentication is needed:

\`\`\`
${AGENT_RETRIEVAL_LLMS_TXT_REQUEST}
\`\`\`

- **Request:** URL-encode the question. Ask one specific, complete question per request, and name the Prisma ORM version when it matters, for example \`How do I define a one-to-many relation in a Prisma ORM 8 contract?\`. Keep \`src\` as it is. You can add \`&agent=<your-name>\` so we can tell which agents use the endpoint.
- **Response:** a JSON array of \`{ "content", "source_url" }\` objects, most relevant first. \`content\` is a passage from the Prisma docs, the Prisma blog, or community sources such as GitHub discussions, and \`source_url\` is the page it came from.
- **Check the version:** read \`source_url\` before you use a passage. A path that contains \`/v7/\` or \`/v6/\` describes Prisma ORM 7 or 6, not the current version.
- **Prefer current docs over training data:** what you remember about Prisma may be outdated, so retrieve before you answer or write code. The indexes below and the \`.md\` version of each page stay available, so fetch a full page whenever a passage is not enough.
- **Limits:** a \`429\` response means the rate limit was reached. Wait the number of seconds in its \`Retry-After\` header, or read the pages below instead.
- **Privacy:** Prisma runs this endpoint on kapa.ai's search, and questions are logged to improve the docs. Do not put secrets, credentials, or personal data in a question.`;
}
