# Prisma ORM 8 docs conventions

Follow these when writing or reviewing a Prisma ORM 8 docs section in `apps/docs` (the Fundamentals, Middleware, Extensions, Reference, and Guides trees). They encode decisions from DR-8681/DR-8687/DR-8688 and PR #8011 review rounds so parallel section PRs stay consistent.

## Where pages live

- Prisma ORM 8 is the default docs version. Concept and task docs go in the unversioned ORM tree: `content/docs/orm/<section>/` served at `/docs/orm/<section>/<slug>`. Prisma ORM 7 docs live under `content/docs/orm/v7/` (and `(index)/v7/`, `cli/v7/`, `guides/v7/`). The version dropdown keys off the `/orm/v7/*` path.
- Getting-started funnel pages live under `content/docs/(index)/` (`getting-started.mdx`, `prisma-orm/`, `prisma-postgres/`).
- Frontmatter `url` must mirror the file path. Register the section in `content/docs/orm/meta.json`.

## Redirects: commented out until the cutover

The Prisma ORM 7 → Prisma 8 URL cutover (DR-8687) has shipped: `/orm/v8` is now `/orm`, and the Prisma ORM 7 tree moved to `/orm/v7`. Add redirects for any further page move in the live region of `next.config.mjs` `redirects()`.

Prefer page-to-page redirects; the cutover block in `next.config.mjs` (search for "Prisma 8 URL cutover") is the reference for the shape. Keep the entries commented, one per line, `permanent: false`, with your DR reference. Pages with no Prisma ORM 8 equivalent stay live on the Prisma ORM 7 tree; list them in the same comment block for the SEO owner.

## Accuracy: test before you write

Every code sample must be executed against the published `@prisma/orm-*` packages before it lands, or clearly marked as conceptual. Scaffold throwaway apps with `create-prisma@latest` non-interactive flags; use `bunx create-db` for PostgreSQL and `mongodb-memory-server` (replica set) for MongoDB. Key tested facts that older internal docs get wrong:

- PostgreSQL model access is namespace-qualified: `db.orm.public.User`, `db.sql.public.User`. MongoDB uses flat lowercase plural roots (`db.orm.users`) and documents keep `_id`.
- `.updateFirst()` / `.deleteFirst()` affect one record; `updateAll` / `deleteAll` / `updateAndCount` / `deleteAndCount` are the bulk forms. No `.count()` terminal; use `.aggregate(...)`.
- No `data` wrapper on `.create(...)`. SQL-builder inserts take an array of rows.
- MongoDB: no `db.transaction(...)`, no ORM `.aggregate(...)`, no database defaults, so set a create time with `@onCreate(now())` or `temporal.CreatedAt`.
- Raw SQL: `fns.raw` for one expression inside the SQL query builder, `db.raw.sql` for a whole statement.

## Page shape

- Task-first sections: what the user does, which API, simplest example, what it returns, caveats last. Result shapes go in ` ```js no-copy ` blocks after the query.
- Database variants use adjacent code fences with `tab="PostgreSQL"` / `tab="MongoDB"` (PostgreSQL first). Never use the `<Tabs items=...>` JSX in mdx pages; it renders broken.
- Open with a section-linked intro; add an expandable `<details>` example schema when the page's examples depend on one.
- Prisma ORM 7 migration notes are ` ```diff ` blocks, framed as help, never required context.
- Diagrams: add a `FlowScene` to `apps/docs/src/components/concept-animation/flow-presets.ts` and render with `<ConceptAnimation name="..." />`. Design as Mermaid first in the PR description.
- End each page with a "Use with your agent" section, after all the content a person reads: copyable prompts per section referencing the `prisma-8` skill, then "Next" links.

## Naming and claims

- The product is "Prisma ORM 8" in prose, not "Prisma 8" or "Prisma 8 ORM". The high-level query lane is "the ORM API"; the low-level lanes are "the SQL query builder" and "the pipeline builder".
- No em dashes. Prisma ORM 8 is released, so never call it a release candidate. A database, extension or command below Generally Available has a maturity level, such as Early Access: name the level and link to `/versioning-and-support#maturity-levels`, which is also where the version ranges are defined. State a feature that does not exist yet in user-facing language ("X is not supported yet"). A defect in a Prisma tool is different: never write a workaround for it; see "A defect in a Prisma tool is never worked around in the docs" in `apps/docs/AGENTS.md`.
- Validate with `pnpm --filter docs types:check`, `pnpm lint:links`, `pnpm exec cspell --no-progress "content/docs/orm/**/*.mdx"` (use placeholder ids in result blocks; random cuid fragments fail cspell), and a dev-server smoke test.
