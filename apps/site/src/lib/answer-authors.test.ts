import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { getAnswerAuthorImage } from "./answer-authors";

const siteRoot = join(import.meta.dirname, "..", "..");
const answersDir = join(siteRoot, "content", "answers");

function guideAuthors(): Set<string> {
  const authors = new Set<string>();
  for (const product of readdirSync(answersDir, { withFileTypes: true })) {
    if (!product.isDirectory()) continue;
    for (const file of readdirSync(join(answersDir, product.name))) {
      if (!file.endsWith(".mdx")) continue;
      const source = readFileSync(join(answersDir, product.name, file), "utf8");
      const match = source.match(/^author:\s*"(.+)"$/m);
      if (match) authors.add(match[1]);
    }
  }
  return authors;
}

test("every guide author has a byline photo that exists in public/", () => {
  const authors = guideAuthors();
  assert.ok(authors.size > 0);
  for (const author of authors) {
    const src = getAnswerAuthorImage(author);
    assert.ok(src, `${author} has no photo in src/lib/answer-authors.ts`);
    assert.ok(existsSync(join(siteRoot, "public", src)), `${src} is missing from public/`);
  }
});

test("an unknown author has no photo", () => {
  assert.equal(getAnswerAuthorImage("Nobody Here"), null);
});
