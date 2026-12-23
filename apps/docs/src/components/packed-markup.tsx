"use client";

import { MARK, NO_CLASS, type PackedLines, classIndex } from "@/lib/packed-markup";

/** Renders the lines of a code block packed by `packLines`. */
export function PackedCode({ classes, code }: PackedLines) {
  const names = classes.split(",");
  return code.split("\n").flatMap((line, lineIndex) => {
    const [lineClass, ...tokens] = line.split(MARK);
    const element = (
      <span key={lineIndex} className={names[classIndex(lineClass)]}>
        {tokens.map((token, index) =>
          token[0] === NO_CLASS ? (
            token.slice(1)
          ) : (
            <span key={index} className={names[classIndex(token[0])]}>
              {token.slice(1)}
            </span>
          ),
        )}
      </span>
    );
    return lineIndex === 0 ? [element] : ["\n", element];
  });
}

/** Renders text and inline code packed by `packInline`. */
export function PackedInline({ text }: { text: string }) {
  return text
    .split(MARK)
    .map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part || null));
}
