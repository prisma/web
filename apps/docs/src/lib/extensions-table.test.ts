import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { remarkGfm } from "fumadocs-core/mdx-plugins";
import { createElement } from "react";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import remarkDirective from "remark-directive";
import { renderTable } from "../../scripts/lib/extensions-table.mjs";

// The MDX compiler that fumadocs-mdx builds the docs with.
const fromFumadocs = createRequire(createRequire(import.meta.url).resolve("fumadocs-mdx/config"));
const { evaluate } = await import(pathToFileURL(fromFumadocs.resolve("@mdx-js/mdx")).href);

const base = {
  slug: "example",
  name: "example",
  package: "prisma-orm-extension-example",
  source: "community",
  level: "ga",
  tldr: "An example.",
  databases: ["postgresql"],
  author: { name: "Someone", url: "https://github.com/someone" },
};

async function render(entry: typeof base) {
  const page = await evaluate(renderTable([entry]), {
    ...runtime,
    remarkPlugins: [remarkGfm, remarkDirective],
  });
  const html = renderToStaticMarkup(createElement(page.default));
  const row = html.slice(html.indexOf("<tbody>"));
  const decode = (text: string) =>
    text
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&quot;", '"')
      .replaceAll("&#x27;", "'")
      .replaceAll("&amp;", "&");
  return {
    cells: [...row.matchAll(/<td>(.*?)<\/td>/gs)].map(([, cell]) =>
      decode(cell.replace(/<[^>]*>/g, "")),
    ),
    links: [...row.matchAll(/href="([^"]*)"/g)].map(([, href]) => decode(href)),
    tags: [...new Set([...row.matchAll(/<([a-z0-9]+)/g)].map(([, tag]) => tag))].sort(),
  };
}

const PUNCTUATION = [
  "{braces} and } or {",
  "<b>tags</b> and <Card /> and <",
  "[brackets](/page) and ![image](/a.png) and [label][name]",
  "`code` and ``more`` and `",
  "*stars* _lines_ ~~tildes~~ a | b",
  "back\\slash \\{ \\\\< \\",
  "&amp; &#123; &lt; R&D",
  ":name[label]{key=value} ::name :::name",
  "{/* extensions-catalog:end */}",
];

for (const text of PUNCTUATION) {
  test(`listing text appears as written: ${text}`, async () => {
    const { cells, links, tags } = await render({
      ...base,
      name: text,
      package: text,
      tldr: text,
      databases: [text],
      author: { name: text, url: base.author.url },
    });
    assert.deepEqual(cells, [text, text, text, text.charAt(0).toUpperCase() + text.slice(1), text]);
    assert.deepEqual(links, ["https://www.prisma.io/extensions/example", base.author.url]);
    assert.deepEqual(tags, ["a", "code", "tbody", "td", "tr"]);
  });
}

test("an address in listing text links to itself only", async () => {
  const tldr = "See https://example.com or www.example.com or me@example.com now";
  const { cells, links } = await render({ ...base, tldr });
  assert.equal(cells[1], tldr);
  assert.deepEqual(links.slice(1, -1), [
    "https://example.com",
    "http://www.example.com",
    "mailto:me@example.com",
  ]);
});

test("line breaks in listing text become spaces", async () => {
  const text = "one\n\ntwo\r\n| three |\u2028four";
  const { cells } = await render({ ...base, name: text, package: text, tldr: text });
  assert.deepEqual(cells.slice(0, 3), Array(3).fill("one two | three | four"));
});

test("addresses are encoded, and only http(s) ones become links", async () => {
  const authorLink = async (url: string) =>
    (await render({ ...base, author: { name: "Someone", url } })).links[1];
  assert.equal(
    await authorLink("https://example.com/a?x=)b{c}<d>|`e` [f]&amp;g"),
    "https://example.com/a?x=%29b%7Bc%7D%3Cd%3E%7C%60e%60%20%5Bf%5D&amp;g",
  );
  assert.equal(await authorLink("https://example.com/a?b=1&c=2"), "https://example.com/a?b=1&c=2");
  for (const url of ["javascript:x", "data:text/plain,x", "//example.com", "nothing"]) {
    assert.equal(await authorLink(url), undefined, url);
  }
  const { links } = await render({ ...base, slug: "a/../b?c)" });
  assert.equal(links[0], "https://www.prisma.io/extensions/a%2F..%2Fb%3Fc%29");
});
