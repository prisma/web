"use client";

import { animate } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ormMerging } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

type Point = { x: number; y: number };
type CardId = "start" | "like" | "message" | "main";
type Accent = "yellow" | "cyan";
type Model = { name: string; accent?: Accent };
type Layout = {
  id: "wide" | "tall";
  className: string;
  size: Point;
  cards: Record<CardId, Point & { rows: Model[][] }>;
  pills: Point[];
  database: number;
};

const USER: Model = { name: "User" };
const POST: Model = { name: "Post" };
const LIKE: Model = { name: "Like", accent: "yellow" };
const MESSAGE: Model = { name: "Message", accent: "cyan" };

const EDGES: { from: CardId; to: CardId; name: string; accent: Accent; taken: boolean }[] = [
  { from: "start", to: "like", name: "add_like", accent: "yellow", taken: true },
  { from: "start", to: "message", name: "add_message", accent: "cyan", taken: false },
  { from: "like", to: "main", name: "add_message", accent: "cyan", taken: true },
  { from: "message", to: "main", name: "add_like", accent: "yellow", taken: false },
];

const LAYOUTS: Layout[] = [
  {
    id: "wide",
    className: "hidden md:block",
    size: { x: 1200, y: 560 },
    cards: {
      start: { x: 150, y: 330, rows: [[USER, POST]] },
      like: { x: 530, y: 215, rows: [[USER, POST, LIKE]] },
      message: { x: 530, y: 460, rows: [[USER, POST, MESSAGE]] },
      main: { x: 995, y: 330, rows: [[USER, POST, LIKE, MESSAGE]] },
    },
    pills: [
      { x: 322, y: 272 },
      { x: 312, y: 395 },
      { x: 738, y: 272 },
      { x: 748, y: 395 },
    ],
    database: 104,
  },
  {
    id: "tall",
    className: "md:hidden",
    size: { x: 360, y: 850 },
    cards: {
      start: { x: 180, y: 170, rows: [[USER, POST]] },
      like: { x: 90, y: 435, rows: [[USER, POST], [LIKE]] },
      message: { x: 270, y: 435, rows: [[USER, POST], [MESSAGE]] },
      main: {
        x: 180,
        y: 740,
        rows: [
          [USER, POST],
          [LIKE, MESSAGE],
        ],
      },
    },
    pills: [
      { x: 98, y: 290 },
      { x: 262, y: 290 },
      { x: 90, y: 545 },
      { x: 270, y: 545 },
    ],
    database: 84,
  },
];

const COLOUR = {
  yellow: { line: "#eaa700", fill: "#fcedc2", ink: "#965100" },
  cyan: { line: "#00bbcb", fill: "#dcfdff", ink: "#007080" },
};
const FADE = "transition-opacity duration-700 motion-reduce:transition-none";

/** What's on screen: the starting point, then the branches, the merge, and production's trip. */
const BRANCHED = 1;
const MERGED = 2;
const TRAVELLED = 3;

const chip = (name: string) => name.length * 8.6 + 24;
const rowWidth = (row: Model[]) => row.reduce((sum, { name }) => sum + chip(name) + 8, -8);

function cardSize({ cards }: Layout, id: CardId) {
  const { rows } = cards[id];
  return { width: Math.max(...rows.map(rowWidth)) + 30, height: rows.length * 40 + 24 };
}

function edgePath(layout: Layout, from: CardId, to: CardId) {
  const a = layout.cards[from];
  const b = layout.cards[to];
  if (layout.id === "tall") {
    const start = a.y + cardSize(layout, from).height / 2;
    const end = b.y - cardSize(layout, to).height / 2 - 10;
    const x = to === "main" ? b.x + (a.x < b.x ? -62 : 62) : b.x;
    const out = from === "start" ? a.x + (b.x < a.x ? -26 : 26) : a.x;
    const middle = (start + end) / 2;
    return `M${out} ${start}C${out} ${middle} ${x} ${middle} ${x} ${end}`;
  }
  const start = a.x + cardSize(layout, from).width / 2;
  const end = b.x - cardSize(layout, to).width / 2 - 10;
  const middle = (start + end) / 2;
  const out = from === "start" ? a.y + (b.y < a.y ? -14 : 14) : a.y;
  const into = to === "main" ? b.y + (a.y < b.y ? -15 : 15) : b.y;
  return `M${start} ${out}C${middle} ${out} ${middle} ${into} ${end} ${into}`;
}

/** Production's trip, from card to card, along the branch it takes. */
function tripPath({ id, cards: { start, like, main } }: Layout) {
  const curve = (a: Point, b: Point) => {
    if (id === "tall") {
      const middle = (a.y + b.y) / 2;
      return `C${a.x} ${middle} ${b.x} ${middle} ${b.x} ${b.y}`;
    }
    const middle = (a.x + b.x) / 2;
    return `C${middle} ${a.y} ${middle} ${b.y} ${b.x} ${b.y}`;
  };
  return `M${start.x} ${start.y}${curve(start, like)}${curve(like, main)}`;
}

function ContractCard({ layout, id, opacity }: { layout: Layout; id: CardId; opacity: number }) {
  const { x, y, rows } = layout.cards[id];
  const { width, height } = cardSize(layout, id);
  const main = id === "main";
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity} className={FADE}>
      {main ? (
        <>
          <rect
            x={-width / 2 - 12}
            y={-height / 2 - 12}
            width={width + 24}
            height={height + 24}
            rx={30}
            fill={`url(#orm-spectrum-${layout.id})`}
            opacity={0.6}
            filter={`url(#orm-halo-${layout.id})`}
          />
          <rect
            x={-width / 2 - 2}
            y={-height / 2 - 2}
            width={width + 4}
            height={height + 4}
            rx={18}
            fill={`url(#orm-spectrum-${layout.id})`}
          />
        </>
      ) : null}
      <rect
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        rx={16}
        fill="#fff"
        filter={main ? undefined : `url(#orm-lift-${layout.id})`}
      />
      {rows.map((row, index) => {
        let left = -rowWidth(row) / 2;
        const middle = (index - (rows.length - 1) / 2) * 40;
        return row.map(({ name, accent }) => {
          const from = left;
          left += chip(name) + 8;
          return (
            <g key={name}>
              <rect
                x={from}
                y={middle - 16}
                width={chip(name)}
                height={32}
                rx={9}
                fill={accent ? COLOUR[accent].fill : "#f5f5f4"}
                stroke={accent ? COLOUR[accent].line : "none"}
                strokeWidth={1.25}
              />
              <text
                x={from + chip(name) / 2}
                y={middle + 5.5}
                textAnchor="middle"
                fontSize={15.5}
                fontWeight={accent ? 600 : 500}
                fill={accent ? COLOUR[accent].ink : "#3a3b3c"}
              >
                {name}
              </text>
            </g>
          );
        });
      })}
      {main ? (
        <g transform={`translate(${width / 2 - 62} ${height / 2 + 4})`}>
          <rect
            x={-42}
            y={-15}
            width={84}
            height={30}
            rx={15}
            fill="#fff"
            filter={`url(#orm-lift-${layout.id})`}
          />
          <circle cx={-27} r={10.5} fill="#151515" />
          <g
            fill="none"
            stroke="#fff"
            strokeWidth={1.3}
            transform="translate(-32.5 -5.5) scale(0.7)"
          >
            <circle cx={5} cy={3} r={1.8} />
            <circle cx={5} cy={13} r={1.8} />
            <circle cx={11.5} cy={5} r={1.8} />
            <path d="M5 4.8v6.4M11.5 6.8c0 2.6-6.5 1.8-6.5 4" />
          </g>
          <text x={10} y={5.5} textAnchor="middle" fontSize={15} fontWeight={600} fill="#151515">
            main
          </text>
        </g>
      ) : null}
    </g>
  );
}

function Graph({ layout, step, trip }: { layout: Layout; step: number; trip: number }) {
  const line = useRef<SVGPathElement>(null);
  const database = useRef<SVGGElement>(null);
  const { id, size, cards, pills, className } = layout;
  const lift = (cardId: CardId) => cardSize(layout, cardId).height / 2 + layout.database / 2 - 8;
  const endLift = lift("main");
  const startLift = lift("start");
  const rest = { x: cards.main.x, y: cards.main.y - endLift };

  useEffect(() => {
    if (!line.current || !database.current) return;
    const { x, y } = line.current.getPointAtLength(line.current.getTotalLength() * trip);
    const up = startLift + (endLift - startLift) * trip;
    database.current.setAttribute("transform", `translate(${x} ${y - up})`);
  }, [trip, startLift, endLift]);

  const opacityOf = (taken: boolean, from: number) =>
    step < from ? 0 : step >= TRAVELLED && !taken ? 0.5 : 1;
  const changes: Accent[] = [];
  if (trip > 0.42) changes.push("yellow");
  if (trip > 0.92) changes.push("cyan");
  const label = 104 + changes.length * 16;
  const labelY = -layout.database / 2 - 28;

  return (
    <svg viewBox={`0 0 ${size.x} ${size.y}`} aria-hidden className={cn("h-auto w-full", className)}>
      <defs>
        <linearGradient id={`orm-spectrum-${id}`}>
          <stop offset="0" stopColor="#01d7e4" />
          <stop offset="0.52" stopColor="#f3c306" />
          <stop offset="1" stopColor="#f34a60" />
        </linearGradient>
        <filter id={`orm-halo-${id}`} x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id={`orm-lift-${id}`} x="-20%" y="-40%" width="140%" height="200%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#151515" floodOpacity="0.16" />
        </filter>
        <marker
          id={`orm-head-${id}`}
          viewBox="0 0 12 12"
          refX={7}
          refY={6}
          markerWidth={3.6}
          markerHeight={3.6}
          orient="auto"
        >
          <path
            d="M2 1.5 L7.5 6 L2 10.5"
            fill="none"
            stroke="context-stroke"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </marker>
      </defs>
      <path ref={line} d={tripPath(layout)} fill="none" />
      {EDGES.map(({ from, to, accent, taken }) => (
        <g
          key={`${from}-${to}`}
          fill="none"
          opacity={opacityOf(taken, to === "main" ? MERGED : BRANCHED)}
          className={FADE}
        >
          <path
            d={edgePath(layout, from, to)}
            stroke="#fff"
            strokeWidth={9}
            strokeLinecap="round"
          />
          <path
            d={edgePath(layout, from, to)}
            stroke={COLOUR[accent].line}
            strokeWidth={5}
            markerEnd={`url(#orm-head-${id})`}
          />
        </g>
      ))}
      <ContractCard layout={layout} id="start" opacity={1} />
      <ContractCard layout={layout} id="like" opacity={opacityOf(true, BRANCHED)} />
      <ContractCard layout={layout} id="message" opacity={opacityOf(false, BRANCHED)} />
      <ContractCard layout={layout} id="main" opacity={opacityOf(true, MERGED)} />
      {EDGES.map(({ from, to, name, accent, taken }, index) => {
        const width = name.length * 8.8 + 44;
        const lit = taken && step >= TRAVELLED;
        return (
          <g
            key={`${from}-${to}`}
            transform={`translate(${pills[index].x} ${pills[index].y})`}
            opacity={opacityOf(taken, to === "main" ? MERGED : BRANCHED)}
            className={FADE}
          >
            <rect
              x={-width / 2}
              y={-17}
              width={width}
              height={34}
              rx={17}
              fill="#151515"
              stroke={lit ? COLOUR[accent].line : "#151515"}
              strokeWidth={2.5}
            />
            <circle cx={-width / 2 + 18} r={4.5} fill={COLOUR[accent].line} />
            <text
              x={9}
              y={5}
              textAnchor="middle"
              fontSize={14.5}
              fill="#fff"
              className="studio-mono"
            >
              {name}
            </text>
          </g>
        );
      })}
      <g ref={database} transform={`translate(${rest.x} ${rest.y})`}>
        <image
          href="/illustrations/orm/database.webp"
          x={-layout.database / 2}
          y={-layout.database / 2}
          width={layout.database}
          height={layout.database}
        />
        <g transform={`translate(0 ${labelY})`}>
          <rect
            x={-label / 2}
            width={label}
            height={30}
            rx={15}
            fill="#fff"
            filter={`url(#orm-lift-${id})`}
          />
          <text x={-label / 2 + 14} y={20.5} fontSize={15} fontWeight={600} fill="#151515">
            {ormMerging.database}
          </text>
          {changes.map((accent, index) => (
            <rect
              key={accent}
              x={-label / 2 + 98 + index * 16}
              y={10}
              width={10}
              height={10}
              rx={3.5}
              fill={COLOUR[accent].line}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** How long each step stays, so that there's time to read its caption. */
const HOLD_MS = [2200, 3400, 2400];
const STEPS = ormMerging.steps;

/**
 * The launch film's world, cut down to one story: two branches merge into main,
 * and production takes its own path there. It plays once, and then the visitor
 * can step through it or play it again.
 */
export function MigrationPaths() {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const travelling = useRef<ReturnType<typeof animate>>(undefined);
  const used = useRef(false);
  const [step, setStep] = useState(TRAVELLED);
  const [trip, setTrip] = useState(1);

  const halt = useCallback(() => {
    clearTimeout(timer.current);
    travelling.current?.stop();
  }, []);

  const show = useCallback(
    (next: number, playOn: boolean) => {
      halt();
      setStep(next);
      if (next < TRAVELLED) {
        setTrip(0);
        if (playOn) timer.current = setTimeout(() => show(next + 1, true), HOLD_MS[next]);
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTrip(1);
        return;
      }
      setTrip(0);
      travelling.current = animate(0, 1, {
        duration: 3.2,
        ease: [0.5, 0, 0.2, 1],
        onUpdate: setTrip,
      });
    },
    [halt],
  );

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let played = false;
    const stop = observeAnimationActivity(element, (active) => {
      if (used.current) return;
      if (active && !played) {
        played = true;
        show(0, true);
      } else if (!active) {
        halt();
        setStep(TRAVELLED);
        setTrip(1);
      }
    });
    return () => {
      stop();
      halt();
    };
  }, [halt, show]);

  const choose = (next: number, playOn = false) => {
    used.current = true;
    show(next, playOn);
  };

  const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#121212]";
  return (
    <div
      ref={root}
      className="relative overflow-hidden rounded-2xl bg-[url(/illustrations/orm/landscape.jpg)] bg-cover bg-[position:50%_62%] shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)]"
    >
      <div className="relative z-10 flex flex-col gap-5 p-5 sm:p-8 lg:absolute lg:inset-x-0 lg:top-0 lg:flex-row lg:items-start lg:justify-between">
        <p
          aria-live="polite"
          className="min-h-[3.9em] max-w-[34ch] text-balance font-heading text-xl font-medium leading-[1.3] text-[#121212] sm:text-[1.625rem] lg:min-h-0"
        >
          {STEPS[step]}
        </p>
        <div className="flex shrink-0 items-center gap-3 rounded-full bg-white/85 py-1.5 pl-4 pr-1.5 shadow-[0_8px_20px_-10px_rgba(18,18,18,0.4)] max-lg:self-start">
          <div role="group" aria-label="Steps" className="flex">
            {STEPS.map((caption, index) => (
              <button
                key={caption}
                type="button"
                aria-label={`Step ${index + 1}: ${caption}`}
                aria-current={step === index ? "step" : undefined}
                onClick={() => choose(index)}
                className={cn("group flex h-9 w-9 cursor-pointer items-center px-1", focus)}
              >
                <span
                  className={cn(
                    "h-1.5 w-full rounded-full transition-colors",
                    index <= step ? "bg-[#121212]" : "bg-black/20 group-hover:bg-black/40",
                  )}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => choose(0, true)}
            className={cn(
              "flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#121212] px-4 text-sm font-semibold text-white hover:bg-[#3a3b3c]",
              focus,
            )}
          >
            <RotateCcw aria-hidden className="size-4" />
            Replay
          </button>
        </div>
      </div>
      {LAYOUTS.map((layout) => (
        <Graph key={layout.id} layout={layout} step={step} trip={trip} />
      ))}
    </div>
  );
}
