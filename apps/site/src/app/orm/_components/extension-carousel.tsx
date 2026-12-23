"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { extensions, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { extensionLevel, ormExtensions, type OrmExtension } from "@/components/product/content/orm";
import { SiteLink } from "@/components/site-link";
import { ExtensionTile } from "@/components/extensions/extension-tile";
import { DARK_MARKS } from "@/components/extensions/kind-glass";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

const PIXELS_PER_SECOND = 32;
/** Enough copies of the cards to fill a very wide screen when it wraps. */
const COPIES = 4;
/** After a swipe has come to rest, it waits this long before it moves again. */
const AFTER_SWIPE_MS = 2000;

/** The directory's entry, or enough of one to draw the maker's picture. */
function entryFor({ slug, name }: OrmExtension): ExtensionEntry {
  const entry = extensions.find((extension) => extension.slug === slug);
  if (entry) return entry;
  const url = `https://github.com/${slug}`;
  return { slug, name, repo: url, author: { name, url }, tags: [], databases: [] } as never;
}

function Card({ card, copy }: { card: OrmExtension; copy: boolean }) {
  const { slug, name, does, by, href } = card;
  const level = extensionLevel(slug);
  return (
    <li aria-hidden={copy} className="w-[19rem] shrink-0 pr-4">
      <SiteLink
        href={href ?? `/extensions/${slug}`}
        tabIndex={copy ? -1 : undefined}
        draggable={false}
        className="group/card flex h-full min-h-[13.5rem] flex-col rounded-2xl bg-card p-6 shadow-[0_16px_36px_-20px_rgba(18,18,18,0.35)] ring-1 ring-contrast/[0.06] transition-shadow hover:shadow-[0_24px_48px_-20px_rgba(18,18,18,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prism-cyan-700"
      >
        <ExtensionTile
          entry={entryFor(card)}
          className={cn(
            "scale-125 origin-left [&_img]:grayscale-0",
            DARK_MARKS.has(slug) &&
              "dark:[&_img]:invert! dark:[&_img]:hue-rotate-180 dark:[&_img]:brightness-125!",
          )}
        />
        <span className="mt-5 text-xl font-semibold text-foreground">{name}</span>
        <span className="mt-2 text-base leading-snug text-muted-foreground">{does}</span>
        <span className="mt-auto pt-5 text-sm text-muted-foreground">
          By {by}
          {level ? ` · ${level}` : null}
        </span>
      </SiteLink>
    </li>
  );
}

/**
 * Every extension, scrolling past without end. It stops under the mouse, with
 * focus, while it's swiped and with its button, and can always be scrolled by hand.
 */
export function ExtensionCarousel() {
  const scroller = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = scroller.current;
    if (!element || paused) return;
    const cards = element.querySelectorAll<HTMLElement>("li");
    let frame = 0;
    let last = 0;
    let position = 0;
    let hovered = element.matches(":hover") && window.matchMedia("(hover: hover)").matches;
    let focused = false;
    let touched = false;
    let swipedUntil = 0;
    const move = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) : 0;
      last = now;
      frame = requestAnimationFrame(move);
      if (hovered || focused || touched || now < swipedUntil) {
        position = element.scrollLeft;
        return;
      }
      const round = cards[cards.length / COPIES].offsetLeft - cards[0].offsetLeft;
      if (Math.abs(position - element.scrollLeft) > 2) position = element.scrollLeft;
      position += (elapsed / 1000) * PIXELS_PER_SECOND;
      if (position >= round) position -= round;
      element.scrollLeft = position;
    };
    const stop = observeAnimationActivity(element, (active) => {
      cancelAnimationFrame(frame);
      last = 0;
      position = element.scrollLeft;
      if (active) frame = requestAnimationFrame(move);
    });
    const listeners = new AbortController();
    const on = (type: string, listener: (event: Event) => void) =>
      element.addEventListener(type, listener, { passive: true, signal: listeners.signal });
    const waitAfterSwipe = () => {
      swipedUntil = performance.now() + AFTER_SWIPE_MS;
    };
    on("pointerenter", (event) => {
      hovered = (event as PointerEvent).pointerType === "mouse";
    });
    on("pointerleave", () => {
      hovered = false;
    });
    on("focusin", () => {
      focused = true;
    });
    on("focusout", () => {
      focused = false;
    });
    on("touchstart", () => {
      touched = true;
    });
    for (const type of ["touchend", "touchcancel"]) {
      on(type, () => {
        touched = false;
        waitAfterSwipe();
      });
    }
    on("scroll", () => {
      if (performance.now() < swipedUntil) waitAfterSwipe();
    });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      listeners.abort();
    };
  }, [paused]);

  return (
    <div>
      <div
        ref={scroller}
        role="region"
        aria-label="Extensions"
        className="overflow-x-auto py-8 [scrollbar-width:none]"
      >
        <ul className="flex w-max pl-4">
          {Array.from({ length: COPIES }, (_, copy) =>
            ormExtensions.cards.map((card) => (
              <Card key={`${card.slug}-${copy}`} card={card} copy={copy > 0} />
            )),
          )}
        </ul>
      </div>
      <div className="px-4 motion-reduce:hidden sm:px-8">
        <div className="mx-auto flex max-w-site justify-end">
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? "Move the extensions" : "Stop the extensions from moving"}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-contrast/[0.06] text-foreground transition-colors hover:bg-contrast/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prism-cyan-700"
          >
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
