import type { CSSProperties } from "react";
import type { CodeToken } from "./highlight";

/**
 * Goes on the element around the tokens and picks the colour of the active
 * theme. It matches spans with a style, so line numbers keep their own colour.
 */
export const TOKEN_COLOURS = "[&_span[style]]:text-(--l) dark:[&_span[style]]:text-(--d)";

/** One highlighted token, carrying its light and dark colour for TOKEN_COLOURS. */
export function CodeTokenText({ token }: { token: CodeToken }) {
  return (
    <span
      className={token.italic ? "italic" : undefined}
      style={token.light ? ({ "--l": token.light, "--d": token.dark } as CSSProperties) : undefined}
    >
      {token.content}
    </span>
  );
}
