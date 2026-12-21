import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { extensions } from "@prisma-docs/ui/data/extensions";
import { ExtensionMarkdown } from "./extension-markdown";

const html = (text: string) => renderToStaticMarkup(<ExtensionMarkdown text={text} />);

test("a plain paragraph with backticks reads as before", () => {
  const out = html("Case-insensitive text backed by `citext`.");
  assert.match(out, /<p>Case-insensitive text backed by <code[^>]*>citext<\/code>\.<\/p>/);
});

test("lists, headings, code blocks and links render", () => {
  const out = html(
    "## Why\n\n- One\n- Two\n\n```ts\nconst x = 1;\n```\n\nSee [the docs](https://www.prisma.io/docs).",
  );
  assert.match(out, /<h3[^>]*>Why<\/h3>/);
  assert.match(out, /<ul[^>]*><li[^>]*>One<\/li><li[^>]*>Two<\/li><\/ul>/);
  assert.match(out, /<pre[^>]*><code>const x = 1;<\/code><\/pre>/);
  assert.match(
    out,
    /<a href="https:\/\/www\.prisma\.io\/docs"[^>]*rel="nofollow noopener noreferrer"/,
  );
});

test("raw HTML, images and unsafe links are never rendered", () => {
  const out = html(
    '<script>alert(1)</script>\n\nHi <b onclick="x()">there</b> ![logo](https://example.com/a.png) [click](javascript:alert(1))',
  );
  assert.doesNotMatch(out, /<script|<b |onclick|<img|javascript:/);
  assert.match(out, /click/);
});

test("every listed description renders", () => {
  for (const entry of extensions) {
    const out = html(entry.description);
    assert.ok(out.length > entry.description.length / 2, entry.slug);
    assert.doesNotMatch(out, /<h[1-6]/, `${entry.slug} has no headings today`);
  }
});
