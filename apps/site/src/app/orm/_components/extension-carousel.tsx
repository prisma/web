"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { extensions, hiddenExtensions, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { ormExtensions, type OrmExtension } from "@/components/product/content/orm";
import { ExtensionTile } from "@/components/extensions/extension-tile";
import { observeAnimationActivity } from "@/lib/animation-activity";

const PIXELS_PER_SECOND = 32;

const directory = [...extensions, ...hiddenExtensions];

/** The directory's entry, or enough of one to draw the maker's picture. */
function entryFor({ slug, name, account }: OrmExtension): ExtensionEntry {
  const entry = directory.find((extension) => extension.slug === slug);
  if (entry && !account) return entry;
  const url = `https://github.com/${account ?? slug}`;
  return { slug, name, repo: url, author: { name, url }, tags: [], databases: [] } as never;
}

function Card({ card, copy }: { card: OrmExtension; copy: boolean }) {
  const { slug, name, does, by, href } = card;
  return (
    <li aria-hidden={copy} className="w-[19rem] shrink-0 pr-4">
      <Link
        href={href ?? `/extensions/${slug}`}
        tabIndex={copy ? -1 : undefined}
        draggable={false}
        className="group/card flex h-full min-h-[13.5rem] flex-col rounded-2xl bg-white p-6 shadow-[0_16px_36px_-20px_rgba(18,18,18,0.35)] ring-1 ring-black/[0.06] transition-shadow hover:shadow-[0_24px_48px_-20px_rgba(18,18,18,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d]"
      >
        <ExtensionTile
          entry={entryFor(card)}
          className="scale-125 origin-left [&_img]:grayscale-0"
        />
        <span className="mt-5 text-xl font-semibold text-foreground">{name}</span>
        <span className="mt-2 text-base leading-snug text-muted-foreground">{does}</span>
        <span className="mt-auto pt-5 text-sm text-muted-foreground">By {by}</span>
      </Link>
    </li>
  );
}

/**
 * Every extension, scrolling past without end. It stops under the pointer or
 * with focus, and can always be scrolled by hand.
 */
export function ExtensionCarousel() {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    let frame = 0;
    let last = 0;
    let position = 0;
    let held = false;
    const move = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) : 0;
      last = now;
      const half = element.scrollWidth / 2;
      if (held || Math.abs(position - element.scrollLeft) > 2) position = element.scrollLeft;
      else position += (elapsed / 1000) * PIXELS_PER_SECOND;
      if (position >= half) position -= half;
      element.scrollLeft = position;
      frame = requestAnimationFrame(move);
    };
    const hold = () => {
      held = true;
    };
    const release = () => {
      held = false;
    };
    const stop = observeAnimationActivity(element, (active) => {
      cancelAnimationFrame(frame);
      last = 0;
      position = element.scrollLeft;
      if (active) frame = requestAnimationFrame(move);
    });
    element.addEventListener("pointerenter", hold);
    element.addEventListener("pointerleave", release);
    element.addEventListener("focusin", hold);
    element.addEventListener("focusout", release);
    return () => {
      stop();
      cancelAnimationFrame(frame);
      element.removeEventListener("pointerenter", hold);
      element.removeEventListener("pointerleave", release);
      element.removeEventListener("focusin", hold);
      element.removeEventListener("focusout", release);
    };
  }, []);

  return (
    <div
      ref={scroller}
      role="region"
      aria-label="Extensions"
      className="overflow-x-auto py-8 [scrollbar-width:none]"
    >
      <ul className="flex w-max pl-4">
        {[false, true].flatMap((copy) =>
          ormExtensions.cards.map((card) => (
            <Card key={`${card.slug}-${copy}`} card={card} copy={copy} />
          )),
        )}
      </ul>
    </div>
  );
}
