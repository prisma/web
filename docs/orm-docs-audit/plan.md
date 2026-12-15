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
3. Correct the early access page under "Out of date with the calendar". It waits on Will confirming what happened to early access databases on 1 November.

Also open: prisma/web#9040, which makes the full-stack tutorial move the `production` ref on a schema change, as apps from `create-prisma` 0.14.12 need. It was approved on 4 December with every check passing, and has not merged. It needs its owning session, or this project, to merge it.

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

Released in ORM `8.0.0-rc.26` (2 December), passages not yet removed:

- prisma/orm#31284: migration advice tells you to adopt an existing database with `db sign` first. No passage comes out; the generated error reference changes.
- prisma/orm#31288: every command accepts a migration directory path wherever it accepts a migration name, and `migration new --from` takes what `migration plan --from` takes. Two workarounds come out.
- prisma/orm#31291: `db init` and `db update` leave the `db` ref alone in CI. The pages' tables of which command moves the `db` ref change with it.

Waiting for an ORM release:

- prisma/orm#31319 (merged 4 December): the advice printed when a command stops works as written. More of O8 comes out.

### Fix the tool defects behind the remaining workarounds

Counted as entries in `workarounds-inventory.md`; one entry is one defect, which may appear on several pages.

| Tool | Entries | State |
| --- | --- | --- |
| Prisma ORM (prisma/orm) | 46 | 6 fixed and released by `8.0.0-rc.25`, 2 partly; `8.0.0-rc.26` fixed O8 (in part), O12 (the error only), O13 and O15. As of 4 December, the agent session hypnos-20 is fixing the rest, one pull request at a time, and records each in the inventory. New on 2 December: `orm init` writes caret ranges under npm (`^8.0.0-rc.26`), because `formatAddArgs` and `formatAddDevArgs` in `cli/src/commands/init/detect-package-manager.ts` pass no exact-save flag, while the versioning policy lists release candidates exactly; hypnos-20 fixes it for rc.27 |
| The `prisma` command-line tool (prisma/prisma-cli) | 14 | Not started. The largest, the missing `studio` command, shipped in `prisma@8.0.0-rc.42` on 8 December, and no current page still sends readers to the Prisma ORM 7 tool for Studio; recheck the rest against the current release |
| Composer | 12 | Not started. Five are filed as prisma/composer#467 to #471, all still open on 14 December |
| create-prisma | 9 | Not started |
| Studio | 3 | Not started |
| Compute and Prisma Postgres | 10 | Not started |

Only the five Composer entries are filed as issues. The rest are recorded only in the inventory. As of 15 December no session owns the entries outside prisma/orm.

### Out of date with the calendar

- Done: the Accelerate pages now say Accelerate in front of your own database was retired on 1 December. Not yet checked: whether the four Accelerate workarounds (A1 to A4 in the inventory) describe only that retired setup and can come out.
- Still open: `apps/docs/content/docs/postgres/migrate-from-ea-to-ga.mdx`, on moving a Prisma Postgres database from early access to general availability, says early access databases "will be deleted on 1 November 2026". Say what happened instead.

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
