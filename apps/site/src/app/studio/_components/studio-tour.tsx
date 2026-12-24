"use client";

import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { type TourScene, TourSceneView } from "./tour-scenes";

// Each stop is Studio rebuilt in HTML (tour-scenes.tsx, studio-ui.tsx), drawn
// at Studio's native panel size and scaled to fit, so it stays crisp and keeps
// Studio's own proportions, border and corners. From lg the stage is a
// fixed-height window cut off by the section's bottom hairline; below lg each
// stop shows the whole panel.
// The stage runs the section's full width, with Studio drawn at about the
// hero's scale: the panel widens instead of growing. 601px of panel (1px
// border, 53px toolbar, 40px header and 13 rows of 39px) fill the stage's
// 505px exactly, so the last row always ends on the section's hairline.
const STAGE_PANEL_H = 601;
const STAGE_FRAME = "relative h-[505px] w-full overflow-hidden";
const SHOT_FRAME = "relative aspect-[1002/606] overflow-hidden";

export type StudioTourStop = {
  label: string;
  title: string;
  description: string;
  scene: TourScene;
  /** Read out in place of the decorative scene. */
  imageAlt: string;
};

// Seconds each stop holds before the tour advances.
const HOLD = 6;

// Studio's feature tour. From lg up: the two-line heading, a row of pill tabs,
// the active stop's title and description, then one wide screenshot cut off
// by the section's bottom edge.
//
// The pills are an ARIA tablist (arrow keys move, the row is one tab stop).
// It advances on its own every HOLD seconds while it is on screen, with no
// countdown shown. Hovering or keyboard focus on the pills pauses it (so the
// selected tab never moves out from under a focused one), and the first click
// or key press stops it for good. Reduced motion never starts it.
// Below lg it is a plain stack: heading, then each feature with its screenshot.
export function StudioTour({
  heading,
  headingMuted,
  headingId,
  stops,
}: {
  heading: string;
  /** Second line of the heading. */
  headingMuted: string;
  headingId: string;
  stops: readonly StudioTourStop[];
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [driving, setDriving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  // Only run while the tour is actually visible, so it never advances unseen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.4,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const running = !reduce && !driving && !paused && !focused && inView;

  // Keyed on `active`, so the hold always measures from the moment the stop
  // became current.
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setActive((a) => (a + 1) % stops.length), HOLD * 1000);
    return () => clearTimeout(timer);
  }, [running, active, stops.length]);

  const select = (i: number) => {
    setActive(i);
    setDriving(true);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const delta =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? -1
          : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + stops.length) % stops.length;
    select(next);
    tabRefs.current[next]?.focus();
  };

  return (
    // Capped at 72rem and centred, a step in from the page's other sections,
    // so the wide stage doesn't overwhelm the page.
    <div ref={rootRef} className="mx-auto max-w-[72rem]">
      <h2
        id={headingId}
        className="max-w-[40ch] text-balance text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.15]"
      >
        {heading} <span className="block">{headingMuted}</span>
      </h2>

      {/* lg+: pills, the active stop's copy, then the wide cut-off stage */}
      <div className="hidden lg:block">
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            // Focus moving between tabs stays inside; only leaving resumes it.
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}
        >
          <div
            role="tablist"
            aria-label="Studio features"
            aria-orientation="horizontal"
            className="mt-10 flex flex-wrap gap-2"
            onKeyDown={onKeyDown}
          >
            {stops.map((stop, i) => {
              const isActive = i === active;
              return (
                <button
                  key={stop.label}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${i}`}
                  aria-selected={isActive}
                  aria-controls={`${id}-panel`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => select(i)}
                  className={cn(
                    "cursor-pointer rounded-full border px-5 py-2 text-[0.9375rem] font-medium leading-snug transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                    isActive
                      ? "border-contrast bg-contrast text-background"
                      : "border-contrast/[0.12] text-foreground/75 hover:border-contrast/25 hover:text-foreground",
                  )}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
          {/* Every stop's copy shares one grid cell, so the stage below never
            jumps when a longer description comes up. Inside the hover wrapper,
            so reading it pauses the rotation. */}
          <div className="mt-6 grid max-w-[68ch]">
            {stops.map((stop, i) => (
              <p
                key={stop.label}
                aria-hidden={i !== active}
                className={cn(
                  "text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground transition-opacity duration-300 [grid-area:1/1] motion-reduce:transition-none",
                  i === active ? "opacity-100" : "opacity-0",
                )}
              >
                <span className="font-medium text-foreground">{stop.title}.</span>{" "}
                {stop.description}
              </p>
            ))}
          </div>
        </div>
        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${active}`}
          className="mt-10"
        >
          {/* All scenes are stacked in one frame, so switching is a
              cross-fade. */}
          <div className={STAGE_FRAME}>
            <p className="sr-only">{stops[active]?.imageAlt}</p>
            {stops.map((stop, i) => (
              <div
                key={stop.scene}
                className={cn(
                  "absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none",
                  i === active ? "opacity-100" : "opacity-0",
                )}
              >
                <TourSceneView scene={stop.scene} height={STAGE_PANEL_H} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* below lg: a plain stack */}
      <div className="lg:hidden">
        <div className="mt-10 flex flex-col gap-14">
          {stops.map((stop) => (
            <div key={stop.label}>
              <h3 className="text-lg leading-snug">{stop.title}</h3>
              <p className="mt-2 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {stop.description}
              </p>
              <div className={cn("mt-5", SHOT_FRAME)}>
                <p className="sr-only">{stop.imageAlt}</p>
                <TourSceneView scene={stop.scene} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
