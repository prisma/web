Reproduced on 2026-11-30 on macOS, Node.js 24.13.0, Bun 1.3.13, with Composer `0.40.0`, `prisma` `8.0.0-rc.36` and `@prisma/orm-postgres` `8.0.0-rc.25`.

<details><summary>The app</summary>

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

</details>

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

A workaround exists, but the guide does not describe it: `npx prisma migration plan --name add-author --from 20261130T0434_init` succeeds (`ALTER TABLE "public"."Quote" ADD COLUMN "author" text;`), and the next `prisma dev --detach` applies it (`✔ updated quotes-app.database.migration`, `dev: ready`), keeping the existing rows.

Found while writing the Composer database docs on prisma.io. The docs describe the bare `migration plan` loop from Composer's guide and do not work around this.
