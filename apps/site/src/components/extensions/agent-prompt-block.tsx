"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AGENT_PROMPT,
  AGENT_PROMPT_INTRO,
  AGENT_PROMPT_STEPS,
} from "@/lib/extensions/agent-prompt";
import { eclipseButton } from "./eclipse-button";
import { MONO } from "./mono";
import { useCopy } from "./use-copy";

/** Backticked spans as inline code, the rest as plain text. */
function Inline({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((part, index) =>
    part.startsWith("`") && part.endsWith("`") ? (
      <code key={index} className={cn("break-words text-[0.8125rem] text-foreground", MONO)}>
        {part.slice(1, -1)}
      </code>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/**
 * The coding-agent prompt: the copy button with the show toggle beside it, and
 * the prompt underneath as readable steps, with no frame around either,
 * in the page's own type with file names as code. Copying gives the plain text
 * the agent needs, which the page never has to show raw.
 */
export function AgentPromptBlock({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const { state, failures, copy } = useCopy(AGENT_PROMPT);
  const copied = state === "copied";
  const failed = state === "failed";
  const fallback = useRef<HTMLTextAreaElement>(null);

  // When the browser refuses the clipboard, show the exact text, selected, so
  // the visitor can copy it by hand. The formatted steps would lose the
  // numbering and backticks the agent needs.
  useEffect(() => {
    if (failed) fallback.current?.select();
  }, [failed, failures]);

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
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
          {copied ? "Copied" : "Copy prompt"}
        </button>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((value) => !value)}
          className="-mx-1 -my-3 inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-1 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {open ? "Hide the prompt" : "Show the prompt"}
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 transition-transform motion-reduce:transition-none",
              open && "rotate-180",
            )}
          />
        </button>
        <span aria-live="polite" className="sr-only">
          {copied ? "Prompt copied to the clipboard." : ""}
        </span>
      </div>
      {failed ? (
        <div className="mt-5 flex flex-col gap-2">
          <p role="status" className="text-sm text-foreground">
            Copying didn&apos;t work here. The prompt is selected below: press ⌘C or Ctrl+C.
          </p>
          <textarea
            ref={fallback}
            readOnly
            aria-label="Prompt for your coding agent"
            value={AGENT_PROMPT}
            rows={14}
            className={cn(
              "w-full resize-none rounded-md border border-input [field-sizing:content] bg-background p-3 text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              MONO,
            )}
          />
        </div>
      ) : null}
      <div id={bodyId} hidden={!open} className="mt-5 text-sm leading-relaxed">
        <p className="text-foreground">{AGENT_PROMPT_INTRO}</p>
        <ol className="mt-3 flex list-decimal flex-col gap-2.5 pl-5 text-muted-foreground marker:text-muted-foreground">
          {AGENT_PROMPT_STEPS.map((step) => (
            <li key={step} className="pl-1">
              <Inline text={step} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
