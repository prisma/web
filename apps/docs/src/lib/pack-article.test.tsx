import assert from "node:assert/strict";
import test from "node:test";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { Fragment, type ReactElement, type ReactNode, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PackedArticle } from "@/components/packed-article";
import { hasPackedArticle, packArticle } from "@/lib/pack-article";
import { getMDXComponents } from "@/mdx-components";

const components = getMDXComponents({ a: defaultMdxComponents.a }) as Record<string, any>;
const pack = (...children: ReactNode[]) =>
  packArticle(h(Fragment, null, ...children), components, (data) => <PackedArticle data={data} />);

/** An entry shaped like the error reference's: a heading, then prose. */
const entry = (id: string) => [
  h(components.h3, { id }, id),
  "\n",
  h(
    components.p,
    null,
    'Raised when "a" < b & c’s ',
    h("code", null, "contract<T>"),
    " is missing; see ",
    h(components.a, { href: "/cli/error-reference#x" }, "the ", h("code", null, "CLI"), " page"),
    " or ",
    h(components.a, { href: "https://example.com/a?b=1&c=2" }, "ADR 239"),
    ".",
  ),
  "\n",
  h("ul", null, "\n", h(components.li, null, h("strong", null, "Payload"), ": none"), "\n"),
  "\n",
];
const entries = (count: number) =>
  Array.from({ length: count }, (_, index) => entry(`CLI.CODE_${index}`)).flat();

const childrenOf = (node: ReactNode) => {
  const { children } = (node as ReactElement<{ children: ReactNode | ReactNode[] }>).props;
  return Array.isArray(children) ? children : [children];
};
const packedRuns = (node: ReactNode) =>
  childrenOf(node).filter((child) => (child as ReactElement)?.type === PackedArticle);

test("long prose is sent as one compressed string and renders the same markup", () => {
  const original = h(Fragment, null, ...entries(200));
  const packed = pack(...entries(200));
  assert.equal(childrenOf(packed).length, 1);
  assert.equal(packedRuns(packed).length, 1);
  assert.equal(renderToStaticMarkup(packed), renderToStaticMarkup(original));
  assert.ok(JSON.stringify(packed).length < JSON.stringify(original).length / 10);
});

test("elements the format cannot express stay as they were, between the packed runs", () => {
  const table = h("table", null, h("tbody", null, h("tr", null, h("td", null, "x"))));
  const relative = h(components.p, null, h(components.a, { href: "./other.mdx" }, "x"));
  const bare = h(components.p, null, h(components.a, { href: "other.mdx" }, "x"));
  const styled = h(components.p, { style: { color: "red" } }, "x");
  for (const node of [table, relative, bare, styled]) {
    const packed = pack(...entries(50), node, ...entries(50));
    assert.equal(childrenOf(packed).length, 3);
    assert.equal(childrenOf(packed)[1], node);
    assert.equal(packedRuns(packed).length, 2);
  }
});

test("short prose is left alone", () => {
  const children = entries(1);
  assert.deepEqual(childrenOf(pack(...children)), children);
});

test("only the error reference is packed", () => {
  assert.equal(hasPackedArticle("/orm/reference/error-reference"), true);
  assert.equal(hasPackedArticle("/orm/reference/orm-client"), false);
});
