import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { TerminalOutput } from "./index";
import { stripAnsi } from "./ansi";
import { captures } from "./captures";

test("the rendered text is the capture's text, line for line, so copying it keeps the lines", () => {
  const html = renderToStaticMarkup(<TerminalOutput capture="migration-graph-worked-example" />);
  const code = /<code>([\s\S]*)<\/code>/.exec(html)?.[1] ?? "";
  const text = code
    .replace(/<[^>]+>/g, "")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
  assert.equal(text, stripAnsi(captures["migration-graph-worked-example"]));
});
