"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type GuideTocItem = { url: string; title: ReactNode };

/** Distance from the top of the viewport at which a heading counts as "being read". */
const READING_LINE = 140;

/** Reader input that ends a pin: the reader has taken over the scroll. */
const READER_INPUT = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

/**
 * The guide's "On this page" list. The section being read is marked as the
 * reader scrolls: the last heading that has passed the reading line is
 * active, and the first one is active before any heading has.
 */
export function GuideToc({ items }: { items: readonly GuideTocItem[] }) {
  const [active, setActive] = useState(items[0]?.url);
  // After a click or a hash change, keep that item pinned through the
  // programmatic scroll it starts, and release it on the reader's next input,
  // as compare/article-toc.tsx does. No timer guesses when scrolling settles.
  const pinned = useRef<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  const pin = (url: string) => {
    pinned.current = url;
    setActive(url);
  };

  useEffect(() => {
    const targets = items
      .map((item) => document.getElementById(item.url.slice(1)))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;

    const release = () => {
      pinned.current = null;
    };
    const followHash = () => {
      let hash: string;
      try {
        hash = decodeURIComponent(window.location.hash);
      } catch {
        // A malformed fragment, such as a bare "%", names no TOC item.
        hash = "";
      }
      if (items.some((item) => item.url === hash)) {
        pin(hash);
      } else {
        // A fragment outside the TOC ends any pin, so scroll position decides again.
        release();
        onScroll();
      }
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      if (pinned.current) return;
      let current = targets[0];
      for (const el of targets) {
        if (el.getBoundingClientRect().top <= READING_LINE) current = el;
      }
      // At the very bottom of the page the last section can't reach the line.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = targets[targets.length - 1];
      }
      setActive(`#${current.id}`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    followHash();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", followHash);
    for (const type of READER_INPUT) window.addEventListener(type, release, { passive: true });
    return () => {
      for (const type of READER_INPUT) window.removeEventListener(type, release);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", followHash);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  // A long list can scroll inside its sticky rail: keep the active item in view,
  // without moving the page as scrollIntoView could.
  useEffect(() => {
    const rail = list.current?.closest<HTMLElement>("[data-toc-rail]");
    const link = list.current?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!rail || !link || rail.scrollHeight <= rail.clientHeight) return;
    const box = rail.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      rail.scrollTop += item.top - box.top - rail.clientHeight / 3;
    }
  }, [active]);

  return (
    <ul ref={list} className="m-0 list-none border-l border-fd-foreground/10 p-0 text-sm leading-5">
      {items.map((item) => {
        const isActive = item.url === active;
        return (
          <li key={item.url}>
            <a
              href={item.url}
              onClick={() => pin(item.url)}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                // As the blog's PostToc (apps/blog/src/components/PostToc.tsx):
                // 14px muted rows on a faint rule, the current section in full
                // ink with the rule darkened beside it.
                "-ml-px block border-l py-1.5 pl-3 no-underline transition-colors duration-[120ms] ease-out hover:duration-0 motion-reduce:transition-none",
                isActive
                  ? "border-fd-foreground text-fd-foreground"
                  : "border-transparent text-fd-muted-foreground hover:text-fd-foreground",
              )}
            >
              {item.title}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
