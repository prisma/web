"use client";

import dynamic from "next/dynamic";
import { SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import { Drawer, DrawerTrigger } from "@prisma-docs/ui/components/drawer";
import { useAIChatContext } from "@/hooks/use-ai-chat";
import { useIsMobile } from "@/hooks/use-mobile";

function ChatLoading() {
  const { isOpen } = useAIChatContext();
  return isOpen ? (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 rounded-lg border bg-fd-background p-4"
    >
      Loading AI chat…
    </div>
  ) : null;
}
const loadAIChat = () => import("./ai-chat-content");

/**
 * Starts downloading the chat (Kapa SDK, Markdown and code rendering) ahead of
 * the first open, so the panel appears at once instead of after a "Loading AI
 * chat…" wait. Safe to call repeatedly: the module loads once.
 */
export function preloadAIChat() {
  // A failed speculative download is not an error the reader sees: opening
  // the chat retries through loadAIChat, which keeps its own error path.
  loadAIChat().catch(() => {});
}

const AIChatContent = dynamic(loadAIChat, {
  ssr: false,
  loading: ChatLoading,
});

interface AIChatSidebarProps {
  exampleQuestions?: string[];
  /**
   * Render the header's "Ask AI" buttons. The docs navbar turns them off:
   * Ask AI is reached from the sidebar's sparkle button and ⌘I, while
   * this component still mounts the chat panel and the shortcut.
   */
  showTrigger?: boolean;
}

export const AIChatSidebar = ({
  exampleQuestions = [
    "How do I migrate from Prisma ORM v6 to v7?",
    "How do I use Prisma with Next.js?",
    "How do I deploy Prisma to Railway?",
  ],
  showTrigger = true,
}: AIChatSidebarProps) => {
  const { isOpen, setIsOpen } = useAIChatContext();
  const [hasOpened, setHasOpened] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    setIsMac(navigator.platform?.toUpperCase().includes("MAC") ?? true);
  }, []);

  useEffect(() => {
    if (isOpen) setHasOpened(true);
  }, [isOpen]);

  // Fetch the chat once the page is idle, so the first open is instant. Skipped
  // for readers on data saver or a slow connection: for them the Ask AI
  // button's hover and focus preload (ask-ai-button.tsx) still gives a head
  // start.
  useEffect(() => {
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(preloadAIChat, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(preloadAIChat, 3000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "i"
      ) {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
      // Escape closes the drawer — previously only the chevron or the
      // shortcut could, and the open drawer persisted across navigations.
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setIsOpen]);

  return (
    <Drawer open={isMobile ? isOpen : false} onOpenChange={isMobile ? setIsOpen : undefined}>
      {showTrigger && (
        <>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "quiet-hover hover:bg-transparent hidden shrink-0 md:inline-flex items-center gap-2 h-8 cursor-pointer",
              // Pill hit area, matching the header's other controls.
              "rounded-full border-stroke-neutral px-3",
            )}
          >
            <SparklesIcon className="size-4" />
            <span>Ask AI</span>
            <div className="ms-auto inline-flex gap-0.5">
              <kbd className="rounded-md border bg-fd-background px-1.5">
                {isMac ? "⌘" : "Ctrl"}
              </kbd>
              <kbd className="rounded-md border bg-fd-background px-1.5">I</kbd>
            </div>
          </button>

          <div className="md:hidden">
            <DrawerTrigger asChild>
              <button
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "quiet-hover hover:bg-transparent inline-flex items-center gap-1.5 rounded-full border-stroke-neutral px-3",
                )}
              >
                <SparklesIcon className="size-3.5" />
                <span>Ask AI</span>
              </button>
            </DrawerTrigger>
          </div>
        </>
      )}
      {(isOpen || hasOpened) && (
        <AIChatContent
          exampleQuestions={exampleQuestions}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
        />
      )}
    </Drawer>
  );
};
