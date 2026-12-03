import assert from "node:assert/strict";
import test from "node:test";
import { isValidElement, type ReactNode } from "react";
import { TerminalOutput } from "./index";
import { stripAnsi } from "./ansi";
import { captures } from "./captures";

function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return text(node.props.children);
  return "";
}

test("the rendered text is the capture's text, line for line, so copying it keeps the lines", () => {
  assert.equal(
    text(TerminalOutput({ capture: "migration-graph-worked-example" })),
    stripAnsi(captures["migration-graph-worked-example"]),
  );
});
