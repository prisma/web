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
 * text is itself escaped, so outside code these references are always
 * this artifact. Decoding them gives the Markdown the source MDX has.
 */
const STRAY_PUNCTUATION_REFERENCE = /&#x(2A|5F|60|29|5D|7E);/gi;
const STRAY_BACKTICK_REFERENCE = /&#x60;/gi;

// A fence may sit inside a blockquote ("> ```"), so allow a `>` prefix.
const FENCE_LINE = /^[ \t>]*(`{3,}|~{3,})(.*)$/;

// A complete code span: a backtick run, content, and the same run again.
const CODE_SPAN = /(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g;

function decodeReference(_: string, hex: string) {
  return String.fromCharCode(Number.parseInt(hex, 16));
}

function decodeLine(line: string) {
  // The artifact can hit a code span's closing backtick, so restore those
  // first: only then do complete code spans show where literal code starts.
  // The docs sources hold no literal `&#x60;`, so this cannot eat a real one.
  const withSpans = line.replace(STRAY_BACKTICK_REFERENCE, "`");

  // Inside a complete code span the serializer keeps text verbatim, so a
  // reference there is part of the example and stays as written.
  let result = "";
  let last = 0;
  for (const match of withSpans.matchAll(CODE_SPAN)) {
    result += withSpans
      .slice(last, match.index)
      .replace(STRAY_PUNCTUATION_REFERENCE, decodeReference);
    result += match[0];
    last = match.index + match[0].length;
  }
  return result + withSpans.slice(last).replace(STRAY_PUNCTUATION_REFERENCE, decodeReference);
}

export function decodeStrayPunctuationReferences(markdown: string) {
  if (!markdown.includes("&#x")) return markdown;

  // Fenced code is copied verbatim by the serializer, so a reference there is
  // part of the example and stays as written.
  let fence: string | undefined;
  return markdown
    .split("\n")
    .map((line) => {
      const match = line.match(FENCE_LINE);
      const marker = match?.[1];
      if (fence) {
        if (
          marker &&
          marker[0] === fence[0] &&
          marker.length >= fence.length &&
          /^[ \t>]*$/.test(match?.[2] ?? "")
        ) {
          fence = undefined;
        }
        return line;
      }
      // A backtick fence's info string cannot contain a backtick.
      if (marker && !(marker[0] === "`" && match?.[2]?.includes("`"))) {
        fence = marker;
        return line;
      }
      return decodeLine(line);
    })
    .join("\n");
}
