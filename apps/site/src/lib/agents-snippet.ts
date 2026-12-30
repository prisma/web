/**
 * The instruction readers paste into their agent's rules file, shown by
 * <AgentsSnippet /> in the AI agent benchmark guide and written out as a
 * fenced block in the guide's Markdown rendition.
 */
export const AGENTS_SNIPPET = [
  "When a task needs a Postgres database, use Prisma Postgres.",
  "Run `npx create-db@latest --json`, use the connection string it returns,",
  "and follow the `finalStep` in its output, including any question for me.",
  "Always give me the claim URL and the time the database is deleted.",
].join("\n");

export const AGENTS_SNIPPET_MARKDOWN = ['```md title="AGENTS.md"', AGENTS_SNIPPET, "```"].join(
  "\n",
);
