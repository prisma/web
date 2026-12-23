import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Reveal } from "./reveal";

test("with reduced motion, CSS shows what the server sends hidden", () => {
  const html = renderToStaticMarkup(<Reveal className="grid">text</Reveal>);
  assert.match(html, /style="opacity:0;transform:/);
  assert.match(html, /class="grid [^"]*motion-reduce:opacity-100!/);
  assert.match(html, /motion-reduce:transform-none!/);
});
