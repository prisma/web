import assert from "node:assert/strict";
import test from "node:test";
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  STRAY_PUNCTUATION_REFERENCE,
  decodeStrayPunctuationReferences,
} from "./llm-character-references";

const CONTENT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../content/docs",
);

// Inputs are what fumadocs' processed-Markdown stringifier returns for the
// MDX in each test name.
test("strong after text in a paragraph keeps its ** delimiter", () => {
  const output = decodeStrayPunctuationReferences("Text. &#x2A;*Bold:** more\n");
  assert.equal(output, "Text. **Bold:** more\n");
  assert.doesNotMatch(output, /&#x2A;/);
});

test("strong wrapping a link keeps its ** delimiter", () => {
  assert.equal(
    decodeStrayPunctuationReferences(
      "Use the &#x2A;*[Console](https://pris.ly/pdp)** to view and manage projects.",
    ),
    "Use the **[Console](https://pris.ly/pdp)** to view and manage projects.",
  );
});

test("emphasis and strong at the start of a paragraph are left as they are", () => {
  assert.equal(
    decodeStrayPunctuationReferences("**Start** of paragraph."),
    "**Start** of paragraph.",
  );
  assert.equal(
    decodeStrayPunctuationReferences("*em* start and *em2* mid."),
    "*em* start and *em2* mid.",
  );
});

test("code span, link and emphasis closers are restored", () => {
  assert.equal(
    decodeStrayPunctuationReferences(
      "| Authorize in Browser | `true&#x60; &#x2A;(checked)* |\n" +
        "1. Open [ChatGPT Plugins](https://chatgpt.com/plugins&#x29; and select the &#x2A;*+** button.\n" +
        "- **Description*&#x2A;: Brief description &#x2A;(Optional)*\n" +
        "`runtime()&#x60; returns a &#x2A;*`Promise<MongoRuntime>`**: you must `await` it.",
    ),
    "| Authorize in Browser | `true` *(checked)* |\n" +
      "1. Open [ChatGPT Plugins](https://chatgpt.com/plugins) and select the **+** button.\n" +
      "- **Description**: Brief description *(Optional)*\n" +
      "`runtime()` returns a **`Promise<MongoRuntime>`**: you must `await` it.",
  );
});

test("every decoded reference maps to its delimiter", () => {
  assert.equal(
    decodeStrayPunctuationReferences("&#x2A; &#x5F; &#x60; &#x29; &#x5D; &#x7E; &#x2a;"),
    "* _ ` ) ] ~ *",
  );
});

test("references the serializer writes on purpose are kept", () => {
  // Quotes inside a JSX attribute value, and whitespace next to emphasis.
  const markdown = 'style="{ display: &#x22;inline-flex&#x22; }" and **&#x20;a**';
  assert.equal(decodeStrayPunctuationReferences(markdown), markdown);
});

// The decode runs on prose and code alike, which is only right while no docs
// page writes one of these references as literal text. If a page needs one
// (say, an HTML entities example), the decode has to learn to skip code first.
test("docs sources hold no literal reference the decode would change", () => {
  const hits = globSync("**/*.mdx", { cwd: CONTENT_ROOT })
    .sort()
    .filter((file) =>
      new RegExp(STRAY_PUNCTUATION_REFERENCE.source, "i").test(
        readFileSync(path.join(CONTENT_ROOT, file), "utf8"),
      ),
    );
  assert.deepEqual(hits, []);
});
