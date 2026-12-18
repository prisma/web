"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// ← and → open the older and newer release, as the cards at the foot of the
// page lay them out. Ignored with a modifier held, while typing, and inside
// anything that uses the arrow keys itself (a focused code block or wide table
// scrolls sideways with them; menus, tabs and dialogs move between their items).
export function ChangelogKeyboardNav({
  olderHref,
  newerHref,
}: {
  olderHref?: string;
  newerHref?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    // One move per page: a key pressed while the next release loads would
    // otherwise act on this page's neighbours and skip one.
    let navigating = false;
    const onKeyDown = (event: KeyboardEvent) => {
      if (navigating) return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.shiftKey) return;
      const href =
        event.key === "ArrowLeft" ? olderHref : event.key === "ArrowRight" ? newerHref : undefined;
      if (!href) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest(
          'input, textarea, select, pre, [role="region"][tabindex], [role="menu"], [role="menubar"], [role="tablist"], [role="listbox"], [role="slider"], [role="dialog"]',
        )
      ) {
        return;
      }
      event.preventDefault();
      navigating = true;
      router.push(href);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [olderHref, newerHref, router]);

  return null;
}
