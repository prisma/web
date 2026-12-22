import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { CodeToken } from "./highlight";

/** One highlighted token, in the colour of the active theme. */
export function CodeTokenText({ token }: { token: CodeToken }) {
  return (
    <span
      className={cn(
        token.light && "text-(--token-light) dark:text-(--token-dark)",
        token.italic && "italic",
      )}
      style={{ "--token-light": token.light, "--token-dark": token.dark } as CSSProperties}
    >
      {token.content}
    </span>
  );
}
