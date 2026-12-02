import type { ShikiTransformer } from "shiki";

type Element = Parameters<NonNullable<ShikiTransformer["code"]>>[0];
type ElementContent = Element["children"][number];

/**
 * Box-drawing characters and the CLI's symbols in code blocks (file trees,
 * `prisma migration graph` and other CLI output) as cells one character wide.
 *
 * The code font has none of the box-drawing characters and draws some of the
 * symbols at another width, so the browser's fallback fonts push the columns
 * of a tree or a graph apart, and the line height leaves gaps between rows.
 * Each box-drawing character `styles/box-drawing.css` can draw becomes a
 * `box-glyph` span, drawn as lines one character wide and one line tall, and
 * each symbol becomes a `fixed-glyph` span exactly one character wide. The
 * characters stay in the text, so copying and screen readers are unaffected.
 *
 * It runs after the other transformers, because the notation transformers
 * (line highlight, word highlight, diff, focus) read a token's text as one
 * piece.
 */
const BOX_DRAWING = "│─├┤└┘┌┐┬┴┼╭╮╯╰┃━┣┫┗┛┏┓┳┻╋";
const SYMBOLS = "○◂↑↓→∅⟲✓⧗⊘";
const ANY = new RegExp(`[${BOX_DRAWING}${SYMBOLS}]`, "u");

export function glyphClass(char: string): "box-glyph" | "fixed-glyph" | undefined {
  if (char === "") return undefined;
  if (BOX_DRAWING.includes(char)) return "box-glyph";
  if (SYMBOLS.includes(char)) return "fixed-glyph";
  return undefined;
}

function cell(char: string, className: "box-glyph" | "fixed-glyph"): Element {
  return {
    type: "element",
    tagName: "span",
    properties:
      className === "box-glyph"
        ? { className: [className], dataGlyph: char }
        : { className: [className] },
    children: [{ type: "text", value: char }],
  };
}

function splitGlyphs(text: string): ElementContent[] {
  const parts: ElementContent[] = [];
  let run = "";
  for (const char of text) {
    const className = glyphClass(char);
    if (className) {
      if (run) parts.push({ type: "text", value: run });
      run = "";
      parts.push(cell(char, className));
    } else {
      run += char;
    }
  }
  if (run) parts.push({ type: "text", value: run });
  return parts;
}

function visit(node: Element) {
  node.children = node.children.flatMap((child) => {
    if (child.type === "text") return ANY.test(child.value) ? splitGlyphs(child.value) : [child];
    if (child.type === "element") visit(child);
    return [child];
  });
}

export function transformerBoxDrawing(): ShikiTransformer {
  return {
    name: "prisma:box-drawing",
    enforce: "post",
    code(node) {
      visit(node);
    },
  };
}
