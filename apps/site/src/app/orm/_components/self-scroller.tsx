"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

const REST_MS = 1800;
/** Long enough to read the first lines. */
const BEFORE_MS = 4000;
const DOWN = 20;
const UP = -220;

/**
 * Each time its sheet is turned up, it scrolls its content to the end, rests,
 * and goes back to the top, once. It stops when the visitor scrolls it or
 * reaches it with the keyboard.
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
    let done = false;
    const move = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      if (element.closest("[inert]")) {
        done = false;
        speed = DOWN;
        if (element.scrollTop > 0) element.scrollTop = 0;
        position = 0;
        restUntil = now + BEFORE_MS;
      } else if (!done && now > restUntil) {
        const end = element.scrollHeight - element.clientHeight;
        position = Math.min(end, Math.max(0, position + elapsed * speed));
        element.scrollTop = position;
        if (speed > 0 && position >= end) {
          speed = UP;
          restUntil = now + REST_MS;
        } else if (speed < 0 && position <= 0) {
          done = true;
        }
      }
      frame = requestAnimationFrame(move);
    };
    const take = () => {
      done = true;
      position = element.scrollTop;
    };
    const stop = observeAnimationActivity(element, (active) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (position === 0) restUntil = performance.now() + BEFORE_MS;
      if (active) frame = requestAnimationFrame(move);
    });
    const events = ["wheel", "touchstart", "pointerdown", "keydown", "focus"] as const;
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
        "overflow-auto overscroll-x-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-prism-cyan-400",
        className,
      )}
    >
      {children}
    </div>
  );
}
