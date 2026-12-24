import assert from "node:assert/strict";
import { test } from "node:test";
import type { Root } from "mdast";
import remarkLiteralColons from "./remark-literal-colons";

function valueOf(directive: object) {
  const node = { type: "textDirective", name: "id", children: [], attributes: {}, ...directive };
  const tree = { type: "root", children: [{ type: "paragraph", children: [node] }] };
  remarkLiteralColons()(tree as unknown as Root);
  return (node as { value?: string }).value;
}

test("a colon and a word are printed as they were written", () => {
  assert.equal(valueOf({}), ":id");
  assert.equal(valueOf({ name: "N", attributes: undefined }), ":N");
});

test("a real directive, with a label or attributes, is left alone", () => {
  assert.equal(valueOf({ children: [{ type: "text", value: "label" }] }), undefined);
  assert.equal(valueOf({ attributes: { class: "x" } }), undefined);
  assert.equal(valueOf({ type: "containerDirective" }), undefined);
});
