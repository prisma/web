import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import type { Image, Root } from "mdast";
import remarkDarkImage from "./remark-dark-image";

const publicDir = mkdtempSync(join(tmpdir(), "remark-dark-image-"));
mkdirSync(join(publicDir, "img"));
for (const file of ["view.png", "view-dark.png", "plain.png", "two words-dark.png"]) {
  writeFileSync(join(publicDir, "img", file), "");
}
after(() => rmSync(publicDir, { recursive: true, force: true }));

function darkSrcFor(url: string) {
  const image: Image = { type: "image", url, alt: "A screenshot" };
  const tree: Root = { type: "root", children: [{ type: "paragraph", children: [image] }] };
  remarkDarkImage({ publicDir })(tree);
  assert.equal(image.url, url);
  return image.data?.hProperties?.dataDarkSrc;
}

test("pairs an image with the dark file next to it", () => {
  assert.equal(darkSrcFor("/img/view.png"), "/img/view-dark.png");
});

test("finds a dark file whose URL is percent-encoded", () => {
  assert.equal(darkSrcFor("/img/two%20words.png"), "/img/two%20words-dark.png");
});

test("leaves an image without a dark file alone", () => {
  assert.equal(darkSrcFor("/img/plain.png"), undefined);
});

test("leaves external and extensionless URLs alone", () => {
  assert.equal(darkSrcFor("https://example.com/img/view.png"), undefined);
  assert.equal(darkSrcFor("/img/view"), undefined);
});

test("does not throw on a malformed percent sequence", () => {
  assert.equal(darkSrcFor("/img/100%.png"), undefined);
});
