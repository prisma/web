import assert from "node:assert/strict";
import test from "node:test";
import type { ReactElement } from "react";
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
  assert.ok(html.length < 300, `${html.length} characters of markup`);
});

test("a heading without an id has no link", () => {
  assert.equal(renderToStaticMarkup(components.h3({ children: "Usage" })), "<h3>Usage</h3>");
});
