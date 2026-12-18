"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const ARROW_CLASS =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stroke-neutral bg-background-default text-foreground-neutral transition-colors hover:border-stroke-neutral-strong disabled:cursor-default disabled:opacity-35 motion-reduce:transition-none";

/** The scroll track and its controls. Without JavaScript the track still scrolls. */
export function CarouselShell({ months, children }: { months: string[]; children: ReactNode }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const max = track.scrollWidth - track.clientWidth;
    const left = track.scrollLeft;
    const start = left <= 4;
    const end = left >= max - 4;
    const items = Array.from(track.children) as HTMLElement[];
    const nearest = items.reduce(
      (best, item, index) =>
        Math.abs(item.offsetLeft - left) < Math.abs(items[best].offsetLeft - left) ? index : best,
      0,
    );

    setAtStart(start);
    setAtEnd(end);
    // The last cards can't reach the left edge, so the end of the track is December.
    setActive(end && !start ? items.length - 1 : nearest);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    measure();
    track.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => {
      track.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [measure]);

  const scrollTo = (left: number) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trackRef.current?.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
  };

  const scrollToIndex = (index: number) => {
    const item = trackRef.current?.children[index] as HTMLElement | undefined;
    if (item) scrollTo(item.offsetLeft);
  };

  const step = (direction: -1 | 1) => {
    const track = trackRef.current;
    const [first, second] = Array.from(track?.children ?? []) as HTMLElement[];
    if (!track || !first || !second) return;
    scrollTo(track.scrollLeft + direction * (second.offsetLeft - first.offsetLeft));
  };

  return (
    <section
      aria-label="One lost database for each month of 2026"
      className="not-prose my-8 max-w-full"
    >
      <ul
        ref={trackRef}
        tabIndex={0}
        aria-label="Posts, January to December"
        className="relative m-0 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto p-0 pb-3 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current [&::-webkit-scrollbar]:hidden"
      >
        {Children.map(children, (child) => (
          <li className="m-0 w-[82%] max-w-80 shrink-0 snap-start p-0 sm:w-80">{child}</li>
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex min-w-0 flex-1">
          {months.map((month, index) => (
            <button
              key={month}
              type="button"
              aria-label={`Show ${month}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => scrollToIndex(index)}
              className="group flex min-w-0 flex-1 cursor-pointer flex-col gap-2 py-2 text-left text-xs text-foreground-neutral-weak aria-[current=true]:font-semibold aria-[current=true]:text-foreground-neutral-strong"
            >
              <span className="h-0.5 w-full bg-stroke-neutral transition-colors group-hover:bg-foreground-neutral-weak group-aria-[current=true]:bg-foreground-neutral-strong motion-reduce:transition-none" />
              <span aria-hidden="true">
                <span className="sm:hidden">{month.slice(0, 1)}</span>
                <span className="hidden sm:inline">{month.slice(0, 3)}</span>
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Previous post"
          disabled={atStart}
          onClick={() => step(-1)}
          className={ARROW_CLASS}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Next post"
          disabled={atEnd}
          onClick={() => step(1)}
          className={ARROW_CLASS}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </section>
  );
}
