"use client";
import { Search } from "lucide-react";
import { useSearchContext } from "@fumadocs/base-ui/contexts/search";
import { buttonVariants } from "@prisma-docs/ui/components/eclipse/button";
import { cn } from "@prisma-docs/ui/lib/cn";
import { tapTarget } from "@/lib/tap-target";
import { preloadSearch } from "./search";

/**
 * Opens the search dialog. An Eclipse outline button drawn as a field, at the top
 * of the sidenav as in the docs.
 */
export function SearchField({ label, className }: { label: string; className?: string }) {
  const { setOpenSearch } = useSearchContext();
  return (
    <button
      type="button"
      aria-label={label}
      onPointerEnter={preloadSearch}
      onPointerDown={preloadSearch}
      onFocus={preloadSearch}
      onClick={() => setOpenSearch(true)}
      className={cn(
        buttonVariants({ variant: "outline" }),
        tapTarget,
        "w-full justify-start px-2.5 font-normal text-muted-foreground",
        className,
      )}
    >
      <Search aria-hidden className="size-4" />
      {label}
      <kbd
        aria-hidden
        className="ml-auto hidden rounded-sm bg-muted px-1.5 font-mono text-xs lg:inline"
      >
        ⌘K
      </kbd>
    </button>
  );
}
