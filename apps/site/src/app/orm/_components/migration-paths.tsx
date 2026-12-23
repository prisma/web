"use client";

import { animate } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  GitBranch,
  GitMerge,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { ormMerging, type MergingOperation } from "@/components/product/content/orm";
import { cn } from "@/lib/utils";
import { NoMoreFiles } from "./no-more-files";
import { TurningPage } from "./page-turn";

/* fixed-colour-begin: white cards over a landscape, the same in both themes */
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

const EDGES: {
  from: CardId;
  to: CardId;
  name: string;
  accent: Accent;
  shownFrom: number;
  taken: boolean;
}[] = [
  { from: "start", to: "like", name: "add_like", accent: "yellow", shownFrom: 2, taken: true },
  { from: "start", to: "message", name: "add_message", accent: "cyan", shownFrom: 4, taken: false },
  { from: "like", to: "main", name: "bob_merge", accent: "cyan", shownFrom: 8, taken: true },
];

const LAYOUTS: Layout[] = [
  {
    id: "wide",
    className: "hidden md:block",
    size: { x: 1200, y: 560 },
    cards: {
      start: { x: 448, y: 330, rows: [[USER, POST]] },
      like: { x: 752, y: 252, rows: [[USER, POST, LIKE]] },
      message: { x: 752, y: 478, rows: [[USER, POST, MESSAGE]] },
      main: {
        x: 1070,
        y: 350,
        rows: [
          [USER, POST],
          [LIKE, MESSAGE],
        ],
      },
    },
    pills: [
      { x: 576, y: 293 },
      { x: 590, y: 408 },
      { x: 922, y: 296 },
    ],
    database: 104,
  },
  {
    id: "tall",
    className: "md:hidden",
    size: { x: 360, y: 665 },
    cards: {
      start: { x: 180, y: 128, rows: [[USER, POST]] },
      like: { x: 98, y: 356, rows: [[USER, POST], [LIKE]] },
      message: { x: 262, y: 356, rows: [[USER, POST], [MESSAGE]] },
      main: {
        x: 190,
        y: 586,
        rows: [
          [USER, POST],
          [LIKE, MESSAGE],
        ],
      },
    },
    pills: [
      { x: 98, y: 205 },
      { x: 262, y: 205 },
      { x: 66, y: 440 },
    ],
    database: 60,
  },
];

const COLOUR = {
  yellow: { line: "#eaa700", fill: "#fcedc2", ink: "#965100" },
  cyan: { line: "#00bbcb", fill: "#dcfdff", ink: "#007080" },
};
const FADE = "transition-opacity duration-700 motion-reduce:transition-none";
const MOVE =
  "transition-[transform,opacity] duration-700 ease-in-out motion-reduce:transition-none";

/** How many of the operations have happened when each part of the picture appears. */
const SHOWN_FROM: Record<CardId, number> = { start: 0, like: 2, message: 4, main: 7 };
const LAST = ormMerging.steps.length;
/** The contract that main is on, after each operation. */
const MAIN_AT: CardId[] = [
  "start",
  "start",
  "start",
  "start",
  "start",
  "like",
  "like",
  "like",
  "like",
  "main",
  "main",
];
const TOPICS: { name: string; card: CardId; created: number; merged: number }[] = [
  { name: ormMerging.steps[0].operation.name, card: "like", created: 1, merged: 5 },
  { name: ormMerging.steps[2].operation.name, card: "message", created: 3, merged: 9 },
];
const NOT_TAKEN = 0.3;
/** Where a topic branch is: beside main, then on its own change, then on the one with both. */
function topicCardAt(card: CardId, step: number): CardId {
  if (step < SHOWN_FROM[card]) return "start";
  return card === "message" && step >= SHOWN_FROM.main ? "main" : card;
}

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

/** One leg of production's trip, from the middle of one card to the next. */
function legPath({ id, cards }: Layout, from: CardId, to: CardId) {
  const a = cards[from];
  const b = cards[to];
  if (id === "tall") {
    const middle = (a.y + b.y) / 2;
    return `M${a.x} ${a.y}C${a.x} ${middle} ${b.x} ${middle} ${b.x} ${b.y}`;
  }
  const middle = (a.x + b.x) / 2;
  return `M${a.x} ${a.y}C${middle} ${a.y} ${middle} ${b.y} ${b.x} ${b.y}`;
}

/** SVG can't measure its text before it's drawn, so this estimates it from the letters. */
const tagWidth = (name: string) =>
  [...name].reduce((sum, letter) => sum + (LETTER_WIDTH[letter] ?? 8.7), 46);
const LETTER_WIDTH: Record<string, number> = { i: 4.5, l: 4.5, "/": 4.5, m: 13.5 };

/** A git branch, on the contract that it's at. */
function BranchTag({
  layout,
  name,
  at,
  className,
  opacity = 1,
}: {
  layout: Layout;
  name: string;
  at: Point;
  className: string;
  opacity?: number;
}) {
  const width = tagWidth(name);
  return (
    <g
      className={className}
      opacity={opacity}
      style={{ transform: `translate(${at.x}px, ${at.y}px)` }}
    >
      <rect
        x={-width / 2}
        y={-15}
        width={width}
        height={30}
        rx={15}
        fill="#fff"
        filter={`url(#orm-lift-${layout.id})`}
      />
      <circle cx={-width / 2 + 15} r={10.5} fill="#151515" />
      <g
        fill="none"
        stroke="#fff"
        strokeWidth={1.3}
        transform={`translate(${-width / 2 + 9.5} -5.5) scale(0.7)`}
      >
        <circle cx={5} cy={3} r={1.8} />
        <circle cx={5} cy={13} r={1.8} />
        <circle cx={11.5} cy={5} r={1.8} />
        <path d="M5 4.8v6.4M11.5 6.8c0 2.6-6.5 1.8-6.5 4" />
      </g>
      <text x={11} y={5.5} textAnchor="middle" fontSize={15} fontWeight={600} fill="#151515">
        {name}
      </text>
    </g>
  );
}

function mainTagAt(layout: Layout, card: CardId): Point {
  const { width, height } = cardSize(layout, card);
  const { x, y } = layout.cards[card];
  const side = width / 2 - 34;
  return { x: x + (layout.id === "tall" ? -side - 8 : side), y: y + height / 2 + 4 };
}

/** A new branch starts beside main, and moves on with its first migration. */
function topicTagAt(layout: Layout, card: CardId): Point {
  const { x, y } = layout.cards[card];
  const below = y + cardSize(layout, card).height / 2 + 4;
  if (card !== "start") {
    const apart = layout.id === "tall" ? 5 : 0;
    return { x: card === "like" ? x - apart : x + apart, y: below };
  }
  return layout.id === "tall" ? { x: x + 84, y: below } : { x, y: below + 36 };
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
    </g>
  );
}

function Graph({ layout, step, trip }: { layout: Layout; step: number; trip: number }) {
  const firstLeg = useRef<SVGPathElement>(null);
  const secondLeg = useRef<SVGPathElement>(null);
  const database = useRef<SVGGElement>(null);
  const { id, size, cards, pills, className } = layout;
  const lift = (cardId: CardId) => cardSize(layout, cardId).height / 2 + layout.database / 2 - 8;
  const lifts = [lift("start"), lift("like"), lift("main")];
  const [fromLift, toLift] = trip <= 1 ? lifts : lifts.slice(1);
  const rest = { x: cards.main.x, y: cards.main.y - lifts[2] };

  useEffect(() => {
    const leg = trip <= 1 ? firstLeg.current : secondLeg.current;
    if (!leg || !database.current) return;
    const along = trip <= 1 ? trip : trip - 1;
    const { x, y } = leg.getPointAtLength(leg.getTotalLength() * along);
    const up = fromLift + (toLift - fromLift) * along;
    database.current.setAttribute("transform", `translate(${x} ${y - up})`);
  }, [trip, fromLift, toLift]);

  const opacityOf = (card: CardId, onRoute = true) => {
    if (step < SHOWN_FROM[card]) return 0;
    return onRoute || trip <= 1 ? 1 : NOT_TAKEN;
  };
  const opacityOfEdge = ({ shownFrom, taken }: (typeof EDGES)[number]) => {
    if (step < shownFrom) return 0;
    return taken || trip <= 1 ? 1 : NOT_TAKEN;
  };
  const changes: Accent[] = [];
  if (trip > 0.9) changes.push("yellow");
  if (trip > 1.9) changes.push("cyan");
  const label = 104 + changes.length * 16;
  const labelY = -layout.database / 2 - 28;
  const tall = id === "tall";
  const production = (
    <g ref={database} transform={`translate(${rest.x} ${rest.y})`}>
      <image
        href="/illustrations/orm/database.webp"
        x={-layout.database / 2}
        y={-layout.database / 2}
        width={layout.database}
        height={layout.database}
      />
      <g
        transform={`translate(0 ${labelY})`}
        opacity={tall && trip % 1 !== 0 ? 0 : 1}
        className="transition-opacity duration-200 motion-reduce:transition-none"
      >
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
  );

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
        {(["yellow", "cyan"] as const).map((accent) => (
          <marker
            key={accent}
            id={`orm-head-${id}-${accent}`}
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
              stroke={COLOUR[accent].line}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
        ))}
      </defs>
      <path ref={firstLeg} d={legPath(layout, "start", "like")} fill="none" />
      <path ref={secondLeg} d={legPath(layout, "like", "main")} fill="none" />
      {EDGES.map(({ from, to, accent, ...edge }) => (
        <g
          key={`${from}-${to}`}
          fill="none"
          opacity={opacityOfEdge({ from, to, accent, ...edge })}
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
            markerEnd={`url(#orm-head-${id}-${accent})`}
          />
        </g>
      ))}
      {/* On phones its way leads past the cards and the names, so it goes behind them. */}
      {tall ? production : null}
      <ContractCard layout={layout} id="start" opacity={1} />
      <ContractCard layout={layout} id="like" opacity={opacityOf("like")} />
      <ContractCard layout={layout} id="message" opacity={opacityOf("message", false)} />
      <ContractCard layout={layout} id="main" opacity={opacityOf("main")} />
      {EDGES.map((edge, index) => {
        const { from, to, name, accent, taken } = edge;
        const width = name.length * 8.8 + 44;
        const lit = taken && trip > (to === "main" ? 1.05 : 0.05);
        return (
          <g
            key={`${from}-${to}`}
            transform={`translate(${pills[index].x} ${pills[index].y})`}
            opacity={opacityOfEdge(edge)}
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
      {TOPICS.map(({ name, card, created, merged }) => (
        <BranchTag
          key={name}
          layout={layout}
          name={name}
          at={topicTagAt(layout, topicCardAt(card, step))}
          opacity={step >= created && step < merged ? 1 : 0}
          className={MOVE}
        />
      ))}
      {tall ? (
        [...new Set(MAIN_AT)].map((card) => (
          <BranchTag
            key={card}
            layout={layout}
            name="main"
            at={mainTagAt(layout, card)}
            opacity={MAIN_AT[step] === card ? 1 : 0}
            className={FADE}
          />
        ))
      ) : (
        <BranchTag
          layout={layout}
          name="main"
          at={mainTagAt(layout, MAIN_AT[step])}
          className={MOVE}
        />
      )}
      {tall ? null : production}
    </svg>
  );
}

const HOLD_MS = 3200;
/** The picture stays on a deploy for this long after production arrives. */
const ARRIVED_MS = 2200;
const LAST_HOLD_MS = 15000;
/** How far production has got after each operation, in legs of its trip. */
const TRIP_AT = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2];
/** The title of a step, with the names of models set as code. */
const titleAt = (step: number) =>
  (step === 0 ? ormMerging.start : ormMerging.steps[step - 1].title)
    .split("`")
    .map((part, index) =>
      index % 2 ? (
        <span key={index} className="studio-mono text-[0.92em]">
          {part}
        </span>
      ) : (
        part
      ),
    );
/** It waits until this much of it is on screen, or until it fills this much of the screen. */
const MOSTLY = 0.75;
const ICONS: Record<MergingOperation["kind"], LucideIcon> = {
  branch: GitBranch,
  migration: Database,
  merge: GitMerge,
  deploy: Rocket,
};

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#121212]";

/** At either end it stays focusable, so that keyboard users don't lose their place. */
function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full text-[#121212]",
        disabled ? "cursor-default opacity-30" : "cursor-pointer hover:bg-black/[0.07]",
        FOCUS,
        "focus-visible:-outline-offset-2",
      )}
    >
      {children}
    </button>
  );
}

/**
 * The launch film's world, cut down to one story: two branches merge into main,
 * one after the other, and production follows each time. It plays once, and then the visitor
 * can step through it or play it again.
 */
function Film({ onFinished }: { onFinished: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const travelling = useRef<ReturnType<typeof animate>>(undefined);
  const used = useRef(false);
  const finished = useRef(false);
  const [step, setStep] = useState(LAST);
  const [trip, setTrip] = useState(TRIP_AT[LAST]);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);

  const halt = useCallback(() => {
    clearTimeout(timer.current);
    travelling.current?.stop();
  }, []);

  const show = useCallback(
    (next: number, playOn: boolean, from = TRIP_AT[Math.max(0, next - 1)]) => {
      const end = () => {
        setPlaying(false);
        setEnded(true);
      };
      halt();
      setStep(next);
      setPlaying(playOn);
      setEnded(!playOn && next === LAST);
      const before = TRIP_AT[Math.max(0, next - 1)];
      const travels = TRIP_AT[next] !== before;
      const playNext = (after: number) => {
        if (playOn) timer.current = setTimeout(() => show(next + 1, true), after);
      };
      if (!travels || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTrip(TRIP_AT[next]);
        if (next < LAST) playNext(HOLD_MS);
        else if (playOn) end();
        return;
      }
      setTrip(from);
      travelling.current = animate(from, TRIP_AT[next], {
        delay: 0.8,
        duration: 2.2,
        ease: [0.5, 0, 0.2, 1],
        onUpdate: setTrip,
        onComplete: () => {
          if (next < LAST) {
            playNext(ARRIVED_MS);
            return;
          }
          finished.current = true;
          if (!playOn) return;
          timer.current = setTimeout(() => {
            end();
            onFinished();
          }, LAST_HOLD_MS);
        },
      });
    },
    [halt, onFinished],
  );

  useEffect(() => {
    const element = root.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let started = false;
    const rewind = () => {
      halt();
      started = false;
      setPlaying(false);
      setStep(0);
      setTrip(0);
    };
    rewind();
    const observer = new IntersectionObserver(
      ([{ isIntersecting, intersectionRatio, intersectionRect, rootBounds }]) => {
        if (used.current || finished.current) return;
        if (!isIntersecting) {
          rewind();
          return;
        }
        const inView =
          intersectionRatio >= MOSTLY ||
          (rootBounds !== null && intersectionRect.height >= rootBounds.height * MOSTLY);
        if (!inView || started) return;
        started = true;
        show(0, true);
      },
      { threshold: Array.from({ length: 21 }, (_, index) => index / 20) },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      halt();
    };
  }, [halt, show]);

  const choose = (next: number) => {
    used.current = true;
    show(next, false);
  };
  const atEnd = step === LAST && trip === TRIP_AT[LAST];
  const press = () => {
    used.current = true;
    if (playing) {
      halt();
      setPlaying(false);
    } else if (atEnd) {
      show(0, true);
    } else {
      show(step, true, trip);
    }
  };
  const [Icon, action] = playing
    ? ([Pause, "Pause"] as const)
    : ended && atEnd
      ? ([RotateCcw, "Replay"] as const)
      : ([Play, "Play"] as const);

  return (
    <div
      ref={root}
      className="relative h-full bg-[url(/illustrations/orm/landscape.jpg)] bg-cover bg-[position:50%_62%]"
    >
      {/* On narrow screens it stays under the menu while the taller picture scrolls past, if there's room for both. */}
      <div className="relative z-10 p-4 sm:p-6 max-lg:[@media(min-height:36rem)]:sticky max-lg:[@media(min-height:36rem)]:top-[4.5rem] max-lg:rounded-b-2xl max-lg:bg-white/70 max-lg:backdrop-blur-md lg:absolute lg:inset-x-0 lg:top-0 xl:p-8">
        <div className="flex flex-col gap-2.5 md:gap-4 lg:flex-row lg:items-start lg:justify-between">
          <p
            aria-live="polite"
            className="min-h-[2.6em] max-w-[40ch] text-balance font-heading text-[1.0625rem] font-medium leading-[1.3] text-[#121212] sm:text-xl lg:min-h-[2.6em] lg:text-2xl"
          >
            {titleAt(step)}
          </p>
          <div className="flex shrink-0 items-center gap-2 self-start rounded-full bg-white/85 py-1.5 pl-3 pr-1.5 shadow-[0_8px_20px_-10px_rgba(18,18,18,0.4)]">
            <div role="group" aria-label="Steps" className="flex">
              {[ormMerging.start, ...ormMerging.steps.map(({ title }) => title)].map(
                (title, index) => (
                  <button
                    key={title}
                    type="button"
                    aria-label={`Step ${index + 1}: ${title.replaceAll("`", "")}`}
                    aria-current={step === index ? "step" : undefined}
                    onClick={() => choose(index)}
                    className={cn(
                      "group flex h-9 w-[0.9rem] cursor-pointer items-center px-0.5 max-[359px]:w-[0.6rem] sm:w-6",
                      FOCUS,
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-full rounded-full transition-colors",
                        index <= step ? "bg-[#121212]" : "bg-black/20 group-hover:bg-black/40",
                      )}
                    />
                  </button>
                ),
              )}
            </div>
            <div className="flex items-center gap-1">
              <StepButton
                label="Back one step"
                disabled={step === 0}
                onClick={() => choose(step - 1)}
              >
                <ChevronLeft aria-hidden className="size-5" />
              </StepButton>
              <button
                type="button"
                onClick={press}
                aria-label={action}
                className={cn(
                  "flex h-9 w-9 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#121212] text-sm font-semibold text-white hover:bg-[#3a3b3c] sm:w-[6.75rem]",
                  FOCUS,
                )}
              >
                <Icon aria-hidden className="size-4" />
                <span className="max-sm:hidden">{action}</span>
              </button>
              <StepButton
                label="Forward one step"
                disabled={step === LAST}
                onClick={() => choose(step + 1)}
              >
                <ChevronRight aria-hidden className="size-5" />
              </StepButton>
            </div>
          </div>
        </div>
        {/* Beside the picture it reads downwards. On narrow screens only the newest are listed. */}
        <ol className="mt-2 md:mt-4 flex h-12 md:h-[6.25rem] flex-col-reverse justify-end gap-1 lg:mt-1 lg:h-auto lg:w-[17rem] lg:flex-col lg:justify-start xl:mt-3 xl:w-[20.5rem] xl:gap-1.5">
          {ormMerging.steps
            .slice(0, step)
            .map(({ operation: { kind, does, name, into, note } }, index) => {
              const OperationIcon = ICONS[kind];
              return (
                <li
                  key={index}
                  className={cn(
                    "flex items-start gap-2.5 rounded-xl px-3 py-1.5 text-[0.8125rem] leading-[1.125rem] text-[#121212] transition duration-500 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none lg:max-xl:gap-2 lg:max-xl:px-2.5 lg:max-xl:py-[0.1875rem] lg:max-xl:text-xs lg:max-xl:leading-4",
                    step === index + 1
                      ? "bg-white shadow-[0_8px_20px_-10px_rgba(18,18,18,0.5)]"
                      : "bg-white/70",
                    index < step - 1 && "max-md:hidden",
                    index < step - 2 && "max-lg:hidden",
                  )}
                >
                  <OperationIcon aria-hidden className="mt-px size-4 shrink-0 lg:max-xl:size-3.5" />
                  <span>
                    {does} <span className="font-semibold">{name}</span> {into}
                    {note ? <span className="block text-[#3a3b3c]">{note}</span> : null}
                  </span>
                </li>
              );
            })}
        </ol>
      </div>
      {LAYOUTS.map((layout) => (
        <Graph key={layout.id} layout={layout} step={step} trip={trip} />
      ))}
    </div>
  );
}

/** The film, on a page that turns when it ends. The end of SQL files is on the other side. */
export function MigrationPaths() {
  const [turned, setTurned] = useState(false);
  const finish = useCallback(() => setTurned(true), []);
  return (
    <TurningPage
      className="h-[calc((100vw_-_2rem)*1.847_+_12.25rem)] max-[387px]:h-[calc((100vw_-_2rem)*1.847_+_14.5rem)] sm:h-[calc((100vw_-_4rem)*1.847_+_12.5rem)] md:h-[calc((100vw_-_4rem)*0.467_+_17.5rem)] lg:aspect-[1200/560] lg:h-auto"
      front={<Film onFinished={finish} />}
      through={null}
      back={<NoMoreFiles shown={turned} />}
      turned={turned}
      onTurn={setTurned}
      turnLabel="Turn the page to see what you'll never need again"
    />
  );
}
/* fixed-colour-end */
