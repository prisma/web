# Prisma ORM 8 docs: plan

Updated 18 December 2026.

## Goal

Get the docs ready for Prisma ORM 8 GA:

1. Every command, code sample and printed output in the Prisma ORM 8 docs matches the latest release. The Prisma ORM 6 and 7 copies under `v6/` and `v7/` are not part of this.
2. The docs contain no workarounds for defects in Prisma ORM. We fix the defect in the ORM, and when a release ships the fix, we remove the passage.

Latest releases, both `latest` on npm: ORM `8.0.0-rc.29` (17 December) and `prisma` `8.0.0-rc.45`.

## What is left

| # | Work | Who | State |
| --- | --- | --- | --- |
| 1 | Update the docs for rc.29: `update()` and `delete()` are renamed `updateFirst()` and `deleteFirst()`, schemas need a `capabilities` block, generated files say `unbound`, `--json` output has a new shape, some exports are removed. Remove the passages whose defects rc.29 fixed. | Docs session (scheherazade-93), branch `claude/docs-orm-rc29` | Done: prisma/web#9185 merged 18 December |
| 2 | Merge the SQL client input checks, prisma/orm#31470. | ORM session (aristarchus-45) | Done: merged 18 December as 95ef0dc9a4 |
| 3 | After the release that contains #31470, remove the docs passages it makes unnecessary. | Docs session | Waits for the first ORM release after rc.29 (rc.29 was cut before the fix merged); needs no release of its own |
| 4 | Decide how to fix the ORM defects that need a design decision. Their docs passages stay until then. | Will | The six that must be decided before 8.0 (`conflictOn`, calls that drop collection state, `outerFullJoin` capability, `db.runtime()` and `close()`, `"type": "commonjs"` in `init`, BSON values in `MongoValue`) moved to the Prisma 8 GA planning session (esmeralda-68) on 18 December. The rest do not block GA; see `orm-design-questions.md` |
| 5 | Fix five ORM defects. Code put in an empty migration made with `migration new` never runs, though the CLI's recovery advice tells readers to do that (reproduced on rc.29; the rollback page stops before that step). `contract infer` writes no `capabilities` block, so the next `contract emit` warns `CONTRACT.REQUIRED_CAPABILITIES_NOT_LISTED` (the Drizzle guide shows the contract as `infer` writes it). `fns.add(...)` fails the type check on an `Int` field, though it runs correctly. `MIGRATION.REF_NOT_ADVANCED_IN_CI` has severity `info`, but its text says "Silence this warning". The ORM's error links use `docs.prisma.io/docs/orm/v8/…`, which works only through a redirect. | ORM session (aristarchus-45) | In progress since 18 December |
| 6 | The Supabase page, prisma/web#8131. | Ankur | No change since 26 October |

## The design questions in item 4

Each one is a real gap between the docs and the ORM. Closing it would mean a new feature, a change to a public type, or reversing a recorded decision. Details and options are in `orm-design-questions.md`.

- O17: `contract infer` reads only the `public` schema, and doesn't say so.
- O23, remaining part: `orm init` keeps npm's `"type": "commonjs"`, though Prisma ORM 8 is ESM only.
- O25: `orm init --from-prisma7-schema` refuses schemas that use the `vector`, `postgis` or `citext` extensions.
- O27: the cache middleware registers on MongoDB but caches nothing.
- O28: middleware `params` is typed as optional.
- O29: `db.runtime()` is a promise only on MongoDB, and `runtime.close()` leaves the client looking open.
- O31: `uuid()`, `cuid()` and the other ID generators are refused on a MongoDB `String` field.
- O34: a dot-path `where()` on a MongoDB value object throws.
- O35a and O35e: MongoDB pipeline builder filter values and results are not encoded or decoded for most stages.
- O36a: `upsert()`'s `conflictOn` takes values and then ignores them.
- O36d: `outerFullJoin()` type-checks on MySQL, then throws.
- O38: MySQL `upsert` can update the wrong row when a table has a unique index the contract doesn't list.
- O39: the Supabase extension can't be removed, and its CHECK constraints fit one Supabase version.
- O40a, O40b, O40c: Prisma 6 and 7 schemas that the ORM wrongly refuses or gives wrong advice for.
- O41: the Vite plugin prints an error, then emits anyway.
- O45: a migration error does not name the column.
- Found while fixing these: dropping tables that another table's policy uses; `create()` and others silently dropping a collection's state; `MongoValue` not listing BSON values; the MongoDB content hash throwing on `ObjectId`.

## Not part of this project

- Defects in the `prisma` CLI, Composer, create-prisma, Studio, Compute and Prisma Postgres. They are still listed in `workarounds-inventory.md`.
- Example apps in `prisma/prisma-examples`. The work needs an owner.
- Shelved on 21 November: quickstarts for SQLite and MySQL, a page on moving between release candidates, a `prisma lsp` reference, and a guide to deploying a MongoDB app.

## Done

- September audit against rc.9 and November audit against rc.24: all findings fixed and merged.
- Every workaround on the site listed, 22 November, in `workarounds-inventory.md`. Every entry checked again on 17 December, in `inventory-audit-2026-12-17.md`.
- Docs corrected for rc.28 and the passages for fixes up to rc.28 removed: prisma/web #9122, #9123, #9128, #9139, #9157 to #9162, #9164, #9166, #9167, #9169.
- ORM fixes released in rc.29: row-level security (prisma/orm#31463), the ORM CLI (#31468), MongoDB (#31469).

## Where the detail is

- `orm-design-questions.md`: the design questions in item 4, with options.
- `inventory-audit-2026-12-17.md`: the current state of every workaround entry.
- `workarounds-inventory.md`: every workaround and the history of its fix.
- `changes.md`, `audit/` and `audit-2026-11-20/`: what the two audits found and where each finding was fixed.
