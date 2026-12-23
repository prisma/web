import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

type Options = { duration: number; still: number; loop?: boolean };

/**
 * Seconds into an animation. The server render, and readers who prefer reduced
 * motion, get the still. It plays when the figure comes on screen, and pauses
 * while the figure is off screen.
 */
export function useTimeline({ duration, still, loop = false }: Options) {
  const ref = useRef<HTMLElement>(null) as RefObject<HTMLElement | null>;
  const [t, setT] = useState(still);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const touched = useRef(false);
  const running = useRef(false);
  const resume = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let started = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (!visible) {
          if (running.current) {
            resume.current = true;
            setPlaying(false);
          } else if (!started && !touched.current) setT(0);
          return;
        }
        if (resume.current) {
          resume.current = false;
          setPlaying(true);
        } else if (!started && !touched.current) {
          clock.current = 0;
          setPlaying(true);
        }
        started = true;
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    running.current = playing;
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.current += Math.min(now - last, 100) / 1000;
      last = now;
      if (clock.current >= duration) {
        if (!loop) {
          running.current = false;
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
    resume.current = false;
    if (clock.current >= duration) clock.current = 0;
    setPlaying((value) => !value);
  }, [duration]);
  const seek = useCallback((value: number) => {
    touched.current = true;
    resume.current = false;
    clock.current = value;
    setT(value);
    setPlaying(false);
  }, []);
  return { ref, t, playing, toggle, seek };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Progress from 0 to 1 between two times, eased at both ends. */
export function progress(t: number, start: number, length: number) {
  const x = clamp((t - start) / length);
  return x * x * (3 - 2 * x);
}
