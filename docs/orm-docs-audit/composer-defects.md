# Composer defects found while writing the Composer database docs

Both were reproduced on 2026-11-30 on macOS (darwin), Node.js 24.13.0, Bun 1.3.13, in the scratch app at `wip/composer-gaps/scratch/` in this worktree. The scratch folder has its own `git init`, so `prisma.config.ts` lookup stops there.

Versions installed (`package.json`):

```json
{
  "type": "module",
  "dependencies": {
    "@prisma/composer": "0.40.0",
    "@prisma/composer-prisma-cloud": "0.40.0",
    "@prisma/orm-postgres": "8.0.0-rc.25",
    "arktype": "^2.2.9",
    "pg": "8.22.0",
    "prisma": "8.0.0-rc.36"
  },
  "devDependencies": {
    "@types/pg": "8.20.0",
    "@types/bun": "1.3.13",
    "typescript": "6.0.3"
  }
}
```

## The app

`contract.prisma`:

```prisma
// use prisma-8

model Quote {
  id   Int    @id @default(autoincrement())
  text String
}
```

`prisma.config.ts`:

```ts
import { defineConfig as composer } from '@prisma/composer/config';
import { nodeBuild } from '@prisma/composer/node/control';
import { prismaCloud, prismaState } from '@prisma/composer-prisma-cloud/control';
import { defineConfig as orm } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  composer: composer({
    entry: './module.ts',
    extensions: [prismaCloud(), nodeBuild()],
    state: prismaState(),
  }),
  orm: orm({
    contract: './contract.prisma',
  }),
});
```

`src/data.ts`:

```ts
import { dataContract } from '@prisma/composer-prisma-cloud/orm';
import type { Contract } from '../contract.d.ts';
import contractJson from '../contract.json' with { type: 'json' };

export const quotesData = dataContract<Contract>(contractJson);
```

`src/service.ts`:

```ts
import { rawHttpContract } from '@prisma/composer/http';
import node from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { postgres } from '@prisma/composer-prisma-cloud/orm';
import { quotesData } from './data.ts';

export default compute({
  name: 'quotes',
  deps: { db: postgres(quotesData) },
  build: node({ module: import.meta.url, entry: '../dist/server.mjs' }),
  expose: { http: rawHttpContract },
});
```

`module.ts`:

```ts
import { appRoot } from '@prisma/composer';
import { publicUrl } from '@prisma/composer-prisma-cloud';
import { postgres } from '@prisma/composer-prisma-cloud/orm';
import { quotesData } from './src/data.ts';
import quotesService from './src/service.ts';

export default appRoot('quotes-app', ({ provision }) => {
  const db = provision(
    postgres({ name: 'database', contract: quotesData, config: './prisma.config.ts' }),
  );
  const quotes = provision(quotesService, { deps: { db } });
  provision(publicUrl({ id: 'site', url: publicUrl.prismaBuild(), target: quotes.http }));
});
```

`src/server.ts` is a `Bun.serve` fetch handler that reads and writes `db.client.orm.public.Quote` (the file is in the scratch folder; any server that listens on `service.port()` reproduces both defects). It is built with `bun build src/server.ts --target=bun --outfile dist/server.mjs`.

The first repro ran with an earlier `module.ts` without the `publicUrl()` line and a `service.ts` without `expose`; the defects do not depend on either.

## Defect 1: `prisma dev` applies migrations but never sets the `db` ref, so the second `migration plan` fails

Filed 2026-11-30 as prisma/composer#467.

Composer's guide (`docs/guides/building-an-app.md` at `v0.40.0`, the `postgres()` workflow steps 1 to 4) and the skill describe each schema change as `prisma contract emit` then `prisma migration plan --name <slug>`. The ORM's `db` ref records which contract the development database is at and moves when the development database is migrated. `prisma dev` migrates the development database but does not move the ref, so the loop works for the first migration only.

Steps:

```sh
npx prisma contract emit
npx prisma migration plan --name init
bun build src/server.ts --target=bun --outfile dist/server.mjs
npx prisma dev --detach
```

Output of `migration plan --name init` (succeeds):

```text
app space:  migrations/app/20261130T0434_init

ℹ DDL preview

CREATE SCHEMA IF NOT EXISTS "public";
CREATE TABLE "public"."Quote" (
  "id" SERIAL NOT NULL,
  "text" text NOT NULL,
  PRIMARY KEY ("id")
);

→ Review migrations/app/20261130T0434_init
→ Apply the migration: prisma db migrate
```

`prisma dev --detach` succeeds, applying the migration (`✔ created quotes-app.database.migration`, then `dev: ready`). `migrations/app/refs/db.json` does not exist afterwards.

Then change the schema: add `author String?` to `Quote` in `contract.prisma`, and run:

```sh
npx prisma contract emit
npx prisma migration plan --name add-author
```

Output of the second `migration plan` (fails):

```text
✘ [MIGRATION.PLAN_ORIGIN_UNKNOWN] Cannot determine the plan origin: migrations exist but no origin is named
  why: Migrations exist on disk, but there is no `db` ref and no --from was given, so the plan origin would silently fall back to an empty database and the resulting migration would recreate everything the existing migrations already create.
→ Point the db ref at the contract your database is at with `prisma migration ref set db <contract>`, replacing <contract> with one of `6cffa1794b3ecbb1e2f75485fc7326de48d6f0555308d18046ba1c495f529a6a`
→ Plan from an explicit origin with `prisma migration plan --from 6cffa1794b3ecbb1e2f75485fc7326de48d6f0555308d18046ba1c495f529a6a`. No `db` ref and no --from say where the plan starts.
→ Plan from an empty database deliberately: prisma migration plan --from @empty
  docs: https://docs.prisma.io/docs/orm/v8/reference/error-reference/MIGRATION.PLAN_ORIGIN_UNKNOWN
```

Expected: the plan starts from the contract the `prisma dev` database is at (`6cffa179…`), as it does after `prisma db migrate` in an ORM-only app.

For the record, `npx prisma migration plan --name add-author --from 20261130T0434_init` succeeds (`ALTER TABLE "public"."Quote" ADD COLUMN "author" text;`), and the next `prisma dev --detach` applies it (`✔ updated quotes-app.database.migration`, `dev: ready`), keeping the existing rows. The docs do not mention this route.

## Defect 2: under `prisma dev`, `MIGRATION_PATH_NOT_FOUND` advises `prisma db update`, but the failed `dev` has already stopped the database

Filed 2026-11-30 as prisma/composer#468.

Steps, starting from the app after the first `prisma dev --detach` above (one migration applied, app running):

1. Add `author String?` to `Quote` in `contract.prisma`.
2. Run:

```sh
npx prisma contract emit
npx prisma dev --detach
```

`prisma contract emit` prints `storageHash:  68a11edd3f76d3812ccb19d59671c91e9c24b2b1dbc178f287c01668a95d1047`. `prisma dev --detach` fails (the same message is printed for `quotes-app.quotes.deployment`, `quotes-app.quotes.env.COMPOSER_QUOTES_APP_QUOTES_DB_URL` and `quotes-app.database.migration`; the final lines are):

```text
✘ converge
✘ [DEV.CONVERGE_FAILED] The app could not be converged.
OrmMigrationError: Prisma ORM migrate (MIGRATION_PATH_NOT_FOUND): The committed migrations/ directory has no authored path from the database's current schema (6cffa1794b3ecbb1e2f75485fc7326de48d6f0555308d18046ba1c495f529a6a) to the target — the deploy pipeline only replays authored migrations, it never creates schema itself. Iterating locally? Bring the database along with `prisma db update`. Shipping? Author the migration path — `prisma contract emit && prisma migration plan --name <slug>` (baseline first if the migration graph is empty) — and commit migrations/. (Current contract has no planned migration path)
  docs: https://www.prisma.io/docs/cli/error-reference/DEV.CONVERGE_FAILED
```

3. Follow the advice: get the local database's connection string to pass to `prisma db update --db`:

```sh
npx prisma dev url quotes-app.database
```

It exits with code 2 and prints:

```text
✘ [DEV.NOT_RUNNING] The database "quotes-app.database" is stopped.
  why: `prisma dev stop` and `prisma dev` ending both stop an app's services and database servers, and a stopped node has no URL that answers.
→ Run `prisma dev` in this directory.
  docs: https://www.prisma.io/docs/cli/error-reference/DEV.NOT_RUNNING
```

`npx prisma emulator list` shows the instance as `stopped`. I also ran `prisma dev` in the foreground in the same state. It exited, and `dev url quotes-app.database` afterwards gave the same `DEV.NOT_RUNNING` (I did not capture that run's own output). Running `prisma dev` again, as `DEV.NOT_RUNNING` suggests, meets the same unplanned contract, so a user who follows "Iterating locally? Bring the database along with `prisma db update`" has no database to update.

Expected: either the advice that `prisma dev` prints is something it allows (for example, the database stays up after a migration refusal, or `dev` offers a way to start only the databases), or the message under `prisma dev` does not suggest `prisma db update`.

The source of the message is `noPathRefusal()` in `packages/1-prisma-cloud/1-extensions/target/src/orm-migrate.ts` at `v0.40.0`, which serves deploy and `dev` with the same text.

## Defect 3: `postgres({ config })` is resolved from the working directory, but the guide says relative to the module file

Filed 2026-11-30 as prisma/composer#469.

Inferred from source at `v0.40.0`; not reproduced.

- The guide promises module-relative resolution: `docs/guides/building-an-app.md` lines 240-243, "naming the `prisma.config.ts` path (relative to the module file) so the deploy can reload the emitted `contract.json` and find `migrations/`". ADR-0004 ("paths resolve relative to the authoring file") states the same rule for authoring paths in general.
- The code does not: `PostgresResourceNode` keeps `config` as given (`packages/1-prisma-cloud/1-extensions/target/src/orm-postgres.ts`). The lowering passes it unchanged, `resolveOrmConfig(node.config)` (`packages/1-prisma-cloud/1-extensions/target/src/descriptors/orm-postgres.ts` line 43), which calls `loadConfig(configPath)` with no `cwd` (`packages/1-prisma-cloud/1-extensions/target/src/orm-config.ts` line 51). The ORM resolves a relative path against `process.cwd()`: `const cwd = options?.cwd ?? process.cwd(); const resolvedConfigPath = configPath ? resolve(cwd, configPath) : undefined;` (prisma/orm `v8.0.0-rc.25`, `packages/1-framework/3-tooling/config-loader/src/load.ts` lines 276-277). `prisma dev` and `prisma deploy` converge with the working directory set to where the command ran (`packages/0-framework/3-tooling/cli/src/operations/execute-dev.ts` line 305, the `DEV.WORKER_THREAD` explanation; `packages/0-framework/3-tooling/cli/src/converge-process.ts`).
- Composer's own nested example steps around it: `examples/store/modules/catalog/src/module.ts` line 20 builds an absolute path, `const config = fileURLToPath(new URL('../prisma.config.ts', import.meta.url));`.
- Effect: a module in a subdirectory that passes `config: './prisma.config.ts'`, meaning the file beside the module as the guide says, gets the `prisma.config.ts` in the directory the command runs from instead. A root `module.ts` beside `prisma.config.ts`, run from that directory, works under both readings.
- Expected: `config` resolves relative to the file that calls `postgres()`, as the guide and ADR-0004 say, or the guide says otherwise.

## Defect 4: a running `prisma dev` re-runs migrations when `contract.json` changes, but not when the migration is planned right after

Filed 2026-11-30 as prisma/composer#470.

Reproduced on 2026-11-30 in the same scratch app (state: two migrations applied, `init` and `add_author`), with `prisma dev` running in the foreground (`./node_modules/.bin/prisma dev`, `dev: ready`).

1. Add `tag String?` to `Quote` in `contract.prisma`, then run `./node_modules/.bin/prisma contract emit` (prints `storageHash:  7f07db7a2d8ed53ccea5a0f6a663ed5cc7df39ea96808cd5ff6f225c00ddc0d7`). The running `dev` rebuilds at once and the rebuild's converge fails, as expected for a contract with no migration yet:

```text
✘ rebuild 1
Converge failed; the running app is untouched and dev is still watching.
OrmMigrationError: Prisma ORM migrate (MIGRATION_PATH_NOT_FOUND): The committed migrations/ directory has no authored path from the database's current schema (68a11edd3f76d3812ccb19d59671c91e9c24b2b1dbc178f287c01668a95d1047) to the target — the deploy pipeline only replays authored migrations, it never creates schema itself. Iterating locally? Bring the database along with `prisma db update`. Shipping? Author the migration path — …
```

2. Plan the migration. Because of defect 1 the bare command fails, so this step names its origin: `./node_modules/.bin/prisma migration plan --name add-tag --from 20261130T0437_add_author`. It writes `migrations/app/20261130T0516_add_tag` (`ALTER TABLE "public"."Quote" ADD COLUMN "tag" text;`).

3. Wait 30 seconds. The running `dev` prints nothing more: no rebuild starts. The column is not there:

```sh
psql "$(./node_modules/.bin/prisma dev url quotes-app.database)" -Atc "select column_name from information_schema.columns where table_name='Quote' order by 1"
```

```text
author
id
text
```

Only a restart of `prisma dev` applies the migration (shown for `add_author` in defect 1).

Why, from source (`v0.40.0`): `dev` watches the built output and every app file the entry imports (`packages/0-framework/3-tooling/cli/src/operations/execute-dev.ts` lines 778-800, `watchedDefinitions` from `firstResult.appFiles`; `packages/0-framework/3-tooling/cli/src/entry-resolution.ts` `recordAppFiles`). `contract.json` is imported by `src/data.ts`, so a `contract emit` triggers a rebuild, which re-runs the migration step and fails because the migration is not written yet. `migrations/` is never imported, so it is not watched, and the migration planned next does not trigger a rebuild. The designed loop (emit, then plan) therefore never reaches a running `dev`'s database. Expected: a change under `migrations/` of a `postgres()` resource also triggers a rebuild (or `dev` applies migrations some other way while running).

## Defect 5: the local Postgres under `prisma dev` shares one session across connections, so Bun's prepared statements collide after a restart

Filed 2026-11-30 as prisma/composer#471.

From Composer's own record; not reproduced here. Composer `gotchas.md` at `v0.40.0`, lines 616-646, "prisma dev shares one Postgres session across all connections — a restarted Bun.SQL client crash-loops on 42P05":

- Line 618: "**Filed upstream:** not yet". Line 619: product `prisma dev` / `@prisma/dev` 0.25.2 (PGlite).
- Lines 623-632, symptom: the second `prisma dev` run, or any restart of a service against the same database, crash-loops with `PostgresError: prepared statement "P… $0" already exists`, `errno: "42P05", routine: "StorePreparedStatement"`, until the emulator holds the service after 5 fast exits.
- Line 636, cause: `@prisma/dev` runs PGlite, a single-session Postgres, behind a socket, so every client connection shares one backend session, including `pg_prepared_statements`, and nothing is reset when a connection closes. Bun names prepared statements `P<query text>$<per-connection counter>`, so a restarted process's first statement collides with the dead process's. A real Prisma Postgres gives each connection its own session.
- Line 638, workaround: `new SQL({ url, max: 1, idleTimeout: 10, prepare: false })`, which Composer's own `email`, `auth` and `storage` stores use.
- Lines 640-644, reproduction: `startPrismaDevServer({ name, persistenceMode: 'stateless' })`; open `new SQL({ url, max: 1 })`, run `create table if not exists t (id int)`, close it; open a second client and run the same statement: 42P05. With `prepare: false` both succeed.

Docs passage that works around it: `apps/docs/content/docs/composer/databases.mdx`, the paragraph after the `rawPostgres()` server snippet that starts "Those pool settings matter" and explains `prepare: false` (on main since October, not changed on this branch). It tells readers to change their client settings because of this `prisma dev` defect. Remove the `prepare: false` advice from that paragraph once `@prisma/dev` gives each connection its own session (or resets session state when a connection closes). Expected: each client connection to the local Postgres gets its own session, as on Prisma Postgres.
