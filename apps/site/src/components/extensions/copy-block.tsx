"use client";

import { useEffect, useRef } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { eclipseButton } from "./eclipse-button";
import { MONO } from "./mono";
import { useCopy } from "./use-copy";

/**
 * Text to paste somewhere else, such as a README badge's Markdown: a labelled
 * copy button over the text in monospace. The button says "Copied" for a
 * moment, and the change is announced. A refused copy swaps the text for a
 * read-only field, focused and selected, so a keyboard alone can copy it.
 */
export function CopyBlock({
  value,
  copyLabel,
  className,
}: {
  value: string;
  copyLabel: string;
  className?: string;
}) {
  const { state, failures, copy } = useCopy(value);
  const copied = state === "copied";
  const failed = state === "failed";
  const fallback = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!failed) return;
    fallback.current?.focus();
    fallback.current?.select();
  }, [failed, failures]);

  const textClass = cn(
    "w-full whitespace-pre-wrap break-words rounded-md border border-border bg-background p-3 text-xs leading-relaxed text-foreground",
    MONO,
  );

  return (
    <div className={cn("flex flex-col items-start gap-2", className)}>
      <button
        type="button"
        onClick={copy}
        className={cn(eclipseButton({ variant: "outline" }), "h-9")}
      >
        {copied ? (
          <Check aria-hidden className="size-4" />
        ) : (
          <Copy aria-hidden className="size-4" />
        )}
        {copied ? "Copied" : copyLabel}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied to the clipboard." : ""}
      </span>
      {failed ? (
        <>
          <p role="status" className="text-sm text-foreground">
            Copying didn&apos;t work here. The text is selected below: press ⌘C or Ctrl+C.
          </p>
          <textarea
            ref={fallback}
            readOnly
            aria-label={copyLabel.replace(/^Copy /, "")}
            value={value}
            rows={3}
            className={cn(
              textClass,
              "resize-none [field-sizing:content] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            )}
          />
        </>
      ) : (
        <pre className={textClass}>{value}</pre>
      )}
    </div>
  );
}
