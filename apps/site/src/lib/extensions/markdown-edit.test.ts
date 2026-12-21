import assert from "node:assert/strict";
import test from "node:test";
import { continueList, insertLink, toggleLines, toggleWrap, type Edit } from "./markdown-edit";

/** Writes a field state with the selection marked by [ and ], e.g. "a [b] c". */
const field = (marked: string): Edit => {
  const start = marked.indexOf("[");
  const end = marked.indexOf("]") - 1;
  return { text: marked.replace("[", "").replace("]", ""), start, end };
};
const show = ({ text, start, end }: Edit) =>
  `${text.slice(0, start)}[${text.slice(start, end)}]${text.slice(end)}`;

test("bold wraps the selection, and unwraps it on a second press", () => {
  const once = toggleWrap(field("make [this] bold"), "**", "bold text");
  assert.equal(show(once), "make **[this]** bold");
  assert.equal(show(toggleWrap(once, "**", "bold text")), "make [this] bold");
});

test("with nothing selected, wrapping inserts a placeholder to type over", () => {
  assert.equal(show(toggleWrap(field("Use []"), "`", "code")), "Use `[code]`");
});

test("a link selects the address, or the link text when nothing was selected", () => {
  assert.equal(show(insertLink(field("See [the docs]."))), "See [the docs]([https://]).");
  assert.equal(show(insertLink(field("See []."))), "See [[link text]](https://).");
});

test("lists and subheadings apply to every selected line and toggle off", () => {
  const listed = toggleLines(field("[One\nTwo]"), "bullet");
  assert.equal(listed.text, "- One\n- Two");
  assert.equal(toggleLines(listed, "bullet").text, "One\nTwo");
  assert.equal(toggleLines(field("[One\nTwo]"), "number").text, "1. One\n2. Two");
  assert.equal(toggleLines(listed, "number").text, "1. One\n2. Two");
  assert.equal(show(toggleLines(field("Intro\nWhy[]"), "heading")), "Intro\n### Why[]");
});

test("Enter continues a list, counts up, and ends it on an empty item", () => {
  assert.equal(show(continueList(field("- One[]")) as Edit), "- One\n- []");
  assert.equal(show(continueList(field("1. One[]")) as Edit), "1. One\n2. []");
  assert.equal(show(continueList(field("- One\n- []")) as Edit), "- One\n\n[]");
  assert.equal(continueList(field("Plain text[]")), null);
});

test("edits at the very start of the text, and selections ending at a line break", () => {
  assert.equal(toggleLines(field("[]\nOne"), "bullet").text, "- \nOne");
  assert.equal(toggleLines(field("[One\n]Two"), "bullet").text, "- One\nTwo");
});

test("Enter before an item's text continues the list instead of ending it", () => {
  assert.equal(show(continueList(field("- []One")) as Edit), "- \n- []One");
});
