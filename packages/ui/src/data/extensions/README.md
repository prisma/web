# Prisma ORM extension registry

Everything that plugs into Prisma ORM is an extension: database packages, column types and query operations, indexes, middleware, and integrations with other libraries. This folder is the single source of truth for the extension directory at
[prisma.io/extensions](https://www.prisma.io/extensions) and the catalog table in
the [Prisma ORM extensions docs](https://www.prisma.io/docs/orm/extensions).

- `official.json`: packages maintained by Prisma.
- `community.json`: packages maintained by the community.

Both files are validated when the site or docs build, so a malformed entry fails
the build instead of shipping. The validation lives in `../extensions.ts`.

A listed package must accept the current Prisma ORM release: its dependencies and peer dependencies on `@prisma/orm-*` packages must include that version. Someone who finds an extension here installs it into a new project, and a package pinned to an older version fails there or brings in a second copy of Prisma ORM. Set `hidden` on an entry that stops accepting the current release, and delete the field when a new version of the package does. A partner's extension can be listed before it does, if its description says which version it needs. Prisma decides who is a partner: `PARTNER_SLUGS` in `apps/site/src/lib/extensions/featured-picks.ts` lists their extensions.

## Entry shape

```json
{
  "slug": "pgvector",
  "name": "pgvector",
  "package": "@prisma/orm-extension-pgvector",
  "source": "official",
  "level": "ga",
  "tldr": "Vector columns and similarity search for embeddings.",
  "description": "One short paragraph. Inline `code` is fine.",
  "databases": ["postgresql"],
  "tags": ["vector search", "embeddings"],
  "repo": "https://github.com/prisma/orm/tree/main/packages/3-extensions/pgvector",
  "docs": "https://www.prisma.io/docs/orm/extensions/using-extensions",
  "example": "https://github.com/prisma/orm/tree/main/examples/prisma-8-demo",
  "author": { "name": "Prisma", "url": "https://github.com/prisma" },
  "addedAt": "2026-09-09"
}
```

| Field         | Required | Notes                                                                            |
| ------------- | -------- | -------------------------------------------------------------------------------- |
| `slug`        | yes      | URL segment. Lowercase letters, digits, dashes. Unique across both files, and not the address of another page under `/extensions`, such as `submit`. |
| `name`        | yes      | Display name. Two entries may have the same one.                                 |
| `package`     | yes      | npm package name. Must be published.                                             |
| `module`      | no       | For a package that ships several extensions, the folder this one is imported from: `pg_trgm` for `@prisma/orm-postgres-contrib/pg_trgm/control`. Entries that share a package must each name a different module. Cards and the docs tables show it after the package name. |
| `source`      | yes      | `official` or `community`.                                                       |
| `level`       | yes      | The package's [maturity level](https://www.prisma.io/docs/versioning-and-support#maturity-levels): `ga`, `release-candidate`, `preview`, or `early-access`. For an official entry, take it from prisma/orm's `packages/0-shared/publish-surface/src/levels.ts`, which writes `ga`, `rc`, `preview` and `ea` for `ga`, `release-candidate`, `preview` and `early-access`. A package that is not in that list, such as ParadeDB, which is maintained in its own repository, is `early-access`. For a community entry, the author picks it, on the submission form or in the entry they add by hand; until they do, it is `early-access`, because nobody has said that people can rely on the package. Only `ga` entries can appear in the featured row at the top of the directory. |
| `tldr`        | yes      | One sentence, max 140 characters. Shown on cards and in the docs table.          |
| `description` | yes      | Markdown like a short README, max 4,000 characters, no images or HTML. Shown on the detail page. |
| `databases`   | yes      | Lowercase slugs the extension works with (`postgresql`, `mongodb`, ...). An extension that adds a database names the database it adds. |
| `tags`        | yes      | Up to 8 lowercase keywords. `middleware`, `database` and `integration` place the entry in the matching section of the directory, and `middleware` also decides which docs tables it is in. Use `database` for a hosted database platform, such as Supabase, too. Use `integration` for a package that connects another library to Prisma ORM, such as Better Auth. |
| `repo`        | yes      | https URL of the source repository.                                              |
| `docs`        | no       | https URL of the documentation.                                                  |
| `example`     | no       | https URL of a runnable example.                                                 |
| `author`      | yes      | `{ name, url }`. A submission from the form links to the owner of the repository when npm lists that repository for the package. Otherwise it links to the package's npm page, so that nobody is credited with a package that isn't theirs; once a reviewer has confirmed the owner, set it to their profile. |
| `addedAt`     | yes      | ISO date the entry was added.                                                    |
| `hidden`      | no       | `true` keeps the entry in the file but off the directory, its detail page, the sitemap, and the docs tables. Delete the field to list it again. |

## Submitting an extension

Use the form at [prisma.io/extensions/submit](https://www.prisma.io/extensions/submit). It checks the listing against this registry and npm, and prepares a GitHub issue that the author posts from their own account. A maintainer copies the entry from the issue into `community.json` and works through the list in the issue. The slug and name come from the package name unless the author chooses others.

To submit by hand, add an entry to `community.json` and open a pull request. Run `pnpm --filter docs run generate:extensions-catalog` to refresh the docs table.
