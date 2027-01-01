# AGENTS.md — Prisma docs app

## Documentation taxonomy

Classify every docs page as one of three kinds before writing or moving content:

1. **Reference**: interface contracts. CLI commands, flags, REST API endpoints, parameters, config file fields, environment variables, API signatures.
2. **Concepts**: platform fundamentals. Projects, workspaces, branching, environment variables as a topic, how things work.
3. **Guides**: getting-started and structured step-by-step material.

## Placement rules

1. Reference material lives under `content/docs/cli/`, `content/docs/rest-api/`, or a section's `---Reference---` meta.json block. Never document flags, parameters, or endpoints in full inside a concept or guide page; link to the reference page instead.
2. A product section may keep a thin `cli-reference.mdx` pointer page that links into `cli/*`. `content/docs/compute/cli-reference.mdx` is the canonical example. Full command references live in `cli/`; the Prisma 7 CLI is under `cli/v7/`.
3. The section is named "REST API" (folder `rest-api`). Do not reintroduce "Management API" in titles, nav, prose, or new URLs. Code identifiers (`@prisma/management-api-sdk`, `createManagementApiClient`) keep their names.
4. Sidebar grouping (Build/Deploy/Manage/Reference) is UI config in `src/lib/sidebar-sections.tsx`, not content structure. Do not add grouping separators to the root `content/docs/meta.json`.

## Moving or renaming pages

1. Add a redirect in the live region of `next.config.mjs` `redirects()` (near the `/llms/next.txt` entry). Run `pnpm audit:redirects:strict` after.
   Every redirect also answers the page's `.md` copy: `next.config.mjs` redirects get their `.md` form automatically (`markdown-redirects.mjs`). After editing `vercel.json` by hand, run `pnpm --filter docs redirects:md`; the root `pnpm test` fails until you do. Never add a separate `.md` rule.
2. Re-run `npx tsx scripts/add-url-frontmatter.ts` after any file move; the required `url:` frontmatter goes stale silently and no linter catches it.
3. New top-level sections need an entry in `llmsSections` in `src/lib/llms.ts` (see `.claude/skills/docs-agent-ready`).
4. Do not rename the `orm/`, `cli/`, or `guides/` folders or their meta.json titles, and keep the `orm/v7`, `cli/v7`, `guides/v7`, and `(index)/v7` meta.json titles exactly `"v7"`: `src/lib/version.ts` path maps and `src/lib/versioned-sidebar-tree.ts` match on those strings and break the version switcher silently.

## A defect in a Prisma tool is never worked around in the docs

Will Madden, 2026-11-22: "There should be NO workarounds in the docs for our own tools, EVER", and "if an agent is given the task to write docs, it's NOT acceptable for it to work around issues in our tools. that makes it look like we don't know what we're doing".

What happened: agents writing and checking the Prisma ORM 8 docs ran every example. When a Prisma tool misbehaved, they wrote a sentence that steered the reader around it, such as "do not run the command this error suggests, run this one", "pass `--advance-ref db`, because `npm run migrate` does not update the ref", or "install the matching `@types/pg` version". The defect went into a plan nobody acted on. After two months the docs held dozens of these passages and the tools were still broken.

Why it matters: Prisma owns these tools: the `prisma` CLI, the `@prisma/orm-*` packages and extensions, `create-prisma` and its templates, Prisma Composer, Prisma Compute, Prisma Postgres, the skills, the editor extension. A page that explains how to step around our own bug tells every reader that we know the product is broken and chose to write about it. It also removes the reason to fix the bug, and the workaround stays on the page long after the cause is forgotten. The docs describe the product working as designed. A difference between that and what the tool does is a bug in the tool.

What follows when a tool does the wrong thing while you write or test a page:

1. Do not put the workaround, or a warning about the defect, on the page.
2. Reproduce the defect and get it fixed where it lives: fix it in the tool's repository yourself when you can, otherwise file an issue there with the reproduction. Tell the person you work for that you found a tool defect and what you did about it; do not report it as a docs decision.
3. Write the page for the fixed behaviour, and hold the affected passage or the whole pull request until a release contains the fix. If the page cannot wait, leave the affected path out and say so in the pull request description.

This does not cover three things, which the docs do explain: a limit of software Prisma does not own (PostgreSQL, a MySQL server setting, Node.js, Vercel), behaviour that is designed and intended, and a feature that does not exist yet ("X is not supported yet"). If you cannot tell a defect from intended behaviour, read the tool's source and design docs, then ask.

## Code blocks of command output

A `prisma-output` block shows output the `prisma` CLI printed, and the site colours it the way the CLI colours it in a terminal. The colours come from rules copied from the CLI's source (`packages/ui/src/mdx/prisma-output-colors.ts`), so they only fit text the `prisma` CLI wrote, copied unchanged.

Use `prisma-output` for the output of a `prisma` command: results starting `✔`, `✓`, `✘ [CODE]`, `⚠`, `ℹ` or `→`, `│  key:  value` headers, tables, migration graphs and `orm init` summaries. `prisma dev` and `prisma deploy` count too: their summaries, their `Address`/`Deployed` table and their `[CODE]` errors are the CLI's own. Lines the deploy engine passes through (Alchemy's messages and plan lines) are not, but a block that mixes them with the CLI's lines is still `prisma-output`, and the engine lines stay plain.

Use `text` for everything else: other tools' output (npm, Next.js, Docker, create-* scaffolders), `prisma` output that another tool prefixed or reflowed (turbo, `bun run --filter`, docker compose), output that is only the deploy engine's, and output an older release printed in a shape the CLI no longer prints. The CLI's rules would colour those wrongly.

Put the command the reader runs in its own block before the output: an `npm` block when it starts with `npx` or `npm` (the site offers it for pnpm, yarn and bun too), otherwise `bash`. When you copy a terminal session with `$` prompts, split it into that command block and an output block, in the language the command's tool calls for: `prisma-output` only when the command is `prisma`. When pnpm or bun echoes a `$ …` line for a script whose command is already in the block before, drop the echo line and keep the rest as `prisma-output`. A block in which another tool prefixes every line stays `text`.

`src/lib/prisma-output-colors.test.ts` snapshots the colours of every `prisma-output` block. If a block loses its colour or the test fails, check the fence is named `prisma-output`, and whether a newer `prisma` release printed the output in a different shape; if so, copy it again from the current release, or make it `text`. Run the test from `apps/docs`:

```bash
node --import tsx --import ./test/register-hooks.mjs --test src/lib/prisma-output-colors.test.ts
```

When the new colours in its diff are right, accept them by running the same command with `UPDATE_PRISMA_OUTPUT_SNAPSHOT=1` in front.

## Generated content

1. `content/docs/rest-api/endpoints/` and `public/prisma-rest-api.postman_collection.json` are generated. Never hand-edit; run `pnpm generate:rest-api-docs`.
2. The generator prepends redirects to `vercel.json` for endpoints that disappear from the OpenAPI spec; review them after each run.

## Validation

Run from `apps/docs`:

1. `pnpm lint:links` — internal links, anchors, `Card` hrefs. It does not check redirect destinations, `version.ts` path maps, `llms.ts` prefixes, or `url:` frontmatter.
2. `pnpm audit:redirects:strict` after adding redirects.
3. `pnpm lint:agent-ready` after touching sections, llms surfaces, or the OpenAPI explorer.
4. `pnpm types:check` and `pnpm build` for code changes.
5. `pnpm lint:versions` after pinning a Prisma package version. Every pin in the current docs must be the package's `latest` on npm, except `@prisma/cli-engine`, which must be the version that `prisma@latest` depends on; write "since `8.0.0-rc.10`" or use an "Added in" column for history.

## Evidence before a pull request

Before you open a pull request that changes a command, a code example or a step a reader follows, show the person you work for evidence that it works, and put a short summary of it in the pull request description:

1. The validation above passes for what you touched, and the docs build (`pnpm build`) passes.
2. You ran every changed command or example yourself, in a fresh directory, exactly as the rendered page reads, on the Prisma version the page installs. When the page offers package-manager tabs, run at least the npm and pnpm tabs. Note what you saw (for example, which tables Studio showed).
3. Screenshots of the changed parts of the rendered page, including each package-manager tab whose command you changed.

If you cannot produce a piece of this evidence, say so in the pull request description instead of opening it as if the change were verified.
