# Brief: finish merging main into #8961, and retarget it from 8.0.1 to 8.0.0-rc.26

Worktree: `/Users/wmadden/Projects/prisma/web/.claude/worktrees/prisma-docs-branch-review-476678/wip/pp-wt`, branch `actaeon-80/docs-platform-packages` (prisma/web#8961). A `git merge origin/main` is in progress with five conflicted files. Do not commit; I will. Do not push.

## What the pull request is for

From the next Prisma ORM release, an app lists in its own `package.json` the platform packages its database library is built from (the library names them as peer dependencies, so the app has one copy of each). prisma/orm#31204 made that change. #8961 updates every install step, `package.json` sample and `orm init` description on the docs site, and explains it on `orm/supported-databases.mdx` ("What your package.json lists"). It was written for version `8.0.1`. That premise is out of date: #31204 is on prisma/orm main, so it ships in `8.0.0-rc.26`, which is about to be published in a coordinated release. The pull request will merge the day rc.26 is published, immediately before another branch (odin-65's rc.26 sync, which updates version numbers and other rc.26 changes on 79 pages and has dropped its own platform-package edits so this pull request owns them).

## Step 1: resolve the five conflicts

Files: `cli/orm-init.mdx`, `orm/reference/sql-query-builder.mdx`, `orm/release-status.mdx`, `orm/supported-databases.mdx`, `orm/supported-versions.mdx` (under `apps/docs/content/docs/`).

Main has moved on a lot since this branch was written: the MySQL and MariaDB sections of supported-databases and the script/CI, exit-code and error sections of orm-init were rewritten and fact-checked (prisma/web#8982); notes about earlier release candidates were removed (#8981); the versioning policy moved to `/versioning-and-support` (so links to `/orm/versioning-and-support` are wrong everywhere on this branch, conflicted or not; fix them all); main's wording describes the maturity levels as starting at release 8.0.

Rule: take main's text, then re-apply only this branch's platform-package change to it (what the app lists, what `orm init` installs, the peer dependencies, the new errors `CLI.INIT_REQUIRED_PEERS_NOT_INSTALLED` / `CLI.INIT_REQUIRED_PEERS_AT_ANOTHER_VERSION` and the peer-install failure, the "What your package.json lists" section and links to it). Do not bring back anything main removed (history notes, "without a quickstart yet", wording #8982 corrected). For `orm init`'s error table, keep main's four-column table with "What to do" and add this branch's new rows in that shape. Check each claim you carry over against prisma/orm source (`/Users/wmadden/Projects/prisma/orm`: `git fetch -q origin`, read `origin/main` with `git show`/`git grep`, check out nothing) and the CLI engine (`/Users/wmadden/Projects/prisma/prisma-cli`, same rules).

## Step 2: retarget every version and every mention of 8.0.1

Facts for rc.26, from the release plan (`node scripts/print-release-plan.ts 8.0.0-rc.26` on the ORM release branch, relayed by the ORM release session):

- Every `@prisma/orm-*` package publishes as exactly `8.0.0-rc.26`, including the Early Access ones (`orm-mongo`, `orm-sqlite`, `orm-mysql`, `orm-mariadb`, their `orm-target-*`, `orm-family-mongo`, `orm-extension-supabase`). No `-ea.N` suffix: that starts at 8.0. So every `8.0.1-ea.0` becomes `8.0.0-rc.26`, and every explanation of the `-ea` suffix in this branch's text goes (it is not true for rc.26; the versioning policy page already covers 8.0).
- Peers each database package names, all at `8.0.0-rc.26`:
  - `@prisma/orm-postgres`: `orm-family-sql`, `orm-framework`, `orm-target-postgres`, `orm-toolchain`
  - `@prisma/orm-mongo`: `orm-family-mongo`, `orm-framework`, `orm-target-mongo`, `orm-toolchain`
  - `@prisma/orm-sqlite`: `orm-family-sql`, `orm-framework`, `orm-target-sqlite`, `orm-toolchain`
  - `@prisma/orm-mysql`: `orm-family-sql`, `orm-framework`, `orm-target-mysql`, `orm-toolchain`
  - `@prisma/orm-mariadb`: `orm-family-sql`, `orm-framework`, `orm-mysql`, `orm-target-mariadb`, `orm-target-mysql`, `orm-toolchain`
  Check each list against the `peerDependencies` in prisma/orm main's `package.json` files and report any difference.
- `@prisma/orm-toolchain` names `@prisma/cli-engine` `0.10.4` exactly as a peer. Applications no longer list `@prisma/cli-engine`; configs import from `prisma/config`. Make the branch consistent with that.
- `prisma` (the CLI): the release that takes rc.26 is not cut yet; keep whatever main pins today (`8.0.0-rc.36`) and do not invent a number.
- Composer 0.40 pins ORM `8.0.0-rc.25`, where the platform packages are not peers. Leave Composer and Compute pages' install instructions as main has them: revert this branch's change to `composer/service-input.mdx` unless it is true for Composer 0.40, and say in the report what you did.

Replace every `8.0.1` in the branch's text: version pins become the rc.26 versions above; prose such as "from 8.0.1" or "in release 8.0" that is about this change becomes the plain present tense ("an app lists …"), with no version history (the docs describe current behaviour only). Run `git grep -n "8\.0\.1" -- apps/docs/content/docs ':!*/v6/*' ':!*/v7/*'` at the end; nothing this branch added may remain.

## Rules

- Read `apps/docs/AGENTS.md` first. No workarounds for Prisma tool defects, no meta commentary, no history, plain English, no hard-wrapped prose.
- After resolving, run, through the machine's shared lock because other sessions build on this machine and unlocked heavy commands have crashed it: `cd apps/docs && lockf -t 3600 /Users/Shared/claude-shared/heavy-command.lock npx fumadocs-mdx && lockf -t 3600 /Users/Shared/claude-shared/heavy-command.lock pnpm run lint:links` (run `lockf -t 3600 /Users/Shared/claude-shared/heavy-command.lock pnpm install --frozen-lockfile` at the worktree root first if dependencies are missing), and `pnpm run lint:versions` there if it exists, also under the lock. Run nothing else heavy: no build, no test suite.
- Then `git add` the resolved files (do not commit).

## Report

Under 400 words: how you resolved each conflict, every place you changed a version or 8.0.1 wording (a count per file is enough), any peer list that differs from source, what you did with the Composer page, and the check results.
