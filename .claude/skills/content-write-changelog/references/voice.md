# Voice: an experienced developer telling another what changed

A changelog is a curated list of changes that matter to the reader. It is not a blog post, a launch announcement, or a docs page. Say what changed, say why it matters when that is not obvious, link the docs, and stop.

These rules take the editorial direction from Martin, who reviews every entry: a clear heading hierarchy, one topic per heading, bullets and numbered lists, real tables, short, and no AI tells. They also draw on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Common Changelog](https://github.com/vweevers/common-changelog): write for people, sort by importance, and leave out what is not important.

## Write each change

- **Say the change first.** "`prisma studio` is back in the Prisma CLI." Not "We know many of you missed Studio".
- **Add the reason only when the reader would ask for it.** "Update Prisma Composer before you destroy production. Older versions also delete databases you created yourself." A new flag that explains itself needs no reason.
- **One idea per bullet, one or two sentences.** Keep "so", "because" and "when" where they carry the meaning. A bullet is a complete thought, not half a sentence broken off from the one above it.
- **Leave the details to the docs.** Options, limits, edge cases, package names, and error codes belong on the page you link. Keep one only when many readers would lose data or break an app without it. When a sentence needs a caveat to be true, say less instead of adding the caveat.
- **Name what the reader updates.** Give the package in their project, and not only a release that includes it. A fix in `@prisma/composer` does not reach a project that updates just the Prisma CLI.
- **Use plain verbs.** Add, fix, remove, run, show, accept. Write "you can" where it reads naturally, and not in every line.
- **Let each sentence stand alone.** A reader who lands on it must know what "it" and "one" are. Always name the product next to a version: "Prisma CLI 8.0.0-rc.42", never "From 8.0.0-rc.42".
- **Talk to the reader.** "`prisma deploy` uploads the packages your TypeScript server imports" is easier to read than "packages that a TypeScript server imports are uploaded".
- **Write it the way good changelogs do.** One or two sentences: what you can do now, then when that helps. PlanetScale: "You can now run a different number of dedicated PgBouncers in each availability zone." Add "so you can ..." only when the use is not obvious.
- **Say which product supports what.** Prisma Studio, the Prisma CLI, and Prisma ORM support different databases. When an entry lists databases, name the product the list is for, and say when a database its readers may use is missing.
- **Be exact.** "Accepts times with an offset, such as `+07:00`" is better than "improved time zone support".
- **Say the same thing once.** When the opening already covers a change, its section adds what is new: the version, the command, the link.
- **Say the version once.** When most changes need the same release, put it in one sentence near the top ("These changes are in Prisma CLI 8.0.0-rc.42"), and name a version again only where it differs.
- **Give the news before the detail.** For a rename, start with the new name: "The `composer` section of `prisma.config.ts` is now called `deploy`. The old name still works."

Vary the sentences the way a person does. A row of bullets that all start with "You can now" reads as generated, and so does a row of three-word sentences.

## Make the sentences follow from each other

Short does not mean choppy. Each sentence should lead to the next, so the reader never has to work out why it is there.

- **Join thoughts that depend on each other** with the word that links them: so, but, because, if, when.
- **Put a limit next to what it limits.** A database that isn't supported belongs beside the list of the ones that are, not at the end of a paragraph about something else.
- **Say when an option is useful**, and not only what it does.

Before: "Without `--db`, it uses the connection in your `prisma.config.ts`. MongoDB isn't supported."

After: "To open a PostgreSQL, MySQL, or SQLite database, pass its connection string to `prisma studio --db` (Prisma Studio doesn't support MongoDB). If your project already has its database connection in `prisma.config.ts`, you can leave out `--db`."

## Names and terms

- Use full product names: "Prisma Composer", never "Composer".
- Put commands, packages, files, options, fields, and config keys in backticks, in headings too. Product areas such as the Console stay plain.
- Replace a word from the source code with what it means: "a migration snapshot" becomes "the copy of your schema that a migration stores". `.claude/skills/docs-reader-review/references/banned-terms.md` lists more.
- Copy numbers, versions, dates, and limits from a source. Never estimate one.

## AI tells

Rewrite or delete every one of these. `.claude/skills/docs-reader-review/references/ai-writing-signs.md` has the long list, and the [seven tells](https://www.forbes.com/sites/charliefink/2025/06/12/the-seven-tells-of-ai-writing/) are a good short one.

| Tell | Example | Write instead |
| --- | --- | --- |
| Contrast framing | "This isn't just a rename, it's a simpler model." | "`composer` is now called `deploy`." |
| Question and answer | "The result? Faster deploys." | "Deploys upload fewer files." |
| Groups of three for rhythm | "Faster, simpler, and safer deploys." | The one that is true, with the fact behind it. |
| A claim tacked on with "-ing" | "..., making it easier to debug." | Delete it, or state the effect as a fact. |
| Promotion | "powerful", "seamless", "effortless", "unlock" | Delete the word. |
| Setup and reveal | "Enrolling the agent changes that." | Delete the sentence. |
| A claim with no source | "Many teams struggle with this." | Delete the sentence. |
| A closing thought | "Together, these changes help you ship faster." | Stop at the last change. |
| Em dashes | | A comma, a period, or parentheses. |

## Titles

- The title names the most useful change, in words the reader would search for: "Prisma Studio is back in the Prisma CLI".
- The title and `metaDescription` are plain text, with no backticks or links. The index page and search results show them as they are.
- One claim, no version number, no `Prisma:` prefix, and no "arrives", "lands", or "introducing".
- Use "generally available", "now available", or "now in beta" only for a real launch. The index page features titles that say so.

## From pull request to changelog

- "Use every key column in includes, nested writes and multi-table variants" becomes "Fix `include()` on composite foreign keys. It matched the first column only, so it could return another parent's rows."
- "Schedule paid-to-paid downgrades for the end of the period" becomes "When you downgrade to a cheaper paid plan, you keep the current one until the billing period ends."
- "Reduce included-result decoding overhead" has no effect a reader can see, so it is left out.
