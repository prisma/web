# Follow-ups from reader round 3 (older text, not changed in this work)

**Done 2026-12-01** in prisma/web#8982, which also corrects false or incomplete statements the source checks found on the same two pages.

Paths are relative to `apps/docs/content/docs/`, at the third fix-round commit.

- `orm/supported-databases.mdx` 164: "postcheck" and "precheck" are not defined, and the paragraph does not say what to run after a MySQL migration fails part-way.
- `orm/supported-databases.mdx` 154: the MySQL `RETURNING` sentence explains the mechanism ("writes the rows and then reads them back"), when the reader only needs that the rows are returned as on PostgreSQL.
- `orm/supported-databases.mdx` 158: "`RETURNING` is refused because MySQL has none" and the skip-duplicates reason are mechanism, not instruction.
- `orm/supported-databases.mdx` 160: the raw-SQL escaping paragraph reads as a contradiction ("Prisma's code never puts a value into SQL"), describes an SQL injection risk without saying so, and "Put a space after a value in raw SQL" needs a one-line example.
- `orm/supported-databases.mdx` 156: `conflictOn` is undefined, and the two outcomes of an unlisted-index collision come with no rule for which one happens.
- `orm/supported-databases.mdx` MySQL paragraph 3: the READ COMMITTED and `binlog_format` sentence holds three ideas; "Before `8.0.0-rc.24`" is history.
- `cli/orm-init.mdx` 126 and 129, and the exit-code section: `--yes` versus `--no-interactive` (with `--confirm`) for running in a script is never explained; the reader cannot tell which to use in CI.
- `cli/orm-init.mdx` 211 (`CLI.INIT_WRITE_FAILED`): no recovery step, while the page also says not to run `orm init` again over files it has written.
- `cli/orm-init.mdx` 207 (`CLI.INIT_TARGET_PACKAGE_NOT_INSTALLED`): "as under Yarn Plug'n'Play" leaves the reader asking whether `orm init` works under Plug'n'Play at all and what to do instead.
- `cli/orm-init.mdx` 189, 203 and the line after the exit-code table: error codes link to two references, `/cli/error-reference` and `/orm/reference/error-reference`, and "The error reference lists every `CLI.INIT_` code" links only one.
- `cli/orm-init.mdx` 197: `envelope.ok` is `true` for exit codes `4` and `5`, which reads as a contradiction; the "because" does not explain it.
