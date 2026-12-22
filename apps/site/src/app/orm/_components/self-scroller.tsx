"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

const REST_MS = 1800;
const DOWN = 20;
const UP = -220;

/**
 * Scrolls its content to the end by itself, rests, and goes back to the top,
 * until the visitor scrolls it. From then on it's theirs, until the sheet is
 * turned back over.
 */
export function SelfScroller({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    let frame = 0;
    let last = 0;
    let position = element.scrollTop;
    let speed = DOWN;
    let restUntil = 0;
    let taken = false;
    const move = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      if (element.closest("[inert]")) taken = false;
      if (taken) {
        position = element.scrollTop;
      } else if (now > restUntil) {
        const end = element.scrollHeight - element.clientHeight;
        position = Math.min(end, Math.max(0, position + elapsed * speed));
        element.scrollTop = position;
        if ((speed > 0 && position >= end) || (speed < 0 && position <= 0)) {
          speed = speed > 0 ? UP : DOWN;
          restUntil = now + REST_MS;
        }
      }
      frame = requestAnimationFrame(move);
    };
    const take = () => {
      taken = true;
    };
    const stop = observeAnimationActivity(element, (active) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (active) frame = requestAnimationFrame(move);
    });
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    for (const event of events) element.addEventListener(event, take, { passive: true });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      for (const event of events) element.removeEventListener(event, take);
    };
  }, []);

  return (
    <div
      ref={scroller}
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "overflow-auto overscroll-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-prism-cyan-400",
        className,
      )}
    >
      {children}
    </div>
  );
}
