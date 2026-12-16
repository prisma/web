# Structure: the MDX file and the pull request

The entry is one file at `apps/site/content/changelog/{YYYY-MM-DD}.mdx`. Entries up to December 4, 2026 are longer and denser than these rules allow, so do not copy their shape. The rules below come first.

## Frontmatter

```yaml
---
title: "Let your coding agent set up Prisma and ask before it touches production"
date: "2026-10-02"
version: "2026-10-02"
slug: "2026-10-02"
headline: "Let your coding agent set up Prisma and ask before it touches production"
tags:
  - "Prisma"
  - "Prisma Compute"
  - "Prisma ORM"
canonical: "/changelog#log2026-10-02"
metaDescription: "Coding agents can now work in Prisma with their own credential and ask before they change production. Also new: ..."
share:
  active: true
  content: "Look at this page: "
---
```

- `date` is the Friday that closes the week, and `slug` and `version` repeat it. `version` is never a product version.
- `headline` repeats `title`.
- `metaDescription` is one or two sentences that name the biggest change and the next two.
- `tags` start with `"Prisma"`, then list each product the entry covers.

The index page at `/changelog` derives a single category for the entry from its tags, in `apps/site/src/lib/changelog-meta.ts`. The first match wins, in this order: a tag containing "Studio", then "Compute", then "Postgres" or "Accelerate", then "ORM". So tag a product only when the entry has real content for it, or the entry lands under the wrong filter.

## Shape

A reader scans first. Build the entry so the headings, lists, and tables carry the news, and the sentences add only what those cannot.

- **At most 900 words.** Most weeks need 300 to 600. When an entry runs over, cut the least useful items before you shorten the useful ones.
- **Headings.** The page title is the only H1, and it comes from the frontmatter, so never write a `#` heading. Use `##` for each top-level section and `###` to split a long one. Never skip a level.
- **Table of contents.** The page builds it from the `##` headings and leaves `###` out. Write each `##` so that it makes sense on its own in that list, in about ten words or fewer.
- **Bullets** for items in no particular order. **Numbers** for steps that happen in order. One idea per item, in one or two sentences.
- **Tables** when you compare the same attributes across several things, such as limits per plan or old and new command names. A table needs a header row, and two columns of prose are not a table.
- **Paragraphs** of one to three sentences. A longer one is usually a list.

## Body, in this order

Leave out any block that has no content. Do not repeat the title as a heading, because the page renders it from the frontmatter.

1. **Opening.** One or two sentences: the biggest change, and whether the reader has to act. It has to stand alone, because the index page shows only the start of the entry. Put a date the reader must act by in bold.

2. **Up to three headline sections, the most impactful first.** Each is an `##` heading that names an outcome (`## Restore a database to any minute`) and not a feature (`## Point-in-time recovery`). Say what changed, why it matters, and how to use it, in that order, then link the docs. Use numbered steps when the reader has to do something, and one small code block when they have to type something. A change earns a headline section when it changes what a reader can do. A fix never does.

3. **`## What you need to do`**, when a reader has to act. One bullet per audience, the nearest deadline first. Each opens with a bold condition that lets readers find themselves: `- **If you use Accelerate**, move off it before **December 1**.`

4. **`## Breaking changes`.** One bullet per change: what changed, what the reader sees, and what to write instead. When there are many, list the common ones and link the release notes.

5. **`## Deprecations`.** One bullet each: what is deprecated, what replaces it, and the date.

6. **`## Also new`.** Smaller changes as one list. When it passes about six items, group it with a `###` heading per product.

7. **`## Fixes`.** One bullet per fix a reader could have hit, with the product name in bold first. Wrong results and data loss come before failures, and failures before cosmetic fixes.

8. **`## Guides and articles`.** One bullet per new post or guide: the link, and one sentence about what the reader gets.

9. **The closing line**, when the entry asks readers to change something in production. A thematic break, then:

    ```mdx
    ---

    *Need help applying these changes in production? [Prisma Enterprise Support](/enterprise) can help with schema design, performance, security, and compliance.*
    ```

## Short windows

A week with a few fixes gets the opening and the fixes. Do not promote a small change to a headline section to fill space.

## Links

- Docs links are absolute: `https://www.prisma.io/docs/...`. Site pages are relative: `/pricing`, `/extensions`, `/enterprise`.
- Link the docs page wherever a documented feature is mentioned. Use only paths you have checked against production.
- Pull request references trail the sentence in parentheses. For the ORM repository write `([#30365](https://github.com/prisma/orm/pull/30365))`. For any other public repository add its name: `([prisma-engines#5851](url))`. Changes from private repositories get no reference.
- A button that leads to the Console carries UTM parameters, as in `?utm_source=changelog&utm_medium=cta&utm_campaign=agent-enrollment`.

## Components

Buttons go in a wrapper that opts out of prose styling. Use the filled button for the main action and the outline button for the second one. `ctaLocation` is `changelog-` followed by a short name for the section.

```mdx
<div className="not-prose flex flex-wrap gap-3">
  <PrismButton href="https://www.prisma.io/docs/ai/tools/mcp-server" ctaLocation="changelog-mcp-compute">Connect the Prisma MCP server</PrismButton>
  <PrismButtonOutline href="https://www.prisma.io/docs/ai/mcp-tools" ctaLocation="changelog-mcp-compute">See every tool</PrismButtonOutline>
</div>
```

Code blocks take a language and a title, and stay small enough to read at a glance:

````mdx
```bash title="Terminal"
npx prisma@latest orm init --from-prisma7-schema prisma/schema.prisma
```
````

Take every identifier in a snippet from the release notes or the docs. If you had to guess an import path or an option name, say so in the triage note.

To show inline code that itself contains a backtick, wrap it in double backticks: ``` ``@default(sql`gen_random_uuid()`)`` ```.

## Images

Images live in `apps/site/public/changelog/` and are named `{YYYY-MM-DD}-{short-name}.png`. Reference them as `/changelog/{file}`. The alt text describes what the screenshot shows, in one sentence, for a reader who cannot see it.

## The pull request

Branch `changelog/{YYYY-MM-DD}`, commit `docs(site): add changelog entry {YYYY-MM-DD}`, and put one paragraph in the commit body that states the window and the headline changes.

The pull request body leads with the conclusion and is short enough to skim:

```markdown
## What

Adds the changelog entry for {window} at `apps/site/content/changelog/{date}.mdx`.

**The headline is {biggest change}.** {The other headline changes, in one sentence.}

## Dates readers must act on

- **{date}:** {what happens}

## Review focus

- {Naming or maturity wording a reviewer should confirm.}
- {Items sourced from private repositories that are worth a look in the product.}

## Triage notes

**Held back, needs confirmation that it is public**

- {item}: {reason}

**Held for the next entry, not released yet**

- {item}: {reason}

**Excluded**

- {item or group}: {reason}

## Checks

- {What you ran and what it reported.}
```

Leave out "Dates readers must act on" when there are none. The triage notes describe held and excluded work in the same public-safe terms as the entry, because the pull request is public too.
