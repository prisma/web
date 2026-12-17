# Prisma ORM 8 docs audit: plan

Updated 2026-12-15. The other files in this folder (`docs/orm-docs-audit/` on the prisma/web branch `docs/orm8-docs-audit-design`) hold the detail and the history.

## What the project is for

1. The Prisma ORM 8 docs are correct: every command, code sample and printed output on the site matches the latest release. This covers the unversioned docs only, not the Prisma ORM 6 and 7 copies under `v6/` and `v7/`.
2. The docs contain no workarounds. A workaround is a passage that tells readers to add a step or avoid something because one of our tools is wrong. We fix the tool, and when a release ships the fix, we remove the passage. This project finds the workarounds, gets their tools fixed, and removes the passages.

## Where it stands

| Work | State |
| --- | --- |
| First audit, September 2026, against `8.0.0-rc.9`: the Prisma ORM entry pages reorganised around the reader's starting point, 35 corrections, 22 new pages | Done |
| Second audit, 20 November 2026, against `8.0.0-rc.24`: 197 findings, fixed in eight pull requests | Done, all merged on 20 November |
| Find every workaround on the site | Done on 22 November: 99 entries, in `workarounds-inventory.md` |
| Remove each workaround whose fix has been released | Up to date with ORM `8.0.0-rc.25`. The fixes released in `8.0.0-rc.26` are not yet removed from the pages; see below |

Current releases on 14 December: ORM `8.0.0-rc.28` (3 December, no ORM release since), `prisma` `8.0.0-rc.43` (11 December), Composer `0.43.0` (11 December), `create-prisma` `0.14.13`.

## What is left

The next actions, none of them blocked:

1. Done: prisma/web#9122, merged 15 December, removed the passages whose fixes shipped in ORM `8.0.0-rc.26` (O13, the O12 error code, and the `CONTRACT.SIGNATURE_MISSING` notice on `migration status`). prisma/web#9028 had already removed most of them. O8 needs prisma/orm#31319, which is not released.
2. Done: prisma/web#9123, merged 15 December, replaced the out-of-date `prisma deploy` output and the other printed output listed below with the current releases' output. The two sections below are kept as the record of what it covered.
3. Done: prisma/web#9128, merged 16 December, deleted the early access migration guide and redirects its address to the Prisma Postgres overview.

Done: prisma/web#9040, which makes the full-stack tutorial move the `production` ref on a schema change, merged on 15 December.

Everything else waits on a release, on a tool fix, or on someone else.

### Done since 2 December

- prisma/web#9122 and prisma/web#9123 merged on 15 December (see the next actions above).

- prisma/web#9009 merged on 3 December: box-drawing characters line up in every code block on four sites, and the migration graph page shows the CLI's colours.
- prisma/web#9038 merged on 4 December: every block of `prisma` CLI output (145 blocks on 50 pages) shows in the CLI's colours, in light and dark mode.
- prisma/web#8961 merged on 3 December, retargeted to ORM `8.0.0-rc.28` and `prisma` `8.0.0-rc.39`: every install step and sample lists the platform packages.

### `prisma deploy` output on 17 pages is out of date

Found on 4 December while colouring CLI output. These pages show `prisma deploy` printing a tree, but every Composer release since at least 0.34.0 prints a summary line and an Address/Deployed table instead (Composer's `deploy.ts`). Each needs the real output of the version the page describes (Composer 0.40.0 for the Compute pages, 0.41.2 for `composer/deploying.mdx`; the current release is 0.43.0), as a `prisma-output` block:

`(index)/full-stack-tutorial.mdx:218`, `(index)/prisma-compute/deploy.mdx:222`, `compute/deploy-on-push.mdx:147`, `composer/deploying.mdx:172`, `guides/authentication/clerk/nextjs.mdx:521`, `guides/compute/astro-marketing-site.mdx:294` and `:330`, and `guides/frameworks/` `astro.mdx:111`, `elysia.mdx:105`, `hono.mdx:135`, `nestjs.mdx:111`, `nextjs.mdx:100`, `nuxt.mdx:122`, `remix.mdx:372`, `sveltekit.mdx:109`, `tanstack-start.mdx:100`, and `guides/runtimes/bun.mdx:168` (paths under `apps/docs/content/docs/`; line numbers checked again on main `0bb392d40`, 14 December; none of these blocks has changed).

Also out of date: the `Deploy failed…` block near `composer/deploying.mdx:124`, which leaves out the `✘ [DEPLOY.PREFLIGHT_FAILED]` line Composer 0.41.2 prints above that message.

### Other printed output that no longer matches the CLI

Found on 4 December while colouring CLI output. Each block needs the real output of the current release:

- `studio/prisma-next.mdx:58` and `composer/service-input.mdx:151`: output from older formats.
- `cli/db-update.mdx:50` and `cli/db-init.mdx:42`: the CI notice is missing its glyph and code.
- `compute/domains.mdx:35` and `:134`: the labels are missing their colons.
- `guides/database/schema-changes.mdx:493`, `guides/database/data-migration.mdx:431` and `orm/migrations/applying-a-migration.mdx:86`: `migration log` output without its `database:` line.
- `guides/integrations/github-actions.mdx:390`: `postgres list` output without its first summary line.
- `guides/frameworks/remix.mdx:415`: another `prisma deploy` tree, as in the section above.

### Defects found in the current output, 15 December

Found while preparing prisma/web#9123. The docs show the output as it is and do not work around any of these; each needs fixing in its tool.

- prisma/orm: `refNotAdvancedInCIDiagnostic` (`MIGRATION.REF_NOT_ADVANCED_IN_CI`) has severity `info` but its summary says "Silence this warning with --no-advance-ref". It also offers only the way to silence it, not `--advance-ref db`.
- Fixed: after `service domain add`, the CLI's first next step said `retry`; it now says `service domain wait` (prisma/prisma-cli#454, merged 15 December, not yet released).
- prisma/pdp-control-plane: the Management API sends a certificate's failure reason only when it starts with `dns:` (`isDnsFailureReason`), so a CAA refusal reaches the CLI as no reason at all, and `show` suggests `retry`, which can't succeed until the CAA record changes. The control plane has to report a CAA refusal before the CLI can name it, and nobody has named the certificate authority a CAA record must allow. The docs example that showed a CAA reason is corrected in prisma/web#9132.
- prisma/orm: the error links in ORM output use `https://docs.prisma.io/docs/orm/v8/reference/error-reference/…`, which works only through a redirect, while Composer's use `https://www.prisma.io/docs/cli/error-reference/…`.

### After each release of any of our tools

Remove the workaround passages whose fixes the release contains. The progress section of `workarounds-inventory.md` lists each fix and the passages it unblocks.

Released in ORM `8.0.0-rc.26` (2 December): checked on 16 December against the code at `v8.0.0-rc.28`, and `main` already matches. prisma/orm#31288 (directory paths, `migration new --from`) had its passages removed by prisma/web#9028 and #9122; the pages on the `db` ref already describe prisma/orm#31291 (`db init` and `db update` leave it alone in CI); prisma/orm#31284 needs only the generated error reference.

Waiting for an ORM release:

- The MongoDB ORM's `update()` is renamed `updateFirst()` on prisma/orm `main` (`packages/2-mongo-family/5-query-builders/orm/src/collection.ts`). Not in `v8.0.0-rc.28`, so the MongoDB examples in `orm/` still use `update()`. At the next ORM release, change them.

- prisma/orm#31319 (merged 4 December): the advice printed when a command stops works as written. More of O8 comes out.

### Fix the tool defects behind the remaining workarounds

Counted as entries in `workarounds-inventory.md`; one entry is one defect, which may appear on several pages.

| Tool | Entries | State |
| --- | --- | --- |
| Prisma ORM (prisma/orm) | 46 | 6 fixed and released by `8.0.0-rc.25`, 2 partly; `8.0.0-rc.26` fixed O8 (in part), O12 (the error only), O13 and O15. As of 4 December, the agent session hypnos-20 is fixing the rest, one pull request at a time, and records each in the inventory. New on 2 December: `orm init` writes caret ranges under npm (`^8.0.0-rc.26`), because `formatAddArgs` and `formatAddDevArgs` in `cli/src/commands/init/detect-package-manager.ts` pass no exact-save flag, while the versioning policy lists release candidates exactly; hypnos-20 fixes it for rc.27 |
| The `prisma` command-line tool (prisma/prisma-cli) | 14 | Rechecked 16 December against rc.43 (session aristarchus-45). C1 already fixed. C3, C4, C9, C11, C12 and the CLI half of C13 fixed in prisma/prisma-cli#459; C8 in prisma/prisma-cli#460; both merged 16 December, not yet released. C3 (npx caching), C5, C7 and C10 were docs errors, corrected in prisma/web#9141. C2 needs a product design, C6 belongs to prisma/orm, C13's engine half is prisma/prisma-cli#339, C14 is prisma/prisma-cli#458; both wait for an engine release |
| Composer | 12 | Rechecked 16 December against 0.44.0 (session laocoon-26). M2, M5 and M8 already fixed. M10 fixed in prisma/composer#521, merged 16 December, not yet released. M3, M6 and M7 work as designed. M9 belongs to prisma/orm, M11 to `@prisma/dev`. M1, M4 and M12 need design changes, waiting for Will. prisma/composer#467 to #471 are separate defects from `composer-defects.md`, not M1 to M12 |
| create-prisma | 9 | Rechecked 16 December against 0.14.14 (session herschel-23). P7 and P8 fixed in prisma/create-prisma#159, merged. P1 and P6 in prisma/create-prisma#160, waiting for review. P3 was a docs error, corrected in prisma/web#9147. P2's docs sentence is already accurate. P4 is not a create-prisma defect, P9 belongs to prisma/orm. P5 would need a new feature (a shared `clientOptions` in `db.ts`); not built, a question for Will |
| Studio | 3 | Not started: the session needs Will to trust the `studio` folder in Claude Desktop |
| Compute and Prisma Postgres | 10 | Rechecked 16 December (session melies-92). X1 and X3 already fixed. X4's message fixed in prisma/pdp-control-plane#6577, X5 in #6571, G2 in prisma/create-db#120, all merged (G2 not yet released). X2 needs a real deploy to check. G1, G3, G4, G5 and X4's GitHub App blocker would need new features or production changes; not built, questions for Will in the session's note |

Only the five Composer entries are filed as issues. The rest are recorded only in the inventory. As of 15 December no session owns the entries outside prisma/orm.

### Out of date with the calendar

- Done: the Accelerate pages now say Accelerate in front of your own database was retired on 1 December. prisma/web#9139 removes what described only that setup: A1 (MongoDB IPv4), A2 (MySQL `ssl-mode`), A3 (the whole Static IP page, redirected to `/accelerate`), the Prisma ORM 7 Neon and Supabase Accelerate guides (also redirected to `/accelerate`), the own-database steps of Accelerate Getting started and the own-database `P6008` and `P6004` causes. A4 (`P6000`, fetch fewer rows) and the Accelerate items in sections 2 and 4 stay, because they apply to hosted Accelerate on Prisma Postgres.
- Done: the early access migration guide, which said early access databases "will be deleted on 1 November 2026", was deleted in prisma/web#9128.

### Waiting on other people

- The Supabase page: Ankur's draft prisma/web#8131, still open and not updated since 26 October. Next step: ask Ankur whether he will finish it.
- Example apps in `prisma/prisma-examples`, one folder per starting point, with versions bumped at each release. The shape is recorded in `changes.md` under "Decisions needed". The work needs an owner.

## Shelved

Five pages the second audit found missing, shelved on 21 November:

- Quickstarts for SQLite and MySQL: both databases are proofs of concept, so the docs do not present them as something to build on.
- A page on moving between release candidates: no longer needed once 8.0.1 is out.
- A reference for `prisma lsp`, and a guide to deploying a MongoDB app: not wanted now.

## Where the detail is

- `workarounds-inventory.md`: every workaround, by the repository that owns the fix, and the progress of each fix.
- `release-day-platform-packages.md`: the checks run before merging prisma/web#8961 (merged 3 December).
- `changes.md`: item by item, what the two audits found and which pull request fixed each finding.
- `release-check-2026-11-26/` and `release-check-2026-11-28/`: the evidence for which workarounds each release fixed.
- `audit/` (September audit) and `audit-2026-11-20/` (November audit): the findings page by page, with sources.
