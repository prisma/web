"use client";

import { CheckIcon, LinkIcon } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";
import { extractText } from "@/lib/heading-anchor";

type Level = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export function Heading({
  as: As,
  className,
  children,
  ...props
}: ComponentProps<"h2"> & { as: Level }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!props.id) {
    return (
      <As className={className} {...props}>
        {children}
      </As>
    );
  }
  const copy = () => {
    const url = new URL(window.location.href);
    url.hash = props.id ?? "";
    navigator.clipboard
      ?.writeText(url.href)
      .then(() => {
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  };
  return (
    <As className={cn("group/heading scroll-m-28", className)} {...props}>
      {children}
      <a
        data-card=""
        href={`#${props.id}`}
        onClick={copy}
        aria-label={`Copy link to "${extractText(children)}"`}
        className="not-prose ml-[0.3em] inline-flex size-[0.6em] min-h-4 min-w-4 translate-y-[-0.08em] items-center justify-center align-middle text-fd-muted-foreground opacity-0 transition-opacity group-hover/heading:opacity-100 hover:text-fd-foreground focus-visible:opacity-100 [@media(hover:none)]:opacity-40"
      >
        {copied ? <CheckIcon className="size-full" /> : <LinkIcon className="size-full" />}
        <span className="sr-only" aria-live="polite">
          {copied ? "Link copied" : ""}
        </span>
      </a>
    </As>
  );
}

export const headings = Object.fromEntries(
  (["h1", "h2", "h3", "h4", "h5", "h6"] as const).map((level) => [
    level,
    (props: ComponentProps<"h2">) => <Heading as={level} {...props} />,
  ]),
);
