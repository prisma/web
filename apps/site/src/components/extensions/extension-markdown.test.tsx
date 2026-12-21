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
    // Some element holds visible text: a word character between two tags.
    assert.match(out, />[^<]*\w[^<]*</, `${entry.slug} renders text`);
    // A description may mention javascript: as text; only a link to it is unsafe.
    assert.doesNotMatch(out, /<script|<img|href="javascript:/i, entry.slug);
  }
});

test("loose lists keep their bullets and space their paragraphs", () => {
  const loose = html("- First\n\n- Second");
  assert.match(loose, /<li><div[^>]*><p>First<\/p><\/div><\/li>/);
  assert.doesNotMatch(loose, /<li class/);
  // One item with two paragraphs makes the whole list loose.
  const spread = html("- First paragraph\n\n  Second paragraph");
  assert.match(spread, /<p>First paragraph<\/p><p>Second paragraph<\/p>/);
});

test("reference-style links resolve to their definitions, safely", () => {
  const out = html(
    "See [the docs][docs] and [this][bad].\n\n[docs]: https://example.com/docs\n[bad]: javascript:alert(1)",
  );
  assert.match(out, /<a href="https:\/\/example\.com\/docs"[^>]*>the docs<\/a>/);
  assert.doesNotMatch(out, /javascript:/);
});
