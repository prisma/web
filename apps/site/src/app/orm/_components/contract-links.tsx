"use client";

import { useEffect, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

export type LinkId = "author" | "comments" | "added";

const LINKS: { id: LinkId; fill: string; line: string }[] = [
  { id: "author", fill: "#fcedc2", line: "#eaa700" },
  { id: "comments", fill: "#b3f4f9", line: "#00bbcb" },
  { id: "added", fill: "#d3f4de", line: "#3fae6b" },
];

type Ribbon = { id: LinkId; top: string; bottom: string; shape: string };

/**
 * Ribbons across the gap, from the lines of the contract to the lines that come
 * from them, as in a side-by-side diff. Each joins `[data-from]` to `[data-to]`.
 */
export function ContractLinks({
  container,
  hidden,
}: {
  container: RefObject<HTMLDivElement | null>;
  /** Links whose sheet has been turned over. */
  hidden: Partial<Record<LinkId, boolean>>;
}) {
  const [ribbons, setRibbons] = useState<Ribbon[]>([]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => {
      const origin = element.getBoundingClientRect();
      const next = LINKS.flatMap(({ id }) => {
        const from = element.querySelector(`[data-from="${id}"]`)?.getBoundingClientRect();
        const to = element.querySelector(`[data-to="${id}"]`)?.getBoundingClientRect();
        if (!from || !to) return [];
        const start = from.right - origin.left;
        const end = to.left - origin.left;
        const middle = (start + end) / 2;
        const curve = (a: number, b: number) => `C${middle} ${a} ${middle} ${b} ${end} ${b}`;
        const back = (a: number, b: number) => `C${middle} ${a} ${middle} ${b} ${start} ${b}`;
        const [a, b, c, d] = [from.top, from.bottom, to.top, to.bottom].map((y) => y - origin.top);
        return [
          {
            id,
            top: `M${start} ${a}${curve(a, c)}`,
            bottom: `M${start} ${b}${curve(b, d)}`,
            shape: `M${start} ${a}${curve(a, c)}L${end} ${d}${back(d, b)}Z`,
          },
        ];
      });
      setRibbons(next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    document.fonts.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [container]);

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full max-xl:hidden">
      {ribbons.map(({ id, top, bottom, shape }) => {
        const { fill, line } = LINKS.find((link) => link.id === id)!;
        return (
          <g
            key={id}
            className={cn(
              "transition-opacity duration-500 motion-reduce:transition-none",
              hidden[id] && "opacity-0",
            )}
          >
            <path d={shape} fill={fill} />
            <path d={top} fill="none" stroke={line} strokeWidth={1.25} />
            <path d={bottom} fill="none" stroke={line} strokeWidth={1.25} />
          </g>
        );
      })}
    </svg>
  );
}
