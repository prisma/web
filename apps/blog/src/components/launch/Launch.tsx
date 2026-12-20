"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Figure } from "./ribbon-path";

/** A stretch of the article, with its text on one side and the ribbon on the other. */
export function Section({
  side,
  lead,
  children,
}: {
  side: "left" | "right" | "centre";
  lead?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="launch-section" data-side={side} data-lead={lead ? "" : undefined}>
      {children}
    </div>
  );
}

/** Room between two sections, where the ribbon crosses the page. */
export function Break({
  figure,
  lane,
  children,
}: {
  figure: Figure;
  lane: "left" | "right";
  children?: ReactNode;
}) {
  return (
    <div className="launch-break" data-ribbon={figure} data-lane={lane}>
      {children}
    </div>
  );
}

export function Wide({ children }: { children: ReactNode }) {
  return <div className="launch-wide">{children}</div>;
}

/** Sets `--p` from 0 to 1 as its content moves from the bottom of the window to the middle. */
export function Scrub({
  effect,
  children,
}: {
  effect: "grow" | "open" | "bars" | "tilt" | "lift";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const view = window.innerHeight;
      const settled = Math.max(view * 0.14, (view - height) / 2);
      const p = Math.min(1, Math.max(0, (view - top) / (view - settled)));
      el.style.setProperty("--p", (1 - (1 - p) ** 2).toFixed(4));
    };
    const request = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  return (
    <div ref={ref} className="launch-wide" data-effect={effect}>
      <div className="launch-effect">{children}</div>
    </div>
  );
}
