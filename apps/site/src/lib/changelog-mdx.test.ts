import assert from "node:assert/strict";
import test from "node:test";
import { compileMDX } from "next-mdx-remote/rsc";
import { renderToStaticMarkup } from "react-dom/server";
import { getChangelogEntries } from "./changelog";
import { changelogMdxOptions, getChangelogSections } from "./changelog-mdx";

async function render(source: string) {
  const { content } = await compileMDX({
    source,
    components: { PrismButton: () => null, PrismButtonOutline: () => null },
    options: { mdxOptions: changelogMdxOptions },
  });
  return renderToStaticMarkup(content);
}

test("a Markdown table renders as a table", async () => {
  const html = await render("| Plan | Limit |\n| --- | --- |\n| Free | 500 |\n");
  assert.match(html, /<table>/);
  assert.match(html, /<td>500<\/td>/);
});

test("the contents list holds top-level sections only", () => {
  const sections = getChangelogSections(
    "Intro.\n\n## Use `prisma studio`\n\n### Detail\n\n```md\n## Not a heading\n```\n\n## Fixes\n",
  );
  assert.deepEqual(sections, [
    { title: "Use prisma studio", url: "#use-prisma-studio" },
    { title: "Fixes", url: "#fixes" },
  ]);
});

test("every contents link of every entry points at a heading on its page", async () => {
  for (const entry of getChangelogEntries()) {
    const html = await render(entry.content);
    for (const section of getChangelogSections(entry.content)) {
      const id = section.url.slice(1);
      assert.ok(html.includes(`id="${id}"`), `${entry.slug} has no heading with id "${id}"`);
    }
  }
});
