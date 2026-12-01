import assert from "node:assert/strict";
import test from "node:test";
import { codeToHtml } from "shiki";
import { transformerBoxDrawing } from "./box-drawing";

test("box-drawing characters become cells, other text stays as it was", async () => {
  const html = await codeToHtml("├── app/\n│   └── ═ page.tsx", {
    lang: "text",
    theme: "github-light",
    transformers: [transformerBoxDrawing()],
  });
  const cells = [...html.matchAll(/<span class="box-glyph" data-glyph="(.)">\1<\/span>/gu)].map(
    (match) => match[1],
  );
  assert.deepEqual(cells, ["├", "─", "─", "│", "└", "─", "─"]);
  assert.match(html, /═ page\.tsx/);
  assert.equal(html.replace(/<[^>]+>/g, ""), "├── app/\n│   └── ═ page.tsx");
});
