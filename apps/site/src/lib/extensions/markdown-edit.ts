/**
 * The edits behind the description field's Markdown toolbar and shortcuts.
 * Each takes the field's text and selection and returns the new text and the
 * selection to restore, so the field always holds plain Markdown.
 */
export type Edit = { text: string; start: number; end: number };

/** Where the line holding `position` starts. lastIndexOf would clamp -1 to 0, so 0 is its own case. */
function lineStartOf(text: string, position: number): number {
  return position === 0 ? 0 : text.lastIndexOf("\n", position - 1) + 1;
}

/** Where the line holding `position` ends, before its newline. */
function lineEndOf(text: string, position: number): number {
  const at = text.indexOf("\n", position);
  return at === -1 ? text.length : at;
}

/**
 * Wraps the selection in a marker such as `**`, or unwraps it when it is
 * already wrapped. With nothing selected it inserts the markers around a
 * placeholder and selects the placeholder, ready to type over.
 */
export function toggleWrap({ text, start, end }: Edit, marker: string, placeholder: string): Edit {
  const before = text.slice(0, start);
  const selected = text.slice(start, end);
  const after = text.slice(end);
  if (before.endsWith(marker) && after.startsWith(marker)) {
    return {
      text: before.slice(0, -marker.length) + selected + after.slice(marker.length),
      start: start - marker.length,
      end: end - marker.length,
    };
  }
  const inner = selected || placeholder;
  return {
    text: before + marker + inner + marker + after,
    start: start + marker.length,
    end: start + marker.length + inner.length,
  };
}

/**
 * Turns the selection into a link and selects the address to type over. With
 * nothing selected it inserts placeholder link text and selects that instead.
 */
export function insertLink({ text, start, end }: Edit): Edit {
  const selected = text.slice(start, end);
  const label = selected || "link text";
  const url = "https://";
  const inserted = `[${label}](${url})`;
  const next = text.slice(0, start) + inserted + text.slice(end);
  if (selected) {
    const urlStart = start + label.length + 3;
    return { text: next, start: urlStart, end: urlStart + url.length };
  }
  return { text: next, start: start + 1, end: start + 1 + label.length };
}

export type LineStyle = "bullet" | "number" | "heading";

const LINE_PREFIX: Record<LineStyle, RegExp> = {
  bullet: /^- /,
  number: /^\d+\. /,
  heading: /^### /,
};

/**
 * Starts each selected line with a list marker or a subheading, or removes it
 * when every selected line already has it. Numbered lines count up from 1.
 */
export function toggleLines({ text, start, end }: Edit, style: LineStyle): Edit {
  const lineStart = lineStartOf(text, start);
  // A selection that ends at the start of a line doesn't take in that line.
  const lineEnd = lineEndOf(text, end > start ? end - 1 : end);
  const lines = text.slice(lineStart, lineEnd).split("\n");
  const pattern = LINE_PREFIX[style];
  const remove = lines.every((line) => pattern.test(line));
  const changed = lines.map((line, index) => {
    // A line can carry another style's marker; swap it rather than stacking.
    const bare = line.replace(/^(- |\d+\. |#{1,6} )/, "");
    if (remove) return bare;
    if (style === "bullet") return `- ${bare}`;
    if (style === "number") return `${index + 1}. ${bare}`;
    return `### ${bare}`;
  });
  const block = changed.join("\n");
  const next = text.slice(0, lineStart) + block + text.slice(lineEnd);
  // With a caret on one line, keep it at the end of that line's text.
  if (start === end && lines.length === 1) {
    const caret = lineStart + block.length;
    return { text: next, start: caret, end: caret };
  }
  return { text: next, start: lineStart, end: lineStart + block.length };
}

/**
 * Enter inside a list: starts the next item, or ends the list when the
 * current item is empty. Returns null outside a list, so Enter types a
 * newline as usual.
 */
export function continueList({ text, start, end }: Edit): Edit | null {
  if (start !== end) return null;
  const lineStart = lineStartOf(text, start);
  const line = text.slice(lineStart, start);
  const match = /^(\s*)(- |\* |(\d+)\. )(.*)$/.exec(line);
  if (!match) return null;
  const [, indent, marker, number, content] = match;
  // Empty means nothing on the whole line, not only before the caret.
  const rest = text.slice(start, lineEndOf(text, start));
  if (content.trim() === "" && rest.trim() === "") {
    // An empty item ends the list: its marker becomes a blank line, which
    // Markdown needs so the next paragraph isn't read as part of the last item.
    const next = `${text.slice(0, lineStart)}\n${text.slice(start)}`;
    return { text: next, start: lineStart + 1, end: lineStart + 1 };
  }
  const nextMarker = number ? `${Number(number) + 1}. ` : marker;
  const inserted = `\n${indent}${nextMarker}`;
  const next = text.slice(0, start) + inserted + text.slice(end);
  const caret = start + inserted.length;
  return { text: next, start: caret, end: caret };
}
