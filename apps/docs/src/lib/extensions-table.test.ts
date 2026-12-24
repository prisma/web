import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { remarkGfm } from "fumadocs-core/mdx-plugins";
import { isValidElement, type ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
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

type Found = { cells: string[]; links: string[]; tags: Set<string> };

/** The text of a rendered tree, noting its cells, links and elements on the way. */
function read(node: ReactNode, found: Found): string {
  if (Array.isArray(node)) return node.map((child) => read(child, found)).join("");
  if (!isValidElement<{ children?: ReactNode; href?: string }>(node)) {
    return typeof node === "string" ? node : "";
  }
  if (typeof node.type === "function") {
    return read((node.type as (props: object) => ReactNode)(node.props), found);
  }
  if (typeof node.type === "string") found.tags.add(node.type);
  if (node.props.href !== undefined) found.links.push(node.props.href);
  const text = read(node.props.children, found);
  if (node.type === "td") found.cells.push(text);
  return text;
}

async function render(entry: typeof base) {
  const page = await evaluate(renderTable([entry]), {
    ...runtime,
    remarkPlugins: [remarkGfm, remarkDirective],
  });
  const found: Found = { cells: [], links: [], tags: new Set() };
  read(page.default({}), found);
  return found;
}

const PUNCTUATION = [
  "{braces} and } or {",
  "<b>tags</b> and <Card /> and <",
  "[brackets](/page) and ![image](/a.png) and [label][name]",
  "`code` and ``more`` and `",
  "*stars* _lines_ ~~tildes~~ a | b",
  "a\\|b a\\\\|{c}",
  "back\\slash \\{ \\\\< \\",
  "&amp; &#123; &lt; R&D",
  ":name[label]{key=value} ::name :::name",
  "3:1 1:1 a:é :é :-) a: b ends:",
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
    assert.deepEqual([...tags].sort(), ["a", "table", "tbody", "td", "th", "thead", "tr"]);
  });
}

test("a package name is shown as code", async () => {
  const { cells, tags } = await render({ ...base, package: "@scope/my_pkg.name~1" });
  assert.equal(cells[2], "@scope/my_pkg.name~1");
  assert.ok(tags.has("code"));
});

test("a module of a shared package is shown with its package", async () => {
  const entry = { ...base, package: "@prisma/orm-postgres-contrib", module: "pg_trgm" };
  assert.equal((await render(entry)).cells[2], "@prisma/orm-postgres-contrib/pg_trgm");
});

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

test("text around an address appears as written, and its port stays in the link", async () => {
  for (const tldr of [
    "www.example.com<a>",
    "https://example.com<b>x</b>",
    "me@example.com<i",
    "www.example.com{x} and https://example.com*",
    "See https://example.com:3000/x for 3:1",
  ]) {
    const { cells, tags } = await render({ ...base, tldr });
    assert.equal(cells[1], tldr);
    assert.ok(!tags.has("b") && !tags.has("i"));
  }
  const { links } = await render({ ...base, tldr: "See https://example.com:3000/x for 3:1" });
  assert.equal(links[1], "https://example.com:3000/x");
  const beforeTag = await render({ ...base, tldr: "https://example.com<a> and more" });
  assert.equal(beforeTag.links[1], "https://example.com%3Ca");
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
