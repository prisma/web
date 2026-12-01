import type { ShikiTransformer } from "shiki";

type Element = Parameters<NonNullable<ShikiTransformer["span"]>>[0];
type ElementContent = Element["children"][number];

/**
 * Box-drawing characters in code blocks (file trees, `prisma migration graph`
 * and other CLI output) as their own cells.
 *
 * The code font has none of these characters, so the browser takes them from a
 * fallback font, which draws them wider than the other characters: the columns
 * of a tree drift apart, and the line height leaves gaps between rows. Each
 * character `styles/box-drawing.css` can draw becomes a `box-glyph` span, drawn
 * as lines exactly one character wide and one line tall. The character stays
 * in the text, so copying and screen readers are unaffected.
 */
const BOX_DRAWING = /[│─├┤└┘┌┐┬┴┼╭╮╯╰]/u;

export function isBoxDrawing(char: string): boolean {
  return BOX_DRAWING.test(char);
}

function boxGlyph(char: string): Element {
  return {
    type: "element",
    tagName: "span",
    properties: { className: ["box-glyph"], dataGlyph: char },
    children: [{ type: "text", value: char }],
  };
}

function splitBoxDrawing(text: string): ElementContent[] {
  const parts: ElementContent[] = [];
  let run = "";
  for (const char of text) {
    if (BOX_DRAWING.test(char)) {
      if (run) parts.push({ type: "text", value: run });
      run = "";
      parts.push(boxGlyph(char));
    } else {
      run += char;
    }
  }
  if (run) parts.push({ type: "text", value: run });
  return parts;
}

export function transformerBoxDrawing(): ShikiTransformer {
  return {
    name: "prisma:box-drawing",
    span(node) {
      node.children = node.children.flatMap((child) =>
        child.type === "text" && BOX_DRAWING.test(child.value)
          ? splitBoxDrawing(child.value)
          : [child],
      );
    },
  };
}
