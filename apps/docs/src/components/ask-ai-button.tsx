"use client";

import { SparklesIcon } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useState, type ComponentProps } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";
import { useAIChatContext } from "@/hooks/use-ai-chat";
import { preloadAIChat } from "@/components/ai-chat-sidebar";

/**
 * The round Ask AI button that sits beside the sidebar's search field: the
 * same 30px height as the field and the sidebar rows, the same edge and fill,
 * with a sparkle in place of a label.
 * It toggles the AI chat panel, as ⌘I / Ctrl+I does.
 */
export function AskAIButton({ className, ...props }: ComponentProps<"button">) {
  const { isOpen, setIsOpen } = useAIChatContext();
  const [shortcut, setShortcut] = useState("⌘I");

  useEffect(() => {
    if (!(navigator.platform?.toUpperCase().includes("MAC") ?? true)) setShortcut("Ctrl+I");
  }, []);

  return (
    <button
      type="button"
      aria-label="Ask AI"
      aria-expanded={isOpen}
      title={`Ask AI (${shortcut})`}
      {...props}
      className={cn(
        "inline-flex size-[30px] shrink-0 items-center justify-center rounded-full border border-stroke-neutral bg-(--shell-card) text-fd-muted-foreground transition-colors duration-[120ms] hover:border-fd-foreground/20 hover:text-fd-foreground hover:duration-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary motion-reduce:transition-none",
        className,
      )}
      // Start loading the chat as soon as the reader heads for the button.
      onPointerEnter={preloadAIChat}
      onFocus={preloadAIChat}
      onTouchStart={preloadAIChat}
      onClick={() => {
        if (!isOpen) posthog.capture("docs:ask_ai_button");
        setIsOpen(!isOpen);
      }}
    >
      <SparklesIcon className="size-3.5" aria-hidden="true" />
    </button>
  );
}
