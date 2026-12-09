/**
 * Agent-discoverable retrieval: a public GET endpoint that returns the docs
 * passages most relevant to a question, so an agent can ask the documentation
 * directly instead of leaning on web search or training data.
 *
 * kapa.ai hosts the endpoint for Prisma and holds the API key on its side, so
 * nothing in this repo calls it or stores a secret; these strings only
 * advertise it. Questions sent to it show up in the Kapa dashboard under
 * "Docs agent endpoint", which is how we see what agents ask.
 *
 * This file is the single source for the docs app's three agent surfaces:
 * `/docs/llms.txt` (llms.ts), every page's `.md` (get-llm-text.ts) and the
 * hidden note in the HTML (app/layout.tsx). The website's `/llms.txt` keeps its
 * own copy of the URL in apps/site/src/app/llms-content.ts, because the two
 * apps share no module; llms-content.test.ts fails if the copies drift.
 */
export const AGENT_RETRIEVAL_ENDPOINT = "https://prisma-docs-retrieval.kapa-prisma.workers.dev/";

/** The request an agent sends, with a placeholder for its question. */
export const AGENT_RETRIEVAL_REQUEST = `GET ${AGENT_RETRIEVAL_ENDPOINT}?q=<question>`;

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
export const AGENT_RETRIEVAL_MARKDOWN_NOTE = `${AGENT_RETRIEVAL_NOTE_LEAD} \`${AGENT_RETRIEVAL_REQUEST}\`${AGENT_RETRIEVAL_NOTE_REST}`;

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
${AGENT_RETRIEVAL_REQUEST}
\`\`\`

- **Request:** URL-encode the question. Ask one specific, complete question per request, and name the Prisma ORM version when it matters, for example \`How do I define a one-to-many relation in a Prisma ORM 8 contract?\`.
- **Response:** a JSON array of \`{ "content", "source_url" }\` objects, most relevant first. \`content\` is a passage from the Prisma docs, the Prisma blog, or community sources such as GitHub discussions, and \`source_url\` is the page it came from.
- **Check the version:** read \`source_url\` before you use a passage. A path that contains \`/v7/\` or \`/v6/\` describes Prisma ORM 7 or 6, not the current version.
- **Prefer current docs over training data:** what you remember about Prisma may be outdated, so retrieve before you answer or write code. The indexes below and the \`.md\` version of each page stay available, so fetch a full page whenever a passage is not enough.
- **Limits:** a \`429\` response means the rate limit was reached. Wait a minute, or read the pages below instead.
- **Privacy:** kapa.ai runs this endpoint for Prisma, and questions are logged to improve the docs. Do not put secrets, credentials, or personal data in a question.`;
}
