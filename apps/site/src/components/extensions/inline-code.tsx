import { cn } from "@/lib/utils";
import { MONO } from "./mono";

/**
 * An extension's description as its page shows it: plain text, with
 * backticked spans as <code>. Shared by the extension page and the submit
 * form's page preview, so the preview shows the paragraph exactly as listed.
 */
export function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={index} className={cn("rounded bg-black/[0.06] px-1 text-[0.9em]", MONO)}>
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}
