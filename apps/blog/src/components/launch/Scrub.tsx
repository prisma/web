"use client";

import { useEffect, useRef, type ReactNode } from "react";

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
    let written = "";
    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const view = window.innerHeight;
      const settled = Math.max(view * 0.14, (view - height) / 2);
      const p = Math.min(1, Math.max(0, (view - top) / (view - settled)));
      const value = (1 - (1 - p) ** 2).toFixed(4);
      if (value === written) return;
      written = value;
      el.style.setProperty("--p", value);
    };
    const request = () => {
      frame ||= requestAnimationFrame(update);
    };
    const listen = (on: boolean) => {
      const method = on ? "addEventListener" : "removeEventListener";
      window[method]("scroll", request, { passive: true });
      window[method]("resize", request);
    };
    /** Follows the scroll only while the block is within a screen of the window. */
    const near = new IntersectionObserver(
      ([entry]) => {
        listen(entry.isIntersecting);
        if (entry.isIntersecting) request();
      },
      { rootMargin: "100% 0px" },
    );
    update();
    near.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      near.disconnect();
      listen(false);
    };
  }, []);

  return (
    <div ref={ref} className="launch-wide" data-effect={effect}>
      <div className="launch-effect">{children}</div>
    </div>
  );
}
