"use client";

import { useCopyButton } from "fumadocs-ui/utils/use-copy-button";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * fumadocs' Heading, with the copy-link button styled and drawn by one CSS rule
 * (`.heading-copy-link` in global.css). The original repeats about 1 KB of
 * utility classes and inline SVG per heading, and the reference pages have up to
 * 500 headings.
 */
export function Heading({
  as: As,
  children,
  className,
  id,
  ...props
}: ComponentPropsWithoutRef<"h1"> & { as: HeadingTag }) {
  const [checked, onCopy] = useCopyButton(() => {
    const url = new URL(window.location.href);
    url.hash = id ?? "";
    return navigator.clipboard.writeText(url.href);
  });

  if (!id) {
    return (
      <As {...props} className={className}>
        {children}
      </As>
    );
  }

  return (
    <As
      {...props}
      id={id}
      className={cn("group/heading flex scroll-m-28 flex-row items-center gap-1", className)}
    >
      <a data-card="" href={`#${id}`}>
        {children}
      </a>
      <button
        type="button"
        aria-label="Copy Anchor Link"
        data-checked={checked || undefined}
        className="heading-copy-link not-prose"
        onClick={onCopy}
      />
    </As>
  );
}
