"use client";

import { useEffect, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

export type LinkId = "author" | "comments" | "added";

const LINKS: { id: LinkId; fill: string; line: string }[] = [
  { id: "author", fill: "fill-[#fcedc2] dark:fill-[#504323]", line: "#eaa700" },
  { id: "comments", fill: "fill-[#b3f4f9] dark:fill-[#1c4850]", line: "#00bbcb" },
  { id: "added", fill: "fill-[#d3f4de] dark:fill-[#293f38]", line: "#3fae6b" },
];

/** The SQL fades out near the sheet's edges, so a ribbon doesn't reach past there. */
const FADE_TOP = 24;
const FADE_BOTTOM = 32;
/** A ribbon to SQL that's scrolling away fades over its last visible pixels. */
const FADE_OVER = 28;

type Span = { x: number; top: number; bottom: number };
type Ribbon = { shape: string; top: string; bottom: string; opacity: number };
type Drawn = { id: LinkId; code: Ribbon | null; sql: Ribbon[] };

function ribbon(from: Span, to: Span, opacity = 1): Ribbon {
  const middle = (from.x + to.x) / 2;
  const across = (a: number, b: number) => `C${middle} ${a} ${middle} ${b} ${to.x} ${b}`;
  const back = `C${middle} ${to.bottom} ${middle} ${from.bottom} ${from.x} ${from.bottom}`;
  const top = `M${from.x} ${from.top}${across(from.top, to.top)}`;
  return {
    top,
    bottom: `M${from.x} ${from.bottom}${across(from.bottom, to.bottom)}`,
    shape: `${top}L${to.x} ${to.bottom}${back}Z`,
    opacity,
  };
}

function measure(container: HTMLElement): Drawn[] {
  const origin = container.getBoundingClientRect();
  const span = (rect: DOMRect, edge: "left" | "right"): Span => ({
    x: rect[edge] - origin.left,
    top: rect.top - origin.top,
    bottom: rect.bottom - origin.top,
  });
  return LINKS.flatMap(({ id }) => {
    const start = container.querySelector(`[data-from="${id}"]`);
    if (!start) return [];
    const from = span(start.getBoundingClientRect(), "right");
    const code = container.querySelector(`[data-to="${id}"]`);
    const sql = [...container.querySelectorAll(`[data-sql="${id}"]`)].flatMap((part) => {
      const sheet = part.closest("[data-sql-sheet]");
      if (!sheet) return [];
      const edge = span(sheet.getBoundingClientRect(), "left");
      const lines = span(part.getBoundingClientRect(), "left");
      const top = Math.max(lines.top, edge.top + FADE_TOP);
      const bottom = Math.min(lines.bottom, edge.bottom - FADE_BOTTOM);
      if (bottom <= top) return [];
      return [ribbon(from, { x: edge.x, top, bottom }, Math.min(1, (bottom - top) / FADE_OVER))];
    });
    return [{ id, code: code && ribbon(from, span(code.getBoundingClientRect(), "left")), sql }];
  });
}

/**
 * Ribbons across the gap, from the lines of the contract to what comes from
 * them, as in a side-by-side diff. They lead to the code, or, once its sheet is
 * turned, to the SQL for the same lines, and follow it as it scrolls.
 */
export function ContractLinks({
  container,
  turned,
}: {
  container: RefObject<HTMLDivElement | null>;
  /** Links whose sheet shows its SQL. */
  turned: Record<LinkId, boolean>;
}) {
  const [drawn, setDrawn] = useState<Drawn[]>([]);
  const following = Object.values(turned).some(Boolean);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const draw = () => setDrawn(measure(element));
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    document.fonts.ready.then(draw).catch(() => {});
    return () => observer.disconnect();
  }, [container]);

  useEffect(() => {
    const element = container.current;
    const ribbons = window.matchMedia("(min-width: 56rem)");
    if (!element || !following) return;
    let frame = 0;
    const follow = () => {
      if (ribbons.matches) setDrawn(measure(element));
      frame = requestAnimationFrame(follow);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(follow);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [container, following]);

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 size-full max-[56rem]:hidden"
    >
      {drawn.map(({ id, code, sql }) => {
        const { fill, line } = LINKS.find((link) => link.id === id)!;
        const side = (ribbons: Ribbon[], shown: boolean, key: string) => (
          <g
            key={key}
            className={cn(
              "transition-opacity duration-500 motion-reduce:transition-none",
              shown ? "delay-700 motion-reduce:delay-0" : "opacity-0",
            )}
          >
            {ribbons.map(({ shape, top, bottom, opacity }, index) => (
              // eslint-disable-next-line react/no-array-index-key
              <g key={index} opacity={opacity}>
                <path d={shape} className={fill} />
                <path d={top} fill="none" stroke={line} strokeWidth={1.25} />
                <path d={bottom} fill="none" stroke={line} strokeWidth={1.25} />
              </g>
            ))}
          </g>
        );
        return (
          <g key={id}>
            {side(code ? [code] : [], !turned[id], "code")}
            {side(sql, turned[id], "sql")}
          </g>
        );
      })}
    </svg>
  );
}
