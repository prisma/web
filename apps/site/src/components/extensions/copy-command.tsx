"use client";

import { useEffect, useRef, useState } from "react";
import { Check as CheckIcon, Copy as CopyIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Check, Copy } from "@/components/icons/forma";
import { cn } from "@/lib/utils";
import { MONO } from "./mono";

/**
 * A "copied" flag that clears `timeout` ms after the latest copy: each copy
 * restarts the timer, and unmounting cancels it.
 */
function useCopiedFlag(timeout: number) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flash = () => {
    clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), timeout);
  };
  return [copied, flash] as const;
}

/**
 * A monospace install command that copies itself on click. `ink` is the
 * brand's dark surface for the one command a page leads with; `paper` is the
 * quiet version used in list rows.
 */
export function CopyCommand({
  command,
  className,
  tone = "paper",
  wrap = false,
}: {
  command: string;
  className?: string;
  tone?: "paper" | "ink";
  /** Show a long command on several lines, instead of cutting it off. */
  wrap?: boolean;
}) {
  const [copied, flash] = useCopiedFlag(1800);

  const copy = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(command);
      flash();
    } catch {
      // Clipboard access can be denied; the command stays visible for manual copy.
    }
  };

  const ink = tone === "ink";
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : `Copy ${command}`}
      className={cn(
        "group/copy flex w-full cursor-pointer items-center gap-3 rounded-xl border text-left transition-colors",
        MONO,
        ink
          ? "border-primary bg-primary px-4 py-3 text-sm text-primary-foreground hover:border-prism-cyan-400 sm:text-[15px]"
          : "border-contrast/[0.12] bg-paper px-3 py-2 text-[13px] text-primary hover:border-contrast/[0.4]",
        className,
      )}
    >
      <span
        className={cn("select-none", ink ? "text-prism-cyan-400" : "text-muted-foreground")}
        aria-hidden
      >
        $
      </span>
      <span className={cn("min-w-0 flex-1", !wrap && "truncate")}>
        {wrap
          ? command.split(" ").map((word, index) => (
              <span key={index}>
                {index > 0 ? " " : null}
                <span className="whitespace-nowrap">{word}</span>
              </span>
            ))
          : command}
      </span>
      {copied ? (
        <Check
          className={cn("size-4 shrink-0", ink ? "text-prism-cyan-400" : "text-prism-cyan-700")}
          aria-hidden
        />
      ) : (
        <Copy
          className={cn(
            "size-4 shrink-0 transition-colors",
            ink
              ? "text-primary-foreground/70 group-hover/copy:text-primary-foreground"
              : "text-muted-foreground group-hover/copy:text-primary",
          )}
          aria-hidden
        />
      )}
    </button>
  );
}

/**
 * An icon button that copies a value, after Eclipse's Copy button: `label`
 * names it for screen readers and its tooltip, and it shows `copiedLabel` for
 * `timeout` milliseconds after a copy. It sits above a card's stretched link,
 * so a click copies instead of navigating.
 */
export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  timeout = 1500,
  className,
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  timeout?: number;
  className?: string;
}) {
  const [copied, flash] = useCopiedFlag(timeout);

  const copy = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      flash();
    } catch {
      // Clipboard access can be denied; the detail page still shows the command.
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? copiedLabel : label}
            className={cn(
              "relative z-10 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              className,
            )}
          >
            {copied ? (
              <CheckIcon aria-hidden className="size-4" />
            ) : (
              <CopyIcon aria-hidden className="size-4" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>{copied ? copiedLabel : label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
