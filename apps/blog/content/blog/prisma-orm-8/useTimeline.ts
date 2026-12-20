import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

type Options = { duration: number; still: number; loop?: boolean; time?: number };

/**
 * Seconds into an animation. The server render, and readers who prefer reduced
 * motion, get the still. It plays when the figure is on screen.
 */
export function useTimeline({ duration, still, loop = false, time }: Options) {
  const ref = useRef<HTMLElement>(null) as RefObject<HTMLElement | null>;
  const [t, setT] = useState(still);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const touched = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (time !== undefined || !node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (touched.current) return observer.disconnect();
        if (!entries.some((entry) => entry.isIntersecting)) {
          setT(0);
          return;
        }
        clock.current = 0;
        setPlaying(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [time]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.current += Math.min(now - last, 100) / 1000;
      last = now;
      if (clock.current >= duration) {
        if (!loop) {
          clock.current = 0;
          setT(duration);
          setPlaying(false);
          return;
        }
        clock.current %= duration;
      }
      setT(clock.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, loop]);

  const toggle = useCallback(() => {
    touched.current = true;
    if (clock.current >= duration) clock.current = 0;
    setPlaying((value) => !value);
  }, [duration]);
  const seek = useCallback((value: number) => {
    touched.current = true;
    clock.current = value;
    setT(value);
    setPlaying(false);
  }, []);
  return { ref, t: time ?? t, playing, toggle, seek };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Progress from 0 to 1 between two times, eased at both ends. */
export function progress(t: number, start: number, length: number) {
  const x = clamp((t - start) / length);
  return x * x * (3 - 2 * x);
}
