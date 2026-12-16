import assert from "node:assert/strict";
import test from "node:test";
import { getChangelogEntries } from "./changelog";
import {
  extractHeadings,
  extractHighlights,
  headingText,
  remarkChangelogHeadingIds,
  tableOfContents,
} from "./changelog-headings";

test("heading text drops markdown and emoji but keeps inline code", () => {
  assert.equal(
    headingText("**🎨 Connect to Prisma Postgres with any ORM (Preview)**"),
    "Connect to Prisma Postgres with any ORM (Preview)",
  );
  assert.equal(headingText("Prisma 8 is now `prisma@latest`"), "Prisma 8 is now prisma@latest");
  assert.equal(headingText("See the [docs](/docs) 🧑‍🚀"), "See the docs");
});

test("headings get GitHub-style ids, numbered when repeated, and code fences are skipped", () => {
  const content = [
    "## Fixes",
    "```md",
    "## Not a heading",
    "```",
    "### Prisma ORM",
    "## Fixes",
  ].join("\n");
  assert.deepEqual(extractHeadings(content), [
    { depth: 2, text: "Fixes", id: "fixes" },
    { depth: 3, text: "Prisma ORM", id: "prisma-orm" },
    { depth: 2, text: "Fixes", id: "fixes-1" },
  ]);
  assert.deepEqual(
    tableOfContents(content).map((h) => h.id),
    ["fixes", "fixes-1"],
  );
});

test("highlights are the leading h2s, stopping at the upgrade notes", () => {
  const content = [
    "Lede.",
    "## Embed Prisma Studio in your product",
    "## Plan your connection pools",
    "## What you need to do",
    "## Breaking changes between Prisma ORM 8 release candidates",
    "## Prisma Studio",
  ].join("\n");
  assert.deepEqual(
    extractHighlights(content).map((h) => h.text),
    ["Embed Prisma Studio in your product", "Plan your connection pools"],
  );
});

test("highlights come from the h3s under a Highlights section, shown without their kicker", () => {
  const content = [
    "## Highlights",
    "### New · Import any GitHub repository to Prisma Compute",
    "### Docs · Follow one getting-started path",
    "## Prisma 8",
    "### Not a highlight",
  ].join("\n");
  assert.deepEqual(extractHighlights(content), [
    {
      text: "Import any GitHub repository to Prisma Compute",
      id: "new--import-any-github-repository-to-prisma-compute",
    },
    { text: "Follow one getting-started path", id: "docs--follow-one-getting-started-path" },
  ]);
});

test("newsletter-style sections are never highlights", () => {
  const content = [
    "## 🚀 Announcing on-demand cache invalidation",
    "## Why choose Prisma for your data layer?",
    "## 🧑‍🚀 More from the Prismasphere",
    "## Hiring",
    "## Enterprise support",
  ].join("\n");
  assert.deepEqual(
    extractHighlights(content).map((h) => h.text),
    ["Announcing on-demand cache invalidation"],
  );
});

test("an entry has at most four highlights", () => {
  const content = ["## A", "## B", "## C", "## D", "## E"].join("\n");
  assert.equal(extractHighlights(content).length, 4);
});

// The entry page's ids come from the remark plugin over the parsed tree; the
// index's links come from extractHeadings over the raw text. They must agree.
test("the remark plugin gives headings the ids the index links to", () => {
  const heading = (depth: number, children: unknown[]) => ({ type: "heading", depth, children });
  const tree = {
    type: "root",
    children: [
      heading(2, [
        { type: "strong", children: [{ type: "text", value: "🎨 Connect with any ORM" }] },
      ]),
      heading(3, [
        { type: "text", value: "Prisma 8 is now " },
        { type: "inlineCode", value: "prisma@latest" },
      ]),
      heading(2, [{ type: "text", value: "Fixes" }]),
      heading(2, [{ type: "text", value: "Fixes" }]),
    ],
  };
  remarkChangelogHeadingIds()(tree as never);
  const ids = tree.children.map(
    (node) => (node as { data?: { hProperties?: { id?: string } } }).data?.hProperties?.id,
  );
  const expected = extractHeadings(
    [
      "## **🎨 Connect with any ORM**",
      "### Prisma 8 is now `prisma@latest`",
      "## Fixes",
      "## Fixes",
    ].join("\n"),
  ).map((h) => h.id);
  assert.deepEqual(ids, expected);
  assert.deepEqual(ids, [
    "connect-with-any-orm",
    "prisma-8-is-now-prismalatest",
    "fixes",
    "fixes-1",
  ]);
});

test("every entry's highlights have text and unique ids", () => {
  for (const entry of getChangelogEntries()) {
    const highlights = extractHighlights(entry.content);
    const ids = highlights.map((h) => h.id);
    assert.equal(new Set(ids).size, ids.length, `${entry.slug} has duplicate highlight ids`);
    for (const h of highlights) {
      assert.ok(h.text.length > 0 && h.id.length > 0, `${entry.slug} has an empty highlight`);
    }
  }
});
