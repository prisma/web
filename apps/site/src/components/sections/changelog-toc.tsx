"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// The release page's "In this release" list. As you read, the section you're
// in is marked (aria-current="location") and a cyan line fills the list's
// left rule with how far through the release you are. Server HTML renders the
// plain list; the tracking starts once the client takes over.

// The headings' scroll-margin (scroll-mt-28) plus a little slack: a section
// counts as current once its heading reaches the top of the screen.
const OFFSET = 120;

export function ChangelogToc({ items }: { items: { id: string; text: string }[] }) {
  const navRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prose = document.querySelector<HTMLElement>(".changelog-prose");
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    let frame = 0;

    const update = () => {
      frame = 0;
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current: string | null = null;
      for (const heading of headings) {
        const top = heading.getBoundingClientRect().top;
        // At the very bottom, the last sections may never reach the top:
        // the lowest heading on screen is then the current one.
        if (top <= OFFSET || (atBottom && top < window.innerHeight)) current = heading.id;
      }
      setActive(current);

      if (prose) {
        const rect = prose.getBoundingClientRect();
        const distance = rect.height - (window.innerHeight - OFFSET);
        setProgress(distance <= 0 ? 1 : Math.min(1, Math.max(0, (OFFSET - rect.top) / distance)));
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);

  // A long list scrolls inside its sticky box: keep the current entry in view.
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!nav || !link || nav.scrollHeight <= nav.clientHeight) return;
    // Measured from the nav's own scroll origin, heading and all: the link's
    // offsetTop would count from the list, which starts below the heading.
    const top = link.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
    if (top < nav.scrollTop || top + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
      nav.scrollTop = top - nav.clientHeight / 3;
    }
  }, [active]);

  return (
    <nav
      ref={navRef}
      aria-label="In this release"
      className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto"
    >
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        In this release
      </h2>
      <ul className="relative border-l border-border">
        <span
          aria-hidden
          className="absolute -left-px top-0 h-full w-0.5 origin-top bg-prism-cyan-500 transition-transform duration-150 ease-out motion-reduce:transition-none"
          style={{ transform: `scaleY(${progress})` }}
        />
        {items.map((heading) => {
          const current = heading.id === active;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "block py-1.5 pl-3.5 text-sm leading-snug transition-colors hover:text-foreground",
                  current ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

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
