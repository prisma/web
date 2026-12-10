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
 * letters and whitespace next to emphasis), and the docs sources hold none of
 * these references as literal text, in prose or in code (enforced by
 * `llm-character-references.test.ts`). So every one of them in the output is
 * this artifact, wherever it sits, and decoding gives the Markdown the source
 * MDX has. Telling code from prose here would need a Markdown parser, and the
 * stray references themselves break code spans and links, so the decode does
 * not try to.
 */
export const STRAY_PUNCTUATION_REFERENCE = /&#x(2A|5F|60|29|5D|7E);/gi;

export function decodeStrayPunctuationReferences(markdown: string) {
  return markdown.replace(STRAY_PUNCTUATION_REFERENCE, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  );
}
