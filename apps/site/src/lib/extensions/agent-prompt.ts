import { COMMUNITY_REGISTRY_PATH, USAGE_SNIPPETS_PATH } from "./submission";

export { USAGE_SNIPPETS_PATH };

/** Where an entry's shape and rules are defined, in prisma/web. */
export const ENTRY_TYPE_PATH = "packages/ui/src/data/extensions.ts";

/**
 * The prompt the submit page offers for a coding agent working in the
 * extension's own repository. The agent can read the code, so it writes the
 * listing from what the extension actually does and adds the usage example
 * the form cannot collect, then opens a pull request.
 * The page shows the intro and steps as formatted text, with backticked spans
 * as code; copying gives the plain text in `AGENT_PROMPT`. The repository
 * paths are checked against the repo in scripts/extensions-registry.test.ts.
 */
export const AGENT_PROMPT_INTRO =
  "List this repository's Prisma ORM 8 extension in the directory at prisma.io/extensions.";

export const AGENT_PROMPT_STEPS = [
  "Read this repository's package.json, README, and source to learn what the extension adds and how a project sets it up. Its package.json must list the `prisma-orm-extension` keyword. In the latest version on npm (`npm view <package> dependencies peerDependencies`), the dependencies and peer dependencies on `@prisma/orm-*` packages must accept the current Prisma ORM release (`npm view @prisma/orm-postgres version`). If they don't, stop and tell the author, because the directory lists only packages that do.",
  `Fork prisma/web and add one entry to \`${COMMUNITY_REGISTRY_PATH}\`. If this extension (the same package and, if it has one, \`module\`) already has an entry with \`hidden\`, delete that field instead of adding an entry, and keep its \`addedAt\`. Follow the \`ExtensionEntry\` type and \`validateExtensionEntry\` in \`${ENTRY_TYPE_PATH}\`. Write the \`tldr\` (the one-line summary on its card, 30 to 140 characters) and the \`description\` (the "What it does" section on its page, 80 to 4,000 characters of Markdown like a short README: what it adds, the problem it solves, and anything the database needs first, in paragraphs, short lists and backticked code, with no images or HTML and no setup steps) from the code, not from marketing copy. Set \`level\` to the maturity level the extension's author picks from https://www.prisma.io/docs/versioning-and-support#maturity-levels: ask them, and use \`early-access\` if they don't pick one. Set \`addedAt\` of a new entry to today's date.`,
  `Add a setup example for the entry's slug to \`HAND_WRITTEN\` in \`${USAGE_SNIPPETS_PATH}\`, taken from the README's setup code.`,
  'Run `pnpm --filter docs run generate:extensions-catalog` to refresh the docs table. Then run `pnpm check` and `pnpm --filter site test`, then open a pull request titled "feat(extensions): list <name>" that links this repository.',
] as const;

export const AGENT_PROMPT = [
  AGENT_PROMPT_INTRO,
  "",
  ...AGENT_PROMPT_STEPS.map((step, index) => `${index + 1}. ${step}`),
].join("\n");
