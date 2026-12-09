import assert from "node:assert/strict";
import test from "node:test";
import { decodeStrayPunctuationReferences } from "./llm-character-references";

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
        "- **Description*&#x2A;: Brief description &#x2A;(Optional)*",
    ),
    "| Authorize in Browser | `true` *(checked)* |\n" +
      "1. Open [ChatGPT Plugins](https://chatgpt.com/plugins) and select the **+** button.\n" +
      "- **Description**: Brief description *(Optional)*",
  );
});

test("references inside fenced code stay as written", () => {
  const markdown = [
    "Before &#x2A;*bold**",
    "```html",
    "<p>&#x2A; star</p>",
    "```",
    "~~~~",
    "&#x60; tick",
    "~~~~",
    "After &#x2A;*bold**",
  ].join("\n");

  assert.equal(
    decodeStrayPunctuationReferences(markdown),
    [
      "Before **bold**",
      "```html",
      "<p>&#x2A; star</p>",
      "```",
      "~~~~",
      "&#x60; tick",
      "~~~~",
      "After **bold**",
    ].join("\n"),
  );
});

test("references the serializer writes on purpose are kept", () => {
  // Quotes inside a JSX attribute value, and whitespace next to emphasis.
  const markdown = 'style="{ display: &#x22;inline-flex&#x22; }" and **&#x20;a**';
  assert.equal(decodeStrayPunctuationReferences(markdown), markdown);
});

test("every decoded reference maps to its delimiter", () => {
  assert.equal(
    decodeStrayPunctuationReferences("&#x2A; &#x5F; &#x60; &#x29; &#x5D; &#x7E; &#x2a;"),
    "* _ ` ) ] ~ *",
  );
});

test("references inside a fenced block in a blockquote stay as written", () => {
  const markdown = [
    "> Note &#x2A;*bold**",
    "> ```html",
    "> <p>&#x2A;</p>",
    "> ```",
    "> After &#x2A;*bold**",
  ].join("\n");
  assert.equal(
    decodeStrayPunctuationReferences(markdown),
    ["> Note **bold**", "> ```html", "> <p>&#x2A;</p>", "> ```", "> After **bold**"].join("\n"),
  );
});

test("references inside a complete code span stay as written", () => {
  assert.equal(
    decodeStrayPunctuationReferences("Write `&#x2A;` for a star, then &#x2A;*bold**."),
    "Write `&#x2A;` for a star, then **bold**.",
  );
  // The closing backtick itself is restored first, so the span after it is
  // still recognised.
  assert.equal(
    decodeStrayPunctuationReferences(
      "`runtime()&#x60; returns a &#x2A;*`Promise<MongoRuntime>`**: you must `await` it.",
    ),
    "`runtime()` returns a **`Promise<MongoRuntime>`**: you must `await` it.",
  );
});
