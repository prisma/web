import assert from "node:assert/strict";
import test from "node:test";
import { type ReactElement, type ReactNode, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getMDXComponents } from "./mdx-components";

/**
 * The reference pages repeat these elements hundreds of times, so markup added
 * to one of them adds up to hundreds of kilobytes of HTML.
 */
const components = getMDXComponents() as Record<
  string,
  (props: Record<string, unknown>) => ReactElement<Record<string, unknown>>
>;
const ICON = '<svg viewBox="0 0 24 24"></svg>';

test("a code block carries its language icon only when it has a title to show it by", () => {
  assert.equal(components.pre({ icon: ICON, children: "x" }).props.icon, undefined);
  assert.equal(components.pre({ icon: ICON, title: "a.ts", children: "x" }).props.icon, ICON);
});

test("a heading links to itself, with a labelled copy button that repeats no styles or SVG", () => {
  const html = renderToStaticMarkup(components.h2({ id: "usage", children: "Usage" }));
  assert.match(html, /^<h2 id="usage" class="[^"]+"><a data-card="" href="#usage">Usage<\/a>/);
  assert.match(html, /<button [^>]*aria-label="Copy Anchor Link"[^>]*><\/button><\/h2>$/);
  assert.doesNotMatch(html, /<svg/);
  assert.ok(html.length < 200, `${html.length} characters of markup`);
});

test("a heading without an id has no link", () => {
  assert.equal(renderToStaticMarkup(components.h3({ children: "Usage" })), "<h3>Usage</h3>");
});

test("a code block has a labelled copy button that repeats no styles or SVG", () => {
  const block = (props: object) =>
    renderToStaticMarkup(components.pre({ children: h("code", null, "x"), ...props }));
  const [button] = block({}).match(/<div class="code-copy-corner">.*?<\/div>/) ?? [];
  assert.equal(
    button,
    '<div class="code-copy-corner"><button type="button" aria-label="Copy Text" class="code-copy"></button></div>',
  );
  assert.match(block({ title: "a.ts" }), /<figcaption[^>]*>a\.ts<\/figcaption>.*class="code-copy"/);
  assert.doesNotMatch(block({ allowCopy: false }), /<button/);
});

/** Bytes of the element tree that would be sent as page data, roughly as React writes it. */
const sentSize = (node: ReactNode) => JSON.stringify(node).length;

const span = (className: string, ...children: ReactNode[]) => h("span", { className }, ...children);

test("a code block's tokens are sent as one string and render the same markup", () => {
  const lines = [
    span("line", span("ka", "const"), span("kb", " x "), span("ka", "=")),
    "\n",
    span("line"),
    "\n",
    span("line highlighted", "plain ", span("kb", 'a < "b"')),
  ];
  const code = h("code", null, ...lines);
  const pre = components.pre({ children: code }).props.children as ReactElement<{
    children: ReactElement;
  }>;
  assert.equal(renderToStaticMarkup(pre.props.children), renderToStaticMarkup(code));
  assert.ok(sentSize(pre.props.children) < sentSize(code) / 2);
});

test("text and inline code are sent as strings and render the same markup", () => {
  const link = h("a", { href: "/x" }, "link");
  const children = [
    "Use ",
    h("code", null, "where"),
    " or ",
    h("code", null, "a < b"),
    ", see ",
    link,
    " and ",
    h("code", null, "x"),
  ];
  for (const tag of ["p", "li", "td"]) {
    const original = h(tag, { id: "i" }, ...children);
    const packed = components[tag]({ id: "i", children });
    assert.equal(renderToStaticMarkup(packed), renderToStaticMarkup(original));
    assert.ok(sentSize(packed) < sentSize(original), tag);
  }
});

test("table rows and cells carry no repeated utility classes", () => {
  assert.equal(components.tr, undefined);
  assert.equal(renderToStaticMarkup(components.td({ children: "x" })), "<td>x</td>");
  assert.equal(
    renderToStaticMarkup(components.th({ children: "x" })),
    '<th class="type-text-sm-strong">x</th>',
  );
  assert.match(renderToStaticMarkup(components.table({})), /<table class="[^"]*docs-table"/);
});
