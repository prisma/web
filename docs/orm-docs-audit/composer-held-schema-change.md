# Held passages: changing the schema after the first migration

Held until a Composer release fixes defects 1 and 4 in `defects.md`. Today the second `prisma migration plan --name <slug>` fails with `MIGRATION.PLAN_ORIGIN_UNKNOWN` (defect 1), and a running `prisma dev` does not apply a migration planned after `contract emit` (defect 4). The pull request description must say these passages are held.

Before restoring, re-run the loop in `wip/composer-gaps/scratch/` against the fixed release and update the steps to what it does then (for example, whether step 3 still needs `npx prisma dev` to be started again, or whether a running `dev` picks up the migration).

## 1. `apps/docs/content/docs/composer/databases.mdx`

Where: under `## How migrations are applied`, directly after the `### A \`postgres()\` database` subsection (after the bullet that ends "If a migration fails, the new service code does not ship.") and before `### A \`rawPostgres()\` database`.

Also restore the link from local-development.mdx below, which points at its anchor `#change-the-schema`.

````mdx
### Change the schema

Each schema change follows the same steps. For example, to add an optional `author` field to `Quote`:

1. Edit `contract.prisma`:

   ```prisma title="contract.prisma"
   // use prisma-8

   model Quote {
     id     Int     @id @default(autoincrement())
     text   String
     author String?
   }
   ```

2. Emit the contract and plan the migration:

   ```npm
   npx prisma contract emit
   npx prisma migration plan --name add-author
   ```

3. Rebuild the server, because the bundle includes `contract.json`, and run the app:

   ```npm
   npm run build
   npx prisma dev
   ```

4. Commit the changed contract files and the new directory in `migrations/app/`.

`GET /quotes` then returns `author` with each quote, because `all()` returns every field.

If you emit a changed contract but plan no migration, none of the migrations in `migrations/` produces the schema in the new contract. A `prisma dev` that is starting then fails with `DEV.CONVERGE_FAILED`, whose message names `MIGRATION_PATH_NOT_FOUND`, and a deploy fails with a message that names it too. A `prisma dev` that is already running reports the same failure for its rebuild and keeps the previous version of the app running.
````

## 1b. `apps/docs/content/docs/composer/databases.mdx`, the four-step list in the `postgres()` section

Where: the lead-in of the numbered list under `## \`postgres()\`: a Prisma ORM-typed database`. The page now reads "To set up the database's tables, use the [Prisma ORM CLI commands](/cli):". Restore the original lead-in, which says the steps repeat for every schema change:

```mdx
The schema workflow runs once per schema change, using the [Prisma ORM CLI commands](/cli):
```

## 2. `apps/docs/content/docs/composer/local-development.mdx`

Where: in `## Databases and migrations`, at the end of the first bullet (the one that starts "**A `postgres()` database:**"), after "Your rows stay from one start to the next.":

```mdx
 If you emit a changed contract and plan no migration for it, a `dev` that is starting fails with `DEV.CONVERGE_FAILED`, whose message names `MIGRATION_PATH_NOT_FOUND`. A `dev` that is already running reports the same failure for its rebuild and keeps the previous version of the app running.
```

And at the end of the paragraph that starts "When `dev` stops, its databases stop too":

```mdx
 [Change the schema](/composer/databases#change-the-schema) lists the steps for changing a schema.
```

Reader round 2 asked, about the held passage: restart or rebuild after planning; how to write the new field from `POST`; whether old rows return `"author": null`; `npx tsc --noEmit` before the build; adding a required field to a table with rows. Answer these when restoring.
