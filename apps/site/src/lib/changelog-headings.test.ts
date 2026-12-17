import assert from "node:assert/strict";
import test from "node:test";
import { compileMDX } from "next-mdx-remote/rsc";
import { renderToStaticMarkup } from "react-dom/server";
import { getChangelogEntries } from "./changelog";
import { extractHeadings, extractHighlights, headingText } from "./changelog-headings";
import { changelogMdxOptions } from "./changelog-mdx";

async function render(source: string) {
  const { content } = await compileMDX({
    source,
    components: { PrismButton: () => null, PrismButtonOutline: () => null },
    options: { mdxOptions: changelogMdxOptions },
  });
  return renderToStaticMarkup(content);
}

test("heading text drops emoji and tidies spacing", () => {
  assert.equal(headingText("🎨  Connect with any ORM 🧑‍🚀"), "Connect with any ORM");
});

test("headings drop markdown, keep inline code, and are numbered when repeated", () => {
  const content = [
    "## **🎨 Connect with any ORM**",
    "### Prisma 8 is now `prisma@latest`",
    "## Fixes",
    "## Fixes",
  ].join("\n\n");
  assert.deepEqual(extractHeadings(content), [
    { depth: 2, text: "Connect with any ORM", id: "-connect-with-any-orm" },
    { depth: 3, text: "Prisma 8 is now prisma@latest", id: "prisma-8-is-now-prismalatest" },
    { depth: 2, text: "Fixes", id: "fixes" },
    { depth: 2, text: "Fixes", id: "fixes-1" },
  ]);
});

test("a shorter fence inside a longer one doesn't end it", () => {
  const content = ["````md", "```", "## Example", "```", "````", "", "## After"].join("\n");
  assert.deepEqual(
    extractHeadings(content).map((h) => h.text),
    ["After"],
  );
});

test("a # that belongs to the heading stays", () => {
  assert.equal(extractHeadings("## Support C#\n\n## Plans ##\n")[0].text, "Support C#");
  assert.equal(extractHeadings("## Support C#\n\n## Plans ##\n")[1].text, "Plans");
});

// The entry page and the index must agree on every id, including when a
// quoted heading shares its text with a section.
test("ids match the rendered page, even after a quoted heading of the same name", async () => {
  const content = "> ## Plans\n\n## Plans\n\n## Availability\n";
  const html = await render(content);
  const plans = extractHeadings(content).filter((h) => h.text === "Plans");
  assert.deepEqual(
    plans.map((h) => h.id),
    ["plans", "plans-1"],
  );
  assert.match(html, /<blockquote>\s*<h2 id="plans">/);
  assert.match(html, /<\/blockquote>\s*<h2 id="plans-1">/);
});

test("highlights are the leading h2s, stopping at the upgrade notes", () => {
  const content = [
    "Lede.",
    "## Embed Prisma Studio in your product",
    "## Plan your connection pools",
    "## What you need to do",
    "## Breaking changes between Prisma ORM 8 release candidates",
    "## Prisma Studio",
  ].join("\n\n");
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
  ].join("\n\n");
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
  ].join("\n\n");
  assert.deepEqual(
    extractHighlights(content).map((h) => h.text),
    ["Announcing on-demand cache invalidation"],
  );
});

test("an entry has at most four highlights", () => {
  const content = ["## A", "## B", "## C", "## D", "## E"].join("\n\n");
  assert.equal(extractHighlights(content).length, 4);
});

test("every entry's highlights have text, unique ids, and a heading on the page", async () => {
  for (const entry of getChangelogEntries()) {
    const highlights = extractHighlights(entry.content);
    const ids = highlights.map((h) => h.id);
    assert.equal(new Set(ids).size, ids.length, `${entry.slug} has duplicate highlight ids`);
    if (highlights.length === 0) continue;
    const html = await render(entry.content);
    for (const h of highlights) {
      assert.ok(h.text.length > 0 && h.id.length > 0, `${entry.slug} has an empty highlight`);
      assert.ok(html.includes(`id="${h.id}"`), `${entry.slug} has no heading with id "${h.id}"`);
    }
  }
});
