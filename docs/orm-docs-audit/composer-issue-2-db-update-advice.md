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

Found while writing the Composer database docs on prisma.io. The docs do not repeat this advice.
