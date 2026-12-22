"use client";

import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ormMerging } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

type Point = { x: number; y: number };
type Layout = {
  id: string;
  className: string;
  size: Point;
  start: Point;
  branches: { at: Point; merge: Point }[];
  end: Point;
  vertical: boolean;
};

const LAYOUTS: Layout[] = [
  {
    id: "wide",
    className: "hidden md:block",
    size: { x: 1200, y: 360 },
    start: { x: 110, y: 180 },
    branches: [
      { at: { x: 252, y: 46 }, merge: { x: 394, y: 180 } },
      { at: { x: 536, y: 314 }, merge: { x: 678, y: 180 } },
      { at: { x: 820, y: 46 }, merge: { x: 962, y: 180 } },
    ],
    end: { x: 1090, y: 180 },
    vertical: false,
  },
  {
    id: "tall",
    className: "md:hidden",
    size: { x: 360, y: 740 },
    start: { x: 180, y: 50 },
    branches: [
      { at: { x: 92, y: 146 }, merge: { x: 180, y: 242 } },
      { at: { x: 268, y: 338 }, merge: { x: 180, y: 434 } },
      { at: { x: 92, y: 530 }, merge: { x: 180, y: 626 } },
    ],
    end: { x: 180, y: 692 },
    vertical: true,
  },
];

const COLOURS = [
  "var(--color-prism-cyan-400)",
  "var(--color-prism-yellow-300)",
  "var(--color-prism-red-400)",
];
/** How far along the route each branch is, and then its merge. */
const REACHED = [0.16, 0.46, 0.76];

function curve(from: Point, to: Point, vertical: boolean) {
  if (vertical) {
    const middle = (from.y + to.y) / 2;
    return `C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`;
  }
  const middle = (from.x + to.x) / 2;
  return `C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
}

function route({ start, branches, end, vertical }: Layout) {
  let from = start;
  let path = `M${start.x} ${start.y}`;
  for (const { at, merge } of branches) {
    path += curve(from, at, vertical) + curve(at, merge, vertical);
    from = merge;
  }
  return `${path}L${end.x} ${end.y}`;
}

function Graph({ layout, progress }: { layout: Layout; progress: number }) {
  const line = useRef<SVGPathElement>(null);
  const production = useRef<SVGGElement>(null);
  const { id, size, start, end, branches, vertical, className } = layout;
  const path = route(layout);

  useEffect(() => {
    if (!line.current || !production.current) return;
    const { x, y } = line.current.getPointAtLength(line.current.getTotalLength() * progress);
    production.current.setAttribute("transform", `translate(${x} ${y})`);
  }, [progress]);

  const lit = { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - progress };
  return (
    <svg viewBox={`0 0 ${size.x} ${size.y}`} aria-hidden className={cn("h-auto w-full", className)}>
      <defs>
        <linearGradient
          id={`orm-route-${id}`}
          gradientUnits="userSpaceOnUse"
          x1={start.x}
          y1={start.y}
          x2={vertical ? start.x : end.x}
          y2={end.y}
        >
          <stop offset="0.05" stopColor={COLOURS[0]} />
          <stop offset="0.25" stopColor={COLOURS[0]} />
          <stop offset="0.5" stopColor={COLOURS[1]} />
          <stop offset="0.8" stopColor={COLOURS[2]} />
        </linearGradient>
        <filter id={`orm-glow-${id}`} filterUnits="userSpaceOnUse" width={size.x} height={size.y}>
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <path
        d={`M${start.x} ${start.y}L${end.x} ${end.y}`}
        fill="none"
        stroke="#4a4b4d"
        strokeWidth={2}
        strokeDasharray="2 9"
        strokeLinecap="round"
      />
      <path ref={line} d={path} fill="none" stroke="#3a3b3c" strokeWidth={3} />
      <path
        {...lit}
        d={path}
        fill="none"
        stroke={`url(#orm-route-${id})`}
        strokeWidth={12}
        opacity={0.55}
        filter={`url(#orm-glow-${id})`}
      />
      <path {...lit} d={path} fill="none" stroke={`url(#orm-route-${id})`} strokeWidth={5} />
      {branches.map(({ at, merge }, index) => {
        const name = ormMerging.branches[index];
        const on = progress >= REACHED[index];
        const width = name.length * 9.4 + 40;
        return (
          <g key={name}>
            <circle
              cx={merge.x}
              cy={merge.y}
              r={8}
              fill={progress >= REACHED[index] + 0.14 ? "#fff" : "#121212"}
              stroke={progress >= REACHED[index] + 0.14 ? "#fff" : "#646567"}
              strokeWidth={3}
            />
            <g transform={`translate(${at.x} ${at.y})`}>
              <rect
                x={-width / 2}
                y={-22}
                width={width}
                height={44}
                rx={22}
                fill={on ? COLOURS[index] : "#1f2021"}
                stroke={on ? COLOURS[index] : "#646567"}
                strokeWidth={1.5}
                className="transition-colors duration-300"
              />
              <text
                textAnchor="middle"
                y={5.5}
                fontSize={15.5}
                fontWeight={600}
                fill={on ? "#121212" : "#d6d7d8"}
                className="studio-mono"
              >
                {name}
              </text>
            </g>
          </g>
        );
      })}
      <circle cx={start.x} cy={start.y} r={8} fill="#fff" />
      <g ref={production} transform={`translate(${end.x} ${end.y})`}>
        <rect x={-66} y={-25} width={132} height={50} rx={25} fill="#fff" />
        <text textAnchor="middle" y={6} fontSize={17} fontWeight={700} fill="#121212">
          {ormMerging.database}
        </text>
      </g>
    </svg>
  );
}

/** Topic branches merge, and production takes one route through all of them. */
export function MigrationPaths() {
  const root = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let played = false;
    let playing: ReturnType<typeof animate> | undefined;
    const stop = observeAnimationActivity(element, (active) => {
      playing?.stop();
      if (!active || played) {
        setProgress(1);
        return;
      }
      played = true;
      setProgress(0);
      playing = animate(0, 1, {
        delay: 0.9,
        duration: 4.2,
        ease: [0.45, 0, 0.2, 1],
        onUpdate: setProgress,
      });
    });
    return () => {
      stop();
      playing?.stop();
    };
  }, []);

  return (
    <div
      ref={root}
      role="img"
      aria-label={ormMerging.picture}
      className="rounded-2xl bg-[#121212] px-3 py-6 sm:px-8 sm:py-10"
    >
      {LAYOUTS.map((layout) => (
        <Graph key={layout.id} layout={layout} progress={progress} />
      ))}
    </div>
  );
}
