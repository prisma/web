"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Link as LinkIcon } from "lucide-react";
import { Check, Copy } from "@/components/icons/forma";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Small copy-to-clipboard controls for the changelog: a link to a release or a
// section of one, and the contents of a code block. Each confirms with a tick
// and a short label above the button (a tooltip for links), and announces
// the same words to screen readers.

function useCopy(timeout = 2000) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return false; // Clipboard unavailable (permissions, insecure context).
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), timeout);
    return true;
  }

  return { copied, copy };
}

function CopiedLabel({ show, text }: { show: boolean; text: string }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 font-sans text-xs font-medium leading-none text-background transition-opacity duration-150 motion-reduce:transition-none",
          show ? "opacity-100" : "opacity-0",
        )}
      >
        {text}
      </span>
      <span className="sr-only" aria-live="polite">
        {show ? text : ""}
      </span>
    </>
  );
}

/**
 * Copies an absolute URL for `href` (a path, a path with a hash, or a bare
 * `#id` on this page). A bare hash also becomes the page's own hash, without
 * scrolling, so the address bar matches what was copied. A tooltip names the
 * action on hover or focus ("Copy link") and confirms it after a click.
 */
export function CopyLinkButton({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  const { copied, copy } = useCopy();
  const [open, setOpen] = useState(false);

  async function onClick() {
    const url = new URL(href, window.location.href);
    if (href.startsWith("#")) window.history.replaceState(null, "", href);
    await copy(url.href);
  }

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip open={open || copied} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className={cn(
              "relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md align-middle text-muted-foreground outline-none transition-[color,background-color,opacity] hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50",
              copied && "opacity-100",
              className,
            )}
          >
            {copied ? (
              <Check aria-hidden className="size-4 text-prism-cyan-700" />
            ) : (
              <LinkIcon aria-hidden strokeWidth={1.5} className="size-4" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          {copied ? "Link copied" : "Copy link"}
        </TooltipContent>
      </Tooltip>
      <span className="sr-only" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </TooltipProvider>
  );
}

/** A code block from the release's MDX with a copy button in its corner. */
export function ChangelogCodeBlock(props: ComponentProps<"pre">) {
  const ref = useRef<HTMLPreElement>(null);
  const { copied, copy } = useCopy();

  return (
    <div className="group/code relative">
      <pre ref={ref} {...props} />
      {/* The button sits on a white corner panel that fades in from the
          left, so a long line scrolled under it fades out instead of
          running through the icon. */}
      <div
        className={cn(
          "absolute right-px top-px flex rounded-tr-[0.7rem] bg-linear-to-r from-white/0 via-white via-30% to-white py-2 pl-6 pr-2 transition-opacity motion-reduce:transition-none",
          "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/code:opacity-100 [@media(hover:hover)]:has-[:focus-visible]:opacity-100",
          copied && "[@media(hover:hover)]:opacity-100",
        )}
      >
        <button
          type="button"
          onClick={() => copy(ref.current?.textContent?.replace(/\n$/, "") ?? "")}
          aria-label="Copy code"
          className="relative inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-white text-muted-foreground outline-none transition-colors hover:border-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {copied ? (
            <Check aria-hidden className="size-4 text-prism-cyan-700" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          <CopiedLabel show={copied} text="Copied" />
        </button>
      </div>
    </div>
  );
}
