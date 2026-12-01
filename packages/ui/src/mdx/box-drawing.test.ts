import assert from "node:assert/strict";
import test from "node:test";
import { codeToHtml } from "shiki";
import { transformerBoxDrawing } from "./box-drawing";
import { rehypeCodeOptions } from "./rehype-code-options";

const text = (html: string) => html.replace(/<[^>]+>/g, "");

test("box-drawing characters and CLI symbols become cells; other text stays as it was", async () => {
  const source = "├── app/\n│   └── ═ page.tsx\n┃ ┗ Layout/\n○ │↑ ∅ → 4437973";
  const html = await codeToHtml(source, {
    lang: "text",
    theme: "github-light",
    transformers: [transformerBoxDrawing()],
  });
  const boxes = [...html.matchAll(/<span class="box-glyph" data-glyph="(.)">\1<\/span>/gu)].map(
    (match) => match[1],
  );
  const symbols = [...html.matchAll(/<span class="fixed-glyph">(.)<\/span>/gu)].map(
    (match) => match[1],
  );
  assert.deepEqual(boxes, ["├", "─", "─", "│", "└", "─", "─", "┃", "┗", "│"]);
  assert.deepEqual(symbols, ["○", "↑", "∅", "→"]);
  assert.equal(text(html), source);
});

test("the docs pipeline's notation comments still work on lines with box-drawing characters", async () => {
  const html = await codeToHtml(
    'const a = 1 // └ note [!code highlight]\nconst b = "tree ├── b" // [!code word:tree]\nconst c = "├" // [!code ++]',
    {
      lang: "ts",
      theme: "github-light",
      transformers: rehypeCodeOptions.transformers,
    },
  );
  assert.match(html, /class="line highlighted"/);
  assert.match(html, /class="highlighted-word"/);
  assert.match(html, /class="line diff add"/);
  assert.doesNotMatch(html, /\[!code/);
  assert.match(text(html), /"tree ├── b"/);
});
