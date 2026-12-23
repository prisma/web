import assert from "node:assert/strict";
import test from "node:test";
import { type ReactNode, createElement as h } from "react";
// @ts-expect-error Node's TypeScript test runner requires the explicit extension.
import { MARK, packInline, packLines } from "./packed-markup.ts";

const span = (className: string, ...children: ReactNode[]) => h("span", { className }, ...children);
const code = (text: string) => h("code", null, text);

test("packs each class once and one letter per token", () => {
  assert.deepEqual(
    packLines([span("line", span("a1", "let"), span("b2", " x")), "\n", span("line", "y")]),
    { classes: "line,a1,b2", code: "a¦blet¦c x\na¦-y" },
  );
});

test("leaves code blocks it cannot express as they are", () => {
  const line = (...children: ReactNode[]) => [span("line", ...children)];
  const cases: Record<string, ReactNode> = {
    "no lines": [],
    "the separator in the text": line(span("a1", `x ${MARK} y`)),
    "nested tokens": line(span("a1", span("b2", "x"))),
    "an attribute besides the class": line(
      h("span", { className: "box-glyph", "data-glyph": "│" }, "│"),
    ),
    "a token without a class": line(h("span", null, "x")),
    "an empty token": line(span("a1", "")),
    "a newline inside a token": line(span("a1", "x\ny")),
    "another element": line(h("a", { className: "a1" }, "x")),
    "adjacent text": line("x", "y"),
    "lines without a newline between them": [span("line", "x"), span("line", "y")],
    "more classes than letters": line(
      ...Array.from({ length: 60 }, (_, index) => span(`c${index}`, "x")),
    ),
  };
  for (const [name, children] of Object.entries(cases)) {
    assert.equal(packLines(children), null, name);
  }
});

test("packs runs of text and inline code around other elements", () => {
  const link = h("a", { href: "/x" }, "link");
  assert.deepEqual(packInline(["a ", code("b"), " c ", code("d"), link, "e"]), [
    { packed: "a ¦b¦ c ¦d¦" },
    { node: link },
    { node: "e" },
  ]);
});

test("leaves inline content it cannot shorten or express as it is", () => {
  assert.equal(packInline("text"), null);
  assert.equal(packInline(["a ", code("b")]), null);
  assert.equal(packInline([code(`a${MARK}`), code("b")]), null);
  assert.equal(packInline([h("code", { id: "x" }, "a"), code("b")]), null);
});
