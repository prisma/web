# Inventory audit, 2026-12-17

Section 1 entries of `workarounds-inventory.md`, checked against prisma/web `origin/main`, the side-session notes, merged pull requests and npm releases. Paths are under `apps/docs/content/docs/`.

| ID | Class | Evidence |
| --- | --- | --- |
| O1 | GONE | Every "pass `--advance-ref db` on every apply" passage is gone; the flag remains only where `--db` or CI needs it (`cli/index.mdx:109`, `orm/core-concepts.mdx:173`). Fix prisma/orm#31169 in ORM rc.25. |
| O2 | NOT-A-DEFECT | Studio warning gone (prisma/web#8946). `(index)/prisma-orm/add-to-existing-project/mongodb.mdx:241` keeps the recovery: with no migrations and no ref, planning from empty is the first-migration baseline that ADR 218 keeps (inv.md lines 17, 75). |
| O3 | GONE | "Do not run the commands as the error prints them" not on main; prisma/orm#31174 in rc.25. |
| O4 | GONE | "Do not follow that hint" not on main; prisma/orm#31174 in rc.25. |
| O5 | IN-FLIGHT | Still at `guides/database/data-migration.mdx:224` and `orm/migrations/editing-a-migration.mdx`; contributor PR prisma/orm#31271 (open) renders `this.endContract`. |
| O6 | NEEDS-DECISION | Still at `orm/migrations/editing-a-migration.mdx:167`. Fix needs a new "database current time" backfill value; in the Prisma 8 GA plan, not decided (inv.md line 28). |
| O7 | GONE | Section deleted by prisma/web#9126; the warning is accurate. |
| O8 | WAIT-RELEASE | Still at `guides/switch-to-prisma-orm/from-mongoose.mdx:551` and `orm/migrations/rollbacks-and-recovery.mdx`. prisma/orm#31319 merged 4 Dec; latest ORM is rc.28 (3 Dec), and `prisma` rc.43 bundles rc.28. |
| O9 | WAIT-RELEASE | Still at `cli/migration-plan.mdx:152`. prisma/orm#31438 merged 15 Dec, not in ORM rc.28. |
| O10 | NEEDS-DECISION | Still at `cli/db-update.mdx:112` and `orm/reference/error-reference.mdx:2222`. Decision written up as TML-4022 (when `db update` stores a contract snapshot). |
| O11 | GONE | Guide paragraphs deleted by prisma/web#9138; prisma/orm#31438 (unreleased) gives the exact next steps. |
| O12 | NEEDS-DECISION | Still at `cli/migration-new.mdx:36`. Misleading error fixed (prisma/orm#31288, rc.26); reading the database in `migration ref set db @db` contradicts the design doc's reserved-references table (inv.md line 77). |
| O13 | GONE | "A path such as ... fails with `MIGRATION.REF_NOT_FOUND`" not on main; prisma/orm#31288 in rc.26. |
| O14 | OPEN-DEFECT | Still at `orm/migrations/applying-a-migration.mdx:170, 174` (two codes for one edited migration or snapshot). No fix or owner recorded. |
| O15 | GONE | "Unlike `migration plan --from`" not on main; prisma/orm#31288 in rc.26. |
| O16 | OPEN-DEFECT | Still at `(index)/prisma-orm/add-to-existing-project/postgresql.mdx` ("row-level security policies, though"). No fix recorded. |
| O17 | OPEN-DEFECT | Still at `(index)/prisma-orm/add-to-existing-project/postgresql.mdx` ("It skips tables in any other schema"); prisma/orm#30573. No fix recorded. |
| O18 | OPEN-DEFECT | Still at `(index)/prisma-orm/add-to-existing-project/postgresql.mdx` ("You can ignore these warnings") and `orm/contract-authoring/advanced-postgresql.mdx` ("warnings are expected"). No fix recorded. |
| O19 | NEEDS-DECISION | Still at `orm/contract-authoring/advanced-postgresql.mdx` ("Expected a field name"). Index sort order needs a contract change; in the Prisma 8 GA plan, owner Serhii, options (a)/(b) unanswered (inv.md line 29, hypnos-20 handover). |
| O20 | GONE | prisma/orm#31040 in rc.25; the bullet now describes the refusal, not a workaround (inv.md line 18). |
| O21 | OPEN-DEFECT | Still at `orm/contract-authoring/advanced-postgresql.mdx` ("Use `name:` for anything you add"); prisma/orm#30294. No fix recorded. |
| O22 | OPEN-DEFECT | Still at `cli/contract-infer.mdx` ("write to another file and compare") and `cli/index.mdx` ("commit or copy any changes"). No fix recorded. |
| O23 | OPEN-DEFECT | tsconfig sentence fixed (prisma/orm#30360) and removed. CommonJS repair steps still at `orm/contract-authoring/typescript-schema-builder.mdx:49`, `guides/deployment/docker.mdx` ("switch the module type") and others listing `"type": "commonjs"`. No fix recorded. |
| O24 | GONE | "keep the import your project already has" not on main. |
| O25 | OPEN-DEFECT | Still at `guides/upgrade-prisma-orm/postgresql-incremental.mdx:62` ("does not work yet ... `CLI.INIT_PRISMA7_SCHEMA_REFUSED` ... do phase 1 and steps"). No fix recorded. |
| O26 | NOT-A-DEFECT | `temporal-polyfill` install steps still on ~35 pages. `orm init` not installing it follows the recorded decision prisma/orm#31077 ("Prisma 8 is not a package manager"; inv.md line 40); the runtime's global `Temporal` is deliberate (prisma/orm#30520). |
| O27 | OPEN-DEFECT | Still at `orm/middleware/built-in-cache.mdx` ("does not work on MongoDB yet") and `orm/middleware/how-middleware-works.mdx` ("stores and serves nothing"). Fix (refuse on MongoDB) is small; no owner recorded. |
| O28 | OPEN-DEFECT | Still at `orm/middleware/how-middleware-works.mdx` and `orm/middleware/authoring-custom-middleware.mdx` ("typed as optional", `if (!params) return`). |
| O29 | OPEN-DEFECT | Still at `orm/reference/transactions-and-runtime.mdx` ("leaves the client looking open"). |
| O30 | GONE | `orm/fundamentals/types.mdx:133` now names `MutationUpdateInput`; prisma/orm#30611 in rc.25, docs by prisma/web#8946. |
| O31 | OPEN-DEFECT | Still at `orm/fundamentals/writing-data.mdx:144` (`nanoid()`/`uuid()` fail with `PSL_UNKNOWN_GENERATOR_FUNCTION` on a MongoDB `String`). |
| O32 | OPEN-DEFECT | Still at `orm/reference/orm-client.mdx` ("you get `undefined`"). |
| O33 | OPEN-DEFECT | Still at `orm/reference/orm-client.mdx` (six `@ts-expect-error`). |
| O34 | OPEN-DEFECT | Still at `orm/reference/orm-client.mdx` ("you must cast"). |
| O35 | OPEN-DEFECT | Still at `orm/reference/pipeline-builder.mdx` ("matches no document", `toObjectId`, `String(result._id)`, "it means the collection name"), and `MongoParamRef` in `guides/upgrade-prisma-orm/mongodb.mdx`. |
| O36 | OPEN-DEFECT | Partly gone (the `update()` "writes nothing" item was false and corrected; `upsert()` `where()` and `cursor()` items gone). Still present: `orm/reference/orm-client.mdx:1660` (`conflictOn` value "required by the type and is then ignored"), `:2229` (`ORM.FILTER_UNSUPPORTED`), `orm/reference/raw-queries.mdx:22` (misspelt id), `orm/reference/sql-query-builder.mdx:315` (`outerFullJoin()` on MySQL). |
| O37 | NOT-A-DEFECT | Manual check still at `orm/supported-databases.mdx:122` and `orm/reference/error-reference.mdx:1570`. Detection was removed on purpose after rc.22; a fix would be a new warning (inv.md line 40). |
| O38 | OPEN-DEFECT | Still at `orm/supported-databases.mdx:165-172` (MySQL `upsert` may update a different row on an undeclared unique index, no error). |
| O39 | OPEN-DEFECT | Still at `orm/extensions/using-extensions.mdx` ("different set of check constraints") and `guides/switch-to-prisma-postgres/from-supabase.mdx` ("Keep such a project on Supabase"). |
| O40 | OPEN-DEFECT | Still at `guides/upgrade-prisma-orm/postgresql.mdx` and `mongodb.mdx` (`.where({ ... }).first()`, "not with the `prisma db update` the message suggests"). |
| O41 | OPEN-DEFECT | Still at `guides/frameworks/tanstack-start.mdx` ("Failed to load config module graph root"). |
| O42 | NOT-A-DEFECT | Still at `guides/deployment/turborepo.mdx:395`; the tab-separated line is intended machine-readable output without a terminal (inv.md line 40). |
| O43 | GONE | Pinned `pg` versions gone; prisma/orm#31060 made them peer dependencies (rc.25). |
| O44 | OPEN-DEFECT | Still at `cli/configuration.mdx` and `orm/contract-authoring/editor-support.mdx` ("writes `CRLF`"). Shared with the editor extension. |
| O45 | OPEN-DEFECT | Still at `orm/migrations/editing-a-migration.mdx` ("does not name the column"). |
| C1 | REMOVE-NOW | `studio/getting-started.mdx:11` and `studio/index.mdx` still say "The Prisma ORM 8 CLI has no `studio` command", with `npx prisma@prev` / `cd ..` steps in `studio/prisma-next.mdx`, `guides/postgres/viewing-data.mdx`, `guides/deployment/docker.mdx` and others. prisma/prisma-cli#441 (merged 8 Dec) is in `prisma` v8.0.0-rc.42 and rc.43 (aristarchus-45 note). |
| C2 | NEEDS-DECISION | `local-development/postgres.mdx` still uses `npx prisma@7` (23 places). A standalone local Prisma Postgres command in the Prisma 8 CLI is a new feature nobody has designed (aristarchus-45 note). |
| C3 | NOT-A-DEFECT | `postgres/troubleshooting.mdx:11-21` now explains `CLI.V7_FLAG`; `init --db` redirecting is intended (inv.md line 30). `ai/index.mdx:16` uses `npx prisma@prev init --prompt`, which is the Prisma 7 CLI and works. prisma/prisma-cli#459 (unreleased) only changes the error for `--prompt` on the Prisma 8 CLI. |
| C4 | WAIT-RELEASE | "You can ignore the warning" (`INIT.CONFIG_KEPT`) still in `guides/deployment/docker.mdx:588`, `bun-workspaces`, `cloudflare-workers`, `pnpm-workspaces`, `turborepo`, `guides/integrations/github-actions.mdx`. prisma/prisma-cli#459 merged 16 Dec, after `prisma` rc.43 (11 Dec). |
| C5 | NOT-A-DEFECT | By design (`synced none`). prisma/web#9141 replaced "ignore it" with "run `npx prisma@latest init`" (`(index)/prisma-orm/add-to-existing-project/postgresql.mdx:54`). |
| C6 | UNKNOWN | Still at `guides/integrations/github-actions.mdx:42`. Owned by prisma/orm (`orm init`'s `detect-package-manager.ts`); no session checked whether walking up for a lockfile is intended (monorepos) or a defect. |
| C7 | NOT-A-DEFECT | The CLI never read `PRISMA_PROJECT_ID`; passing `--project` in CI is designed use. prisma/web#9141 corrected the wording (inv.md line 30). |
| C8 | WAIT-RELEASE | Still at `postgres/import-from-existing-database.mdx` ("swap the host") and `postgres/database/connecting-to-your-database.mdx` ("if you have one you can write the other"). prisma/prisma-cli#460 merged 16 Dec, after `prisma` rc.43. |
| C9 | WAIT-RELEASE | Still at `compute/deploy-on-push.mdx` ("re-run `project link`"). prisma/prisma-cli#459, unreleased. |
| C10 | GONE | "read the status event" not on main; prisma/web#9141 uses `service domain show`. `wait` failing is by design. |
| C11 | WAIT-RELEASE | Still at `cli/environment-variables.mdx` ("`false` included"). prisma/prisma-cli#459, unreleased. |
| C12 | WAIT-RELEASE | Still at `cli/init.mdx` ("add that yourself"). prisma/prisma-cli#459, unreleased. |
| C13 | OPEN-DEFECT | Clause still at `cli/error-reference.mdx:220` ("still ignored until prisma/prisma-cli#339 lands"). CLI half in #459 (unreleased); engine half is issue prisma/prisma-cli#339, open and unassigned. Engine 0.12.x has since published, so the release-order reason for waiting may be gone. |
| C14 | OPEN-DEFECT | CLI page sentence gone; `orm/reference/error-reference.mdx:16` still says the `docsUrl` points to the wrong page. Engine change in issue prisma/prisma-cli#458, open and unassigned. |
| P1 | WAIT-RELEASE | Export steps still at `(index)/prisma-orm/create-prisma.mdx` ("loads no dotenv file"), `(index)/prisma-orm/quickstart/mongodb.mdx`, the framework guides and others. prisma/create-prisma#160 merged 16 Dec 17:29Z, after v0.15.0 (15:52Z); compare shows it is not in 0.15.0. |
| P2 | NOT-A-DEFECT | Composer reads `MONGODB_URL`; the docs sentence is right (inv.md line 39, herschel-23 note). |
| P3 | GONE | The `db` ref paragraphs were rewritten to the scaffold's `--from production` flow by prisma/web#9147. Not a create-prisma defect (herschel-23 note). |
| P4 | NEEDS-DECISION | Still at `orm/extensions/arktype-json.mdx:27` and `orm/extensions/postgis.mdx:23`. Cause is the exact peer pins in `@prisma/composer-prisma-cloud` and the extension packs; a fix changes that pinning policy (herschel-23 note). |
| P5 | NEEDS-DECISION | `.client` to `.clientWith({ extensions })` edit still at `orm/extensions/arktype-json.mdx:33` and middleware pages. The fix is a new scaffold extension point (herschel-23 note). |
| P6 | WAIT-RELEASE | "Postgres driver not connected" still at `(index)/prisma-orm/quickstart/postgresql.mdx`, `guides/deployment/bun-workspaces.mdx` and others. prisma/create-prisma#160, not in 0.15.0. |
| P7 | IN-FLIGHT | `(index)/getting-started.mdx` and `(index)/prisma-orm/index.mdx` still have the `@Inject()` advice. Fix prisma/create-prisma#159 is in 0.15.0; prisma/web#9153 (approved, open) removes it. |
| P8 | IN-FLIGHT | `guides/authentication/clerk/nextjs.mdx:184` ("The template's `.gitignore` lists only `.env`"). Fix prisma/create-prisma#159 is in 0.15.0; prisma/web#9153 removes it. |
| P9 | NEEDS-DECISION | Still at `guides/deployment/vercel.mdx:25`. Which contract output location is the default is prisma/orm's call; create-prisma then follows (herschel-23 note). |
| M1 | NEEDS-DECISION | Section still at `composer/deploying.mdx:271-318` and `composer/limitations.mdx:20`. The real fix makes all public Composer packages share one alchemy and `effect`: a packaging design change (laocoon-26 note). |
| M2 | GONE | Removed by prisma/web#8958; fixed in Composer 0.40.0. |
| M3 | NOT-A-DEFECT | `composer/local-development.mdx:136`. ADR-0052 amendment migrates local state; only state with long-retired resource types needs `--fresh` (laocoon-26 note). |
| M4 | NOT-A-DEFECT | Retry adoption shipped; `composer/core-concepts.mdx:101` keeps the production-destroy caveat, which is ADR-0051's "Destroy does not use rows it has no record of" (laocoon-26 note). |
| M5 | GONE | "works only in production" not on main; named hostnames attach to any branch. |
| M6 | NOT-A-DEFECT | `cli/deploy.mdx:159`, `composer/limitations.mdx:18`. Recorded design ADR-0050; the missing `destroy` command is a section 2 gap (laocoon-26 note). |
| M7 | NOT-A-DEFECT | `HostedStateBootstrapError` paragraphs on the framework guides, `(index)/full-stack-tutorial.mdx:237`, `cli/deploy.mdx`. Recorded design ADR-0045 and ADR-0051: state cannot be rebuilt from rows (laocoon-26 note). |
| M8 | GONE | Removed by prisma/web#8958; Composer uses `^2.2.3`. |
| M9 | NOT-A-DEFECT | `composer/service-input.mdx:257` now says to remove `import 'dotenv/config'` only when `dotenv()` is listed and nothing else needs it. `orm init` writes the import on purpose (ADR 325 in prisma/orm); the docs explain an interaction, not a defect. |
| M10 | WAIT-RELEASE | Still at `storage/behavior.mdx` ("conditional headers"). prisma/composer#521 merged 16 Dec; not in v0.44.0 (15 Dec, `next`) nor 0.43.0 (`latest`). |
| M11 | NEEDS-DECISION | Still at `orm/extensions/postgis.mdx:29`. PGlite in `@prisma/dev` has no PostGIS; adding it is a new `@prisma/dev` feature, not a Composer fix (laocoon-26 note). |
| M12 | NEEDS-DECISION | Still at `composer/testing.mdx:68`; its claim that `bun test` isolates files is false on Bun 1.3.13. Needs a design choice for `close()` and port 0 (laocoon-26 note). |
| X1 | GONE | "do not yet deploy" and the Composer 0.34.0 / rc.20 pins are gone; `guides/upgrade-prisma-orm/postgresql.mdx:62-63` installs rc.43 / rc.28. The Console setup accepts current releases (melies-92 note). Stale but not a workaround: `guides/compute/deploy-existing-app.mdx:38` still names the tested Composer 0.40.0 path. |
| X2 | UNKNOWN | Still at `guides/frameworks/sveltekit.mdx` (two places). Needs a real deploy to reproduce; likely an edge location seeing the service late (melies-92 note). |
| X3 | GONE | Move-and-guess steps gone; fixed in the Console setup, prisma/pdp-control-plane#6015 (melies-92 note). |
| X4a (Compute blocker) | REMOVE-NOW | `console/more/support.mdx:61, 72` still explain "compute instances" and stopped deployments. prisma/pdp-control-plane#6577 (merged 16 Dec) is in the production deploy of 16 Dec 18:22Z (`a7bce90e`). |
| X4b (GitHub blocker) | NEEDS-DECISION | `console/more/support.mdx:62, 74`. Fix makes `ScmInstallation.installedByUserId` nullable (a migration) and decides who may revive an orphaned installation; reverses #4729 (melies-92 note). |
| X5 | REMOVE-NOW | Still at `postgres/database/backups.mdx:44-57` and `postgres/faq.mdx:292`. prisma/pdp-control-plane#6571 (merged 16 Dec) is in the production deploy of 16 Dec 18:22Z. |
| G1 | OPEN-DEFECT | "Connection terminated unexpectedly" retry advice still on 13 guides. `create-db` ignores the `database.status` that `POST /v1/projects` returns; small fix is to wait for `ready`. Unassigned; not reproduced (melies-92 note). |
| G2 | IN-FLIGHT | Still at `postgres/npx-create-db.mdx` ("two `DATABASE_URL` lines") and `postgres/index.mdx` ("delete the older one"). prisma/create-db#120 is in create-db 1.5.3; prisma/web#9153 removes the passages. |
| G3 | NEEDS-DECISION | Still at `postgres/database/connecting-to-your-database.mdx` ("you aren't told"). Fix needs a schema change and a new public API field (melies-92 note). |
| G4 | NEEDS-DECISION | Still at `guides/postgres/vercel.mdx` ("October 29", "Add it yourself"). A backfill is a production write to customers' Vercel projects and reverses #5814 (melies-92 note). |
| G5 | OPEN-DEFECT | `local-development/postgres.mdx:115` (P1017, prisma/orm#29366 open, fix in `@prisma/dev`) and `:345-347` (stale lock: fixed in `@prisma/dev` 0.25.2, but `prisma@7.10.1` still ships 0.24.17; needs a Prisma 7 patch release). The shadow URL and `prepare: false` (`composer/databases.mdx:40`) are PGlite limits and stay. |
| S1 | GONE | Removed by prisma/web#8958; `@prisma/studio-core` installs without `--force`. |
| S2 | UNKNOWN | Still at `postgres/database/postgres-extensions.mdx` ("deserialization error"). Not reproducible through `prisma studio` on studio-core 0.39.0; Studio inside the Console was not checked, and the coordinator kept the bullet until it is (studio-defects note). |
| S3 | NOT-A-DEFECT | `guides/deployment/docker.mdx` ("published port never reaches it"). Binding to 127.0.0.1 with Host-header checks is deliberate DNS-rebinding protection from prisma/prisma-cli#441; the sentence is kept as an explanation (studio-defects note). |
| A1 | GONE | Removed by prisma/web#9139; Accelerate on your own database retired 1 December 2026. |
| A2 | GONE | Removed by prisma/web#9139. |
| A3 | GONE | Static IP page removed by prisma/web#9139. |
| A4 | NOT-A-DEFECT | `postgres/database/switch-from-accelerate.mdx` ("lower `take`"). A Cloudflare Worker limit on hosted Accelerate; kept on purpose (inv.md line 32). |
| R1 | GONE | Removed by prisma/web#8958; `cloud-deploy-action@v1` is past the release that called removed commands. |
| R2 | NEEDS-DECISION | `orm/extensions/paradedb.mdx.hidden` and `postgres/database/paradedb.mdx.hidden` still unpublished, with hidden comments on 7 pages. D35: PSL cannot declare a `bm25` index, which is new PSL syntax in prisma/orm, plus a decision to restore the pages. |

X4 is split in two (X4a, X4b) because its two halves have different states, so there are 100 rows for 99 entries.

## Counts

| Class | Rows |
| --- | --- |
| GONE | 23 |
| OPEN-DEFECT | 27 |
| NOT-A-DEFECT | 15 |
| NEEDS-DECISION | 15 |
| WAIT-RELEASE | 10 |
| IN-FLIGHT | 4 |
| REMOVE-NOW | 3 |
| UNKNOWN | 3 |

Release facts used: ORM `latest` is 8.0.0-rc.28 (3 December), and `prisma` 8.0.0-rc.43 (11 December) bundles it, so ORM fixes merged after 3 December are unreleased. prisma/prisma-cli#459 and #460 are after the v8.0.0-rc.43 tag. create-prisma v0.15.0 has #159 but not #160. Composer v0.44.0 does not contain prisma/composer#521. create-db 1.5.3 contains prisma/create-db#120. pdp-control-plane's production deploy of 16 December 18:22Z contains #6571 and #6577.
