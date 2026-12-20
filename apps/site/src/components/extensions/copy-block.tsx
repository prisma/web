"use client";

import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { eclipseButton } from "./eclipse-button";
import { MONO } from "./mono";
import { useCopy } from "./use-copy";

/**
 * Text to paste somewhere else, such as a README badge's Markdown: a labelled
 * copy button over the text in monospace. The button says "Copied" for a
 * moment, and the change is announced; a refused copy says to select the text.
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
  const { state, copy } = useCopy(value);
  const copied = state === "copied";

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
      {state === "failed" ? (
        <p role="status" className="text-sm text-foreground">
          Copying didn&apos;t work here. Select the text below and copy it.
        </p>
      ) : null}
      <pre
        className={cn(
          "w-full whitespace-pre-wrap break-words rounded-md border border-border bg-background p-3 text-xs leading-relaxed text-foreground",
          MONO,
        )}
      >
        {value}
      </pre>
    </div>
  );
}
