"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Phase = "static" | "ready" | "play";

/**
 * Plays a diagram's step-in animation once, when it first scrolls into view.
 * The server render is the finished diagram ("static"), so readers without
 * JavaScript, and readers who prefer reduced motion, always see every step.
 */
export function PlayOnView({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("static");

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Skip the animation for a diagram that is already on screen at load.
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;

    setPhase("ready");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPhase("play");
          observer.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="rc-play" data-phase={phase}>
      {children}
    </div>
  );
}
