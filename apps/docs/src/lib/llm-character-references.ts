/**
 * Undoes stray character references in the processed Markdown that fumadocs
 * builds for agents (`getText("processed")`).
 *
 * fumadocs' stringifier wraps every mdast-util-to-markdown handler and the
 * wrapper drops the handler's `peek`. When a paragraph has emphasis or strong
 * after other text, the serializer then runs the full handler just to look at
 * the next node's first character, and the flanking info that run leaves
 * behind is applied to the wrong neighbours. The result is a delimiter written
 * as a numeric reference:
 *
 * - `Text. **Bold:** more` becomes `Text. &#x2A;*Bold:** more`
 * - `` `code` *(note)* `` becomes `` `code&#x60; &#x2A;(note)* ``
 * - `[link](url) **+**` becomes `[link](url&#x29; &#x2A;*+**`
 *
 * mdast-util-to-markdown never encodes ASCII punctuation on purpose (only
 * letters and whitespace next to emphasis), and a literal `&#x2A;` in source
 * text is itself escaped, so outside fenced code these references are always
 * this artifact. Decoding them gives the Markdown the source MDX has.
 */
const STRAY_PUNCTUATION_REFERENCE = /&#x(2A|5F|60|29|5D|7E);/gi;

const FENCE_OPEN = /^[ \t]*(`{3,}|~{3,})/;

function decodeLine(line: string) {
  return line.replace(STRAY_PUNCTUATION_REFERENCE, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  );
}

export function decodeStrayPunctuationReferences(markdown: string) {
  if (!markdown.includes("&#x")) return markdown;

  // Fenced code is copied verbatim by the serializer, so a reference there is
  // part of the example and stays as written.
  let fence: string | undefined;
  return markdown
    .split("\n")
    .map((line) => {
      const marker = line.match(FENCE_OPEN)?.[1];
      if (fence) {
        if (
          marker &&
          marker[0] === fence[0] &&
          marker.length >= fence.length &&
          line.trim() === marker
        ) {
          fence = undefined;
        }
        return line;
      }
      if (marker) {
        fence = marker;
        return line;
      }
      return decodeLine(line);
    })
    .join("\n");
}
