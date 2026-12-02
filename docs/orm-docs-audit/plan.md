# Prisma ORM 8 docs audit: plan

Updated 2026-12-01. The other files in this folder (`docs/orm-docs-audit/` on the prisma/web branch `docs/orm8-docs-audit-design`) hold the detail and the history.

## What the project is for

1. The Prisma ORM 8 docs are correct: every command, code sample and printed output on the site matches the latest release. This covers the unversioned docs only, not the Prisma ORM 6 and 7 copies under `v6/` and `v7/`.
2. The docs contain no workarounds. A workaround is a passage that tells readers to add a step or avoid something because one of our tools is wrong. We fix the tool, and when a release ships the fix, we remove the passage. This project finds the workarounds, gets their tools fixed, and removes the passages.

## Where it stands

| Work | State |
| --- | --- |
| First audit, September 2026, against `8.0.0-rc.9`: the Prisma ORM entry pages reorganised around the reader's starting point, 35 corrections, 22 new pages | Done |
| Second audit, 20 November 2026, against `8.0.0-rc.24`: 197 findings, fixed in eight pull requests | Done, all merged on 20 November |
| Find every workaround on the site | Done on 22 November: 99 entries, in `workarounds-inventory.md` |
| Remove each workaround whose fix has been released | Up to date with ORM `8.0.0-rc.25`; repeats with each release |

## What is left

The next action today is the Accelerate and early access pages under "Out of date with the calendar" below. Everything else waits on a release, on a tool fix, or on someone else.

### On the day the `prisma` CLI release that carries ORM 8.0.0-rc.26 is published

From ORM `8.0.0-rc.26`, an app lists in its own `package.json` the shared Prisma packages its database package is built from (the "platform packages"), because each database package names them as exact peer dependencies (prisma/orm#31204). prisma/web#8961 adds them to every install step, sample and `orm init` description; it was written for 8.0.1 and was retargeted to rc.26 on 2 December. `orm init` runs on the CLI's own toolchain, so the pages are only true once the CLI release that carries rc.26 is out. The coordinated release order (blackwell-57 coordinates) is: ORM, Composer, CLI, ParadeDB, then #8961, then odin-65's rc.26 docs sync. Pin the new CLI version in #8961 when it is cut, and run the checks in `release-day-platform-packages.md` first. The agent session actaeon-80 owns it.

The notes for readers coming from an earlier release candidate are already gone: prisma/web#8981 removed them from 40 pages on 1 December.

### After each release of any of our tools

Remove the workaround passages whose fixes the release contains. The progress section of `workarounds-inventory.md` lists each fix and the passages it unblocks. Waiting for an ORM release:

- prisma/orm#31284 (merged): migration advice tells you to adopt an existing database with `db sign` first. No passage comes out; the generated error reference changes.
- prisma/orm#31288 (merged): every command accepts a migration directory path wherever it accepts a migration name, and `migration new --from` takes what `migration plan --from` takes. Two workarounds come out.
- prisma/orm#31291 (in review): `db init` and `db update` leave the `db` ref alone in CI. The pages' tables of which command moves the `db` ref change with it.

### Fix the tool defects behind the remaining workarounds

Counted as entries in `workarounds-inventory.md`; one entry is one defect, which may appear on several pages.

| Tool | Entries | State |
| --- | --- | --- |
| Prisma ORM (prisma/orm) | 46 | 6 fixed and released, 2 partly. The agent session hypnos-20 is fixing the rest, one pull request at a time, and records each in the inventory. New on 2 December: `orm init` writes caret ranges under npm (`^8.0.0-rc.26`), because `formatAddArgs` and `formatAddDevArgs` in `cli/src/commands/init/detect-package-manager.ts` pass no exact-save flag, while the versioning policy lists release candidates exactly; hypnos-20 fixes it for rc.27 |
| The `prisma` command-line tool (prisma/prisma-cli) | 14 | Not started. The largest: it has no `studio` command, so about ten pages send readers to the Prisma ORM 7 tool |
| Composer | 12 | Not started. Five are filed as prisma/composer#467 to #471 |
| create-prisma | 9 | Not started |
| Studio | 3 | Not started |
| Compute and Prisma Postgres | 10 | Not started |

Only the five Composer entries are filed as issues. The rest are recorded only in the inventory.

### Out of date with the calendar

- The Accelerate pages (`apps/docs/content/docs/accelerate/`) say Accelerate in front of your own database "will be retired on December 1, 2026". From 2 December, say in the past tense that it was retired. Remove the four Accelerate workarounds (A1 to A4 in the inventory) where they describe only that retired setup.
- `apps/docs/content/docs/postgres/migrate-from-ea-to-ga.mdx`, on moving a Prisma Postgres database from early access to general availability, says early access databases will be deleted on a date that has passed. Say what happened instead.

### Waiting on other people

- The Supabase page: Ankur's draft prisma/web#8131, not updated since 26 October. Next step: ask Ankur whether he will finish it.
- Example apps in `prisma/prisma-examples`, one folder per starting point, with versions bumped at each release. The shape is recorded in `changes.md` under "Decisions needed". The work needs an owner.

## Shelved

Five pages the second audit found missing, shelved on 21 November:

- Quickstarts for SQLite and MySQL: both databases are proofs of concept, so the docs do not present them as something to build on.
- A page on moving between release candidates: no longer needed once 8.0.1 is out.
- A reference for `prisma lsp`, and a guide to deploying a MongoDB app: not wanted now.

## Where the detail is

- `workarounds-inventory.md`: every workaround, by the repository that owns the fix, and the progress of each fix.
- `release-day-platform-packages.md`: the checks to run before merging prisma/web#8961.
- `changes.md`: item by item, what the two audits found and which pull request fixed each finding.
- `release-check-2026-11-26/` and `release-check-2026-11-28/`: the evidence for which workarounds each release fixed.
- `audit/` (September audit) and `audit-2026-11-20/` (November audit): the findings page by page, with sources.
