# Structure: the MDX file and the pull request

The entry is one file at `apps/site/content/changelog/{YYYY-MM-DD}.mdx`. Entries up to December 4, 2026 are longer than these rules allow, so do not copy their shape.

## Frontmatter

```yaml
---
title: "Let your coding agent set up Prisma"
date: "2026-10-02"
version: "2026-10-02"
slug: "2026-10-02"
headline: "Let your coding agent set up Prisma"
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
- `title` and `metaDescription` are plain text, without backticks or links. `headline` repeats `title`.
- `metaDescription` is one sentence, or two, that names the biggest change and what else is new.
- `tags` start with `"Prisma"`, then list each product the entry covers.

The index page at `/changelog` derives a single category for the entry from its tags, in `apps/site/src/lib/changelog-meta.ts`. The first match wins, in this order: a tag containing "Studio", then "Compute", then "Postgres" or "Accelerate", then "ORM". So tag a product only when the entry has real content for it, or the entry lands under the wrong filter.

## Shape

Build it as a pyramid: the most important news in the first sentence, the biggest topics next, the small fixes last. A reader who stops anywhere has read the most important part.

- **As short as the week allows.** Most weeks need 150 to 250 words. 300 is the limit, and it is not a target. When an entry runs over, cut the least useful item. Do not squeeze every item.
- **Opening.** Start with the change in the title, with no heading. When that change is small, cover it here in full, command included, and give it no section of its own: a title, an opening, and a first section that all say the same thing feel heavy. When it is large, write one or two sentences and give it a section. It also appears on the index page, so it has to make sense alone.
- **`##` for each topic.** One topic per heading, the most important first. One to three, and three is the limit. A change that fits in one or two sentences and is not the week's news is a bullet under `## Fixes and improvements`. Something the reader must do has its own heading, and does not count as one of the three. The page builds its table of contents from these headings, and the index links to them, so each one makes sense away from its text, is short and says what is inside: `## Build logs in the Prisma CLI`. Use `###` only to split a long topic. Never write a `#` heading, because the page title is the only one, and never skip a level.
- **Bullets** for changes in no particular order, at most six in a list, **numbers** for steps, and a **table** when several things share the same attributes, such as limits per plan or old and new command names. Two columns of prose are not a table.
- **Paragraphs** of one or two sentences, where one thought reads better than a list.

Let the content decide the form. A topic can be one sentence with a link, or a sentence, a code block, and three bullets. Two sections that look the same for no reason are a sign of a template.

## Sections with a fixed place

Use one only when there is something to put in it.

1. **Something the reader must do** gets a heading that names the risk in plain words: `## Older Prisma Composer versions can delete your databases`. A heading such as "Update Prisma Composer before you call `destroy()`" means nothing to a reader who does not know the function. The first sentence says who is affected, and what the function does. Name the version that fixes it, and write about older versions in the present tense, because they still behave that way. Never head it as if the problem were gone ("`destroy()` no longer deletes databases"): a reader on an older version would believe it. It comes first when it concerns most readers, otherwise right after the change in the title. Give the deadline in bold when there is one.
2. **`## Breaking changes`.** One bullet each: what changed, and what to write instead. Add deprecations here with the replacement and the date.
3. **The topics**, by importance.
4. **`## Fixes and improvements`.** One bullet each, at most six: what works now, with the product named. Wrong results and lost data come first.
5. **New guides** are the last of those six bullets, at most three links, and the titles are enough: "New guides: [Express](url) and [Nitro](url) on Prisma Compute." A guide to a feature covered above is linked there.

An entry ends at its last item. Do not add a closing line.

## A good topic

```mdx
## Build logs in the Prisma CLI

Run `prisma build list` to see your GitHub Actions builds, then [`prisma build logs`](https://www.prisma.io/docs/cli/build) to read the log of the one you need.
```

## Links

- Docs links are absolute: `https://www.prisma.io/docs/...`. Site pages are relative: `/pricing`, `/extensions`, `/enterprise`.
- Put the link on the words it explains: "Use the [`prisma build` commands](url) to check your builds". A "See the reference" line at the end of every section reads as a template.
- One link per change: its docs page, or its public pull request when there is no docs page. Use only paths you have checked against production.
- A pull request reference goes in parentheses at the end of the sentence, before the period. For the ORM repository write `([#30365](https://github.com/prisma/orm/pull/30365))`. For any other public repository add its name: `([prisma-engines#5851](url))`. Changes from private repositories get no reference.
- A button that leads to the Console carries UTM parameters, as in `?utm_source=changelog&utm_medium=cta&utm_campaign=agent-enrollment`.

## Components

Most entries need no button, because the links in the text are enough. For a launch, buttons go in a wrapper that opts out of prose styling. Use the filled button for the main action and the outline button for the second one. `ctaLocation` is `changelog-` followed by a short name for the section.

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
