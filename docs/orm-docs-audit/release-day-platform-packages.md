# Release-day checks for the platform-packages docs change

Paths are relative to `apps/docs/content/docs/`. Line numbers are at the second fix-round commit (the third round moved some by a line or two) on branch `actaeon-80/docs-platform-packages`.

## Before merging

0. After the release is published, run `pnpm lint:versions:fix` in `apps/docs`. It rewrites the tracked pins (`prisma`, `@prisma/orm-postgres`, `@prisma/orm-mongo`, `@prisma/prisma7`, `@prisma/cli-engine`) and bare `-rc.N` mentions to the new `latest`, including the `rc.25` and `rc.36` pins left on purpose, such as the `latest` table in `orm/release-status.mdx` and the skills lines in the init transcripts. Then check by hand the lines it does not catch, listed below.
1. Publish check: `npm view @prisma/orm-postgres dist-tags` shows `latest: 8.0.1`, and `npm view @prisma/orm-mongo dist-tags` shows `latest: 8.0.1-ea.0`. If the Early Access packages are numbered otherwise, every `8.0.1-ea.0` below changes.
2. Peer ranges: `npm view @prisma/orm-postgres@latest peerDependencies` shows the platform packages at `~8.0.1`, `pg` at `^8.22.0`, `@types/pg` at `^8.20.0` and `temporal-polyfill` at `^1.0.8`. `@prisma/orm-mongo@latest` shows family and target at `~8.0.1-ea.0`, framework and toolchain at `~8.0.1`, `mongodb` at `^7.0.0`. The init transcripts below are derived from those ranges, including the non-ORM ones (`@types/pg@^8.20.0`, `temporal-polyfill@^1.0.8`, `mongodb@^7.0.0`).
3. A `prisma` release must carry `@prisma/orm-toolchain` and `@prisma/orm-framework` at 8.0.1 (`npm view prisma@latest dependencies`), with a toolchain that contains prisma/orm#31253 (init no longer adds `@prisma/cli-engine` and writes the `prisma/config` import). Until it does, `npx prisma orm init` does not install the platform packages, and every page that says it does is wrong. On 2026-11-30, `prisma@latest` (`8.0.0-rc.36`) and `prisma@dev` (`8.0.0-rc.36-dev.202`) still carry `8.0.0-rc.25(-dev.9)`.
4. `prisma/config` is exported by `packages/prisma/package.json` on prisma-cli `origin/main`, and by the published `prisma@latest` (`8.0.0-rc.36`). Check the release that carries 8.0.1 still exports it.
5. Run `npx prisma@latest orm init --yes --target postgres --authoring psl` and `--target mongodb` in empty folders, with npm and with pnpm, and compare the output with the transcripts below. They were written from source (init on prisma/orm `main`; the spinner quoting from `shellQuote()` in prisma-cli `packages/cli-engine/src/package-manager.ts`), not from a run.
6. Check the levels in `orm/supported-databases.mdx` (table, intro, meta description, "What the labels mean") against `packages/0-shared/publish-surface/src/levels.ts` on the day.
7. `@prisma/orm-better-auth`'s peer range for `@better-auth/core` (`>=1.7.22 <1.8.0` at `8.0.1-dev.5`): check `npm view @prisma/orm-better-auth@latest peerDependencies` and update `orm/supported-databases.mdx` 126.
8. `@prisma/orm-extension-supabase` at `8.0.1-ea.0`: check, `orm/supported-databases.mdx` 125.

## Lines whose version must be checked

Hand-install commands with an Early Access version:

- `orm/supported-databases.mdx`: 84-86 (the `-ea` explanation and the `~8.1.0-ea.0` example), 90 (pnpm), 96 (MongoDB), 103 (MySQL), 110 (MariaDB), 117 (SQLite), 125 (Supabase)
- `guides/upgrade-prisma-orm/mongodb.mdx`: 100 (the install command init prints on a Prisma 6 project), 168 (step 1.2)

Sample `package.json` lines at `^8.0.1`:

- `orm/supported-databases.mdx`: 59-63
- `guides/deployment/docker.mdx`: 134-138
- `guides/deployment/turborepo.mdx`: 231-235, and 236-238 (`@types/pg`, `pg`, `temporal-polyfill` ranges as pnpm writes them), 243 (`prisma` exact version)

Init transcripts: the required-peers spinner line (single-quoted specs) and the `installed` tree, including the `@types/pg@^8.20.0` and `temporal-polyfill@^1.0.8` tree lines:

- `guides/deployment/cloudflare-workers.mdx`: 77, 95-103
- `guides/deployment/docker.mdx`: 72, 90-98
- `guides/deployment/pnpm-workspaces.mdx`: 71, 73, 93-101
- `guides/deployment/turborepo.mdx`: 106, 124-132
- `guides/switch-to-prisma-orm/from-drizzle.mdx`: 160
- `guides/switch-to-prisma-orm/from-mongoose.mdx`: 131, 148-155
- `guides/switch-to-prisma-orm/from-sql-orms.mdx`: 110-118
- `guides/frameworks/react-router-7.mdx`: 85-93
- `guides/frameworks/solid-start.mdx`: 87-95
- `guides/frameworks/vike.mdx`: 68-76
- `(index)/prisma-orm/quickstart/existing-app/postgresql.mdx`: 59-67
- `(index)/prisma-orm/quickstart/existing-app/mongodb.mdx`: 59-66

Version text in `cli/orm-init.mdx` line 57 (`^8.0.1`, `~8.0.1-ea.0`, `~8.0.1`, `8.0.1-ea.0`).

## Checks this change could not make

- `cli/orm-init.mdx`, after the exit-code table: the page says that when the library installs but a required peer then fails to install, init stops with exit code `2` and `CLI.PACKAGE_MANAGER_FAILED`, with the removal command. That is read from the source (`TargetPackageRefusedAfterInstall` and `withPackagesAddedAction` in `init-target-package.ts` and `init-inputs.ts`; prisma-cli `settlement.ts` settles a thrown error with exit `2`), not from a run. Check it in a run, for example with a registry that refuses `@prisma/orm-framework`, and confirm the exit code, the error code and the removal command.
- `"type": "module"` on a new project: run `npx prisma@latest orm init --yes --target postgres --authoring psl` in an empty folder with no `package.json`, and in a folder after `npm init -y` with the `"type"` line removed. `cli/orm-init.mdx` and `orm/supported-versions.mdx` say, as the CLI README does, that init adds `"type": "module"` when `package.json` lists no dependencies yet. The second fact check suspects prisma/orm#31093 broke this: init now installs the library before it writes the files, so `declaresRuntimeDependencies()` in `init-scaffold.ts` may always be true. If the run shows no `"type"` line, that is a tool defect to fix in prisma/orm; do not reword the pages around it.
- `orm/versioning-and-support.mdx` 13-17: the "Not in effect yet" note says release 8.0 has not been released. Remove it on release day.

- `guides/deployment/pnpm-workspaces.mdx`: this change removed the gotcha about a broken `@prisma/cli-engine` link in `packages/database/node_modules` on pnpm 12.0 to 12.4.0, and the pointer to it after the init output. Since prisma/orm#31253 the app does not list the engine, so that link no longer exists. On release day, run the guide with pnpm 12.0 to 12.4.0 and check whether the defect now shows up elsewhere, such as inside `prisma`'s folder. If it does, it is a pnpm defect, and the guide can name it again.
- `orm/reference/error-reference.mdx` is generated from `v8.0.0-rc.25`. It has no `CLI.INIT_REQUIRED_PEERS_NOT_INSTALLED` or `CLI.INIT_REQUIRED_PEERS_AT_ANOTHER_VERSION` entries, so `cli/orm-init.mdx` names them without links. Check the sync runs for `v8.0.1`, then link the two rows in the exit-code table (`cli/orm-init.mdx`) to their entries.
- `create-prisma` (prisma/create-prisma, not checked): if its templates list only the library, a Yarn user's new app fails to load. `orm/supported-databases.mdx` 21 and the quickstarts say it installs the right library.

## Not changed here, but stale on release day

`pnpm lint:versions` catches these once `latest` moves, because they are pins of tracked packages:

- `guides/upgrade-prisma-orm/postgresql.mdx`: `prisma --version` prints `8.0.0-rc.36`
- `guides/upgrade-prisma-orm/postgresql-incremental.mdx`: `8.0.0-rc.36` or newer
- `orm/release-status.mdx`: the `latest` table
- `guides/deployment/turborepo.mdx`: 243
- the `Prisma agent skills are out of date (installed @prisma/orm-postgres 8.0.0-rc.25 ...)` lines in the init transcripts

Not caught by the lint:

- The "release candidate" text across the site. `orm/release-status.mdx` (title, intro, "has not reached general availability yet", "What you get when you install today") and the "Prisma ORM 8 is a release candidate" notes on most guides, such as `(index)/prisma-orm/from-scratch.mdx`. No open pull request moves them; this change merged alone puts GA install steps beside RC status text everywhere except `orm/supported-databases.mdx`.
- `guides/compute/deploy-existing-app.mdx` 31-33: the Console setup requires `@prisma/orm-postgres` `8.0.0-rc.25` exactly. Check what it requires at GA.
- `composer/service-input.mdx` 289: says to add `@prisma/orm-postgres@8.0.0-rc.25` and the platform packages at that version. Check against the Composer release on the day; Composer may then accept a caret range.
- `orm/extensions/postgis.mdx` 23-26 and `orm/extensions/arktype-json.mdx` 27-30: the `ERESOLVE` paragraph and `--save-exact` command assume Composer pins an exact `@prisma/orm-postgres`.

## How lint:versions treats these lines

`apps/docs/scripts/lint-versions.ts` (with `version-utils.ts`) checks only `name@X.Y.Z` pins of `prisma`, `@prisma/orm-postgres`, `@prisma/orm-mongo`, `@prisma/prisma7` and `@prisma/cli-engine`, and bare `X.Y.Z-rc.N` mentions not preceded by a history phrase such as "as of". Its pattern needs a digit right after `@`, so a range such as `@prisma/orm-postgres@^8.0.1` or `"@prisma/orm-mongo@~8.0.1-ea.0"` is never checked, nor is a `package.json` line such as `"^8.0.1"`, nor any platform package. It will not flag any line this change added. The checks above are manual.
