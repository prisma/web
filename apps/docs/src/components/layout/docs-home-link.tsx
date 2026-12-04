"use client";

import Link from "fumadocs-core/link";
import type { ComponentProps } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";

/** The "docs" wordmark in the header: back to the docs home. */
export function DocsHomeLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      href="/"
      {...props}
      className={cn(
        // An even focus ring around the word only, clear of the slash.
        "inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-fd-primary",
        className,
      )}
    />
  );
}
