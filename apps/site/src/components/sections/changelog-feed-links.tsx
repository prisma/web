"use client";

import { type ComponentType, type SVGProps, useEffect, useRef, useState } from "react";
import { Github, Markdown, Rss } from "@/components/icons/forma";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// The changelog's other renditions as icon buttons in Eclipse's `default-weak`
// style (transparent, ink, a neutral fill on hover), with tooltips:
// the RSS feed, the Markdown index agents read, and the ORM's GitHub releases.
// The RSS link copies the feed address (see LINKS). Each link carries an aria-label, so it's named for screen readers and on
// touch screens, where a tooltip never shows.

type FeedLink = {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Copy the absolute URL on a plain click instead of opening it. */
  copy?: { label: string; done: string };
};

const LINKS: FeedLink[] = [
  // A browser shows a feed as raw XML, and what a reader needs is the address:
  // a plain click copies it, and a modified click (new tab) still opens it.
  {
    href: "/changelog/rss.xml",
    label: "RSS feed",
    Icon: Rss,
    copy: { label: "Copy RSS feed URL", done: "Feed URL copied. Paste it into your reader." },
  },
  { href: "/changelog.md", label: "Markdown for agents", Icon: Markdown },
  {
    href: "https://github.com/prisma/prisma/releases",
    label: "Prisma ORM releases on GitHub",
    Icon: Github,
  },
];

function FeedLinkItem({ href, label, Icon, copy }: FeedLink) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!copy || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.href).href);
    } catch {
      window.location.href = href; // No clipboard: open the feed after all.
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2500);
  }

  const name = copy ? copy.label : label;

  return (
    <li>
      <Tooltip open={open || copied} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <a
            href={href}
            aria-label={name}
            onClick={onClick}
            className="inline-flex size-8 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Icon aria-hidden className="size-5" />
          </a>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {copied && copy ? copy.done : name}
        </TooltipContent>
      </Tooltip>
      {copy && (
        <span className="sr-only" aria-live="polite">
          {copied ? copy.done : ""}
        </span>
      )}
    </li>
  );
}

export function ChangelogFeedLinks() {
  return (
    <TooltipProvider delayDuration={150}>
      <ul className="flex items-center gap-1">
        {LINKS.map((link) => (
          <FeedLinkItem key={link.href} {...link} />
        ))}
      </ul>
    </TooltipProvider>
  );
}
