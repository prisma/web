"use client";

import { animate } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { ormMerging } from "@/components/product/content/orm";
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
      like: { x: 530, y: 238, rows: [[USER, POST, LIKE]] },
      message: { x: 530, y: 460, rows: [[USER, POST, MESSAGE]] },
      main: { x: 995, y: 330, rows: [[USER, POST, LIKE, MESSAGE]] },
    },
    pills: [
      { x: 322, y: 280 },
      { x: 312, y: 395 },
      { x: 738, y: 280 },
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
      { x: 98, y: 245 },
      { x: 262, y: 245 },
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

/** What's on screen: the starting point, then the branches, then each one merged. */
const BRANCHED = 1;
const FIRST_MERGED = 2;
const BOTH_MERGED = 3;
/** The contract that main is on, at each step. */
const MAIN_AT: CardId[] = ["start", "start", "like", "main"];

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

/** Marks the contract that main is on. */
function MainTag({
  layout,
  card,
  className,
  opacity,
}: {
  layout: Layout;
  card: CardId;
  className: string;
  opacity?: number;
}) {
  const { width, height } = cardSize(layout, card);
  const { x, y } = layout.cards[card];
  const side = layout.id === "tall" ? -(width / 2 - 34) : width / 2 - 34;
  return (
    <g
      className={className}
      opacity={opacity}
      style={{ transform: `translate(${x + side}px, ${y + height / 2 + 4}px)` }}
    >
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
      <g fill="none" stroke="#fff" strokeWidth={1.3} transform="translate(-32.5 -5.5) scale(0.7)">
        <circle cx={5} cy={3} r={1.8} />
        <circle cx={5} cy={13} r={1.8} />
        <circle cx={11.5} cy={5} r={1.8} />
        <path d="M5 4.8v6.4M11.5 6.8c0 2.6-6.5 1.8-6.5 4" />
      </g>
      <text x={10} y={5.5} textAnchor="middle" fontSize={15} fontWeight={600} fill="#151515">
        main
      </text>
    </g>
  );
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

  const opacityOf = (from: number) => (step < from ? 0 : 1);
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
      {EDGES.map(({ from, to, accent }) => (
        <g
          key={`${from}-${to}`}
          fill="none"
          opacity={opacityOf(to === "main" ? BOTH_MERGED : BRANCHED)}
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
      <ContractCard layout={layout} id="like" opacity={opacityOf(BRANCHED)} />
      <ContractCard layout={layout} id="message" opacity={opacityOf(BRANCHED)} />
      <ContractCard layout={layout} id="main" opacity={opacityOf(BOTH_MERGED)} />
      {EDGES.map(({ from, to, name, accent, taken }, index) => {
        const width = name.length * 8.8 + 44;
        const lit = taken && trip > (to === "main" ? 1.05 : 0.05);
        return (
          <g
            key={`${from}-${to}`}
            transform={`translate(${pills[index].x} ${pills[index].y})`}
            opacity={opacityOf(to === "main" ? BOTH_MERGED : BRANCHED)}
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
      {tall ? (
        [...new Set(MAIN_AT)].map((card) => (
          <MainTag
            key={card}
            layout={layout}
            card={card}
            opacity={MAIN_AT[step] === card ? 1 : 0}
            className={FADE}
          />
        ))
      ) : (
        <MainTag
          layout={layout}
          card={MAIN_AT[step]}
          className="transition-transform duration-700 ease-in-out motion-reduce:transition-none"
        />
      )}
      {tall ? null : production}
    </svg>
  );
}

/** How long each step stays, so that there's time to read its caption. */
const HOLD_MS = [5000, 6500, 7500];
const LAST_HOLD_MS = 3500;
/** How far production has got at each step, in legs of its trip. */
const TRIP_AT = [0, 0, 1, 2];
/** It waits until this much of it is on screen, or until it fills this much of the screen. */
const MOSTLY = 0.75;
const STEPS = ormMerging.steps;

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
  const [step, setStep] = useState(BOTH_MERGED);
  const [trip, setTrip] = useState(TRIP_AT[BOTH_MERGED]);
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
      if (playOn) setEnded(false);
      if (playOn && next < BOTH_MERGED) {
        timer.current = setTimeout(() => show(next + 1, true), HOLD_MS[next]);
      }
      if (next < FIRST_MERGED || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTrip(TRIP_AT[next]);
        if (playOn && next === BOTH_MERGED) end();
        return;
      }
      setTrip(from);
      travelling.current = animate(from, TRIP_AT[next], {
        delay: 1.6,
        duration: 2.2,
        ease: [0.5, 0, 0.2, 1],
        onUpdate: setTrip,
        onComplete: () => {
          if (next < BOTH_MERGED) return;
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
  const atEnd = step === BOTH_MERGED && trip === TRIP_AT[BOTH_MERGED];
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

  const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#121212]";
  return (
    <div
      ref={root}
      className="relative h-full bg-[url(/illustrations/orm/landscape.jpg)] bg-cover bg-[position:50%_62%]"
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
            onClick={press}
            className={cn(
              "flex h-9 w-[6.75rem] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#121212] px-4 text-sm font-semibold text-white hover:bg-[#3a3b3c]",
              focus,
            )}
          >
            <Icon aria-hidden className="size-4" />
            {action}
          </button>
        </div>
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
      className="h-[calc((100vw_-_2rem)*2.362_+_12.5rem)] sm:h-[calc((100vw_-_4rem)*2.362_+_13.5rem)] md:h-[calc((100vw_-_4rem)*0.467_+_15rem)] lg:aspect-[1200/560] lg:h-auto"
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
