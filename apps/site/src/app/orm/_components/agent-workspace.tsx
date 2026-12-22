"use client";

import { useEffect, useRef, useState } from "react";
import { Check, GitMerge, Pause, Play, X } from "lucide-react";
import { ormAgents } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

/**
 * The whole picture is a function of time. Agents finish in turn, one every
 * PERIOD seconds, and each finished migration flies to the graph. One step
 * across the graph is one PERIOD, so a thing at x = 3.5 happens at 3.5 periods.
 */
const PERIOD = 1.35;
const FLIGHT = 1;
const GROW = 0.5;
/** How long a database waits before it follows, and how long it takes. */
const LAG = 0.3;
const MOVE = 0.55;
/** A full frame, for the server and for people who've turned off motion. */
const STILL = 43.6;

/** The order in which the agents finish, so that it doesn't run down the list. */
const TURNS = { wide: [2, 5, 0, 6, 3, 7, 1, 4], narrow: [2, 0, 3, 1] };

type Track = "production" | "staging";
type Slot = { track: Track; from: number; pill: number; depth: 1 | 2 };

/**
 * Eight migrations, over and over. Most go to staging. Two are urgent, and go
 * straight to production, so staging falls out of sync until it takes them in.
 * Positions are measured from the start of the eight.
 */
const SLOTS: Slot[] = [
  { track: "staging", from: -2, pill: -0.95, depth: 1 },
  { track: "staging", from: -2, pill: -0.45, depth: 2 },
  { track: "production", from: -0.5, pill: 0.8, depth: 1 },
  { track: "staging", from: 1, pill: 2, depth: 1 },
  { track: "staging", from: 1, pill: 2.55, depth: 2 },
  { track: "production", from: 2, pill: 3.5, depth: 1 },
  { track: "staging", from: 4, pill: 5, depth: 1 },
  { track: "staging", from: 4, pill: 5.55, depth: 2 },
];
const ROUND = SLOTS.length;
/** Where one track is brought up to date from the other. */
const LINKS: { from: Track; at: number; to: number }[] = [
  { from: "staging", at: 1, to: 1.5 },
  { from: "production", at: 2, to: 3.5 },
  { from: "staging", at: 4, to: 4.5 },
  { from: "production", at: 5, to: 6.5 },
  { from: "staging", at: 7, to: 7.5 },
];
const STOPS: Record<Track, number[]> = {
  production: [1.5, 2, 4.5, 5, 7.5],
  staging: [0, 1, 3, 3.5, 4, 6, 6.5, 7],
};
/** From an urgent change on production, until staging has it too. */
const OUT_OF_SYNC = [
  [2, 3.5],
  [5, 6.5],
];

const TRACK_COLOUR: Record<Track, string> = { production: "#ffffff", staging: "#9ba3ad" };
const URGENT = "#ff7682";
const FEATURES = ["#01d7e4", "#f3c306"];

const { tasks, statuses, databases } = ormAgents;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
  const t = clamp(value);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};
const mod = (value: number, by: number) => ((value % by) + by) % by;
const taskAt = (index: number) => tasks[mod(index, tasks.length)];
const colourOf = (index: number) =>
  SLOTS[mod(index, ROUND)].track === "production" ? URGENT : FEATURES[mod(index, 2)];
/** Every third task has a mistake in it. */
const hasMistake = (index: number) => mod(index, 3) === 1;

type Status = keyof typeof statuses;

/** What the agent in one row is doing. */
function agentAt(time: number, row: number, turns: number[]) {
  const turn = turns.indexOf(row);
  const cycle = turns.length * PERIOD;
  const finished = Math.floor((time - 0.8 - turn * PERIOD) / cycle) + 1;
  const index = finished * turns.length + turn;
  const elapsed = time - (index * PERIOD - cycle + 0.8);
  const progress = elapsed / (cycle - 0.8);
  let status: Status = "working";
  if (time >= index * PERIOD) status = "merged";
  else if (progress > 0.76) status = "ready";
  else if (hasMistake(index) && progress > 0.54) status = "fixing";
  else if (hasMistake(index) && progress > 0.28) status = "mistake";
  return { index, status, progress: clamp(progress / 0.76), arrived: clamp(elapsed / 0.35) };
}

const RING = 2 * Math.PI * 9;

function Agent({ index, status, progress, arrived }: ReturnType<typeof agentAt>) {
  const done = status === "ready" || status === "merged";
  const wrong = status === "mistake" || status === "fixing";
  const Icon = status === "merged" ? GitMerge : status === "mistake" ? X : Check;
  return (
    <div
      className={cn(
        "flex h-full items-center gap-3 rounded-xl px-3 ring-1 ring-transparent",
        !done && !wrong && "bg-white shadow-[0_1px_2px_rgba(18,18,18,0.06)] ring-black/[0.05]",
        wrong && "bg-prism-red-50 ring-prism-red-200",
        done && "bg-[#e6f7ed] ring-[#b9e6cb]",
      )}
    >
      {status === "working" || status === "fixing" ? (
        <svg viewBox="0 0 24 24" className="size-6 shrink-0 -rotate-90">
          <circle cx={12} cy={12} r={9} fill="none" stroke="#e4e6e9" strokeWidth={3} />
          <circle
            cx={12}
            cy={12}
            r={9}
            fill="none"
            stroke={wrong ? "#d02344" : "#00a5b4"}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${RING * progress} ${RING}`}
          />
        </svg>
      ) : (
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full text-white",
            wrong ? "bg-prism-red-600" : "bg-[#12894a]",
          )}
        >
          <Icon className="size-4" />
        </span>
      )}
      <span className="min-w-0" style={{ opacity: arrived }}>
        <span className="block truncate text-[0.9375rem] font-medium leading-snug text-[#121212]">
          {taskAt(index).title}
        </span>
        <span
          className={cn(
            "block text-[0.8125rem] leading-snug",
            wrong ? "font-medium text-prism-red-700" : done ? "text-[#0b6b34]" : "text-[#646567]",
          )}
        >
          {statuses[status]}
        </span>
      </span>
    </div>
  );
}

type Box = { x: number; y: number; width: number; height: number };
type Layout = { graph: Box; rows: { x: number; y: number }[]; width: number; height: number };

const pillWidth = (name: string) => name.length * 8 + 38;

function Pill({
  index,
  x,
  y,
  scale = 1,
  opacity = 1,
}: {
  index: number;
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
}) {
  const { migration } = taskAt(index);
  const width = pillWidth(migration);
  const colour = colourOf(index);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <rect
        x={-width / 2 - 4}
        y={-19}
        width={width + 8}
        height={38}
        rx={19}
        fill={colour}
        opacity={0.16}
      />
      <rect
        x={-width / 2}
        y={-15}
        width={width}
        height={30}
        rx={15}
        fill="url(#orm-agents-pill)"
        stroke={colour}
        strokeWidth={1.75}
      />
      <circle cx={-width / 2 + 15} r={4} fill={colour} />
      <text x={8} y={4.5} textAnchor="middle" fontSize={13} fill="#fff" className="studio-mono">
        {migration}
      </text>
    </g>
  );
}

/** A line of the graph, and its glow. It grows from the middle, or from its start. */
function Line({
  d,
  colour,
  grown = 1,
  centred = false,
  width = 3,
}: {
  d: string;
  colour: string;
  grown?: number;
  centred?: boolean;
  width?: number;
}) {
  const shared = {
    d,
    fill: "none",
    stroke: colour,
    pathLength: 1,
    strokeDasharray: grown < 1 ? `${grown} 1` : undefined,
    strokeDashoffset: grown < 1 && centred ? (grown - 1) / 2 : undefined,
  };
  return (
    <>
      <path {...shared} strokeWidth={width + 7} opacity={0.14} />
      <path {...shared} strokeWidth={width} />
    </>
  );
}

/** Where a database is: it moves from stop to stop, a moment after each one appears. */
function positionOn(track: Track, time: number) {
  const round = Math.floor(time / PERIOD / ROUND);
  const stops = [round - 1, round].flatMap((r) => STOPS[track].map((stop) => r * ROUND + stop));
  const reached = stops.findLastIndex((stop) => time >= stop * PERIOD + LAG);
  const from = stops[Math.max(0, reached - 1)];
  const to = stops[Math.max(0, reached)];
  return from + (to - from) * ease((time - to * PERIOD - LAG) / MOVE);
}

function Database({ track, x, y, late }: { track: Track; x: number; y: number; late: boolean }) {
  const size = 64;
  const label = late ? databases.late : databases[track];
  const width = label.length * 7.3 + (late ? 40 : 26);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={44} fill="url(#orm-agents-halo)" />
      <image
        href={`/illustrations/orm/${track === "production" ? "database" : "database-staging"}.webp`}
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
      />
      <g transform={`translate(0 ${size / 2 - 2})`}>
        <rect x={-width / 2} width={width} height={25} rx={12.5} fill={late ? "#fcedc2" : "#fff"} />
        {late ? <circle cx={-width / 2 + 14} cy={12.5} r={4} fill="#d48700" /> : null}
        <text
          x={late ? 7 : 0}
          y={17}
          textAnchor="middle"
          fontSize={13.5}
          fontWeight={600}
          fill={late ? "#7a4200" : "#121212"}
        >
          {label}
        </text>
      </g>
    </g>
  );
}

/** The graph, and the migrations on their way to it. */
function Graph({ time, layout, turns }: { time: number; layout: Layout; turns: number[] }) {
  const { graph, rows, width, height } = layout;
  const narrow = graph.width < 600;
  const fit = graph.height / 500;
  const y: Record<Track, number> = {
    production: graph.y + graph.height * 0.34,
    staging: graph.y + graph.height * 0.6,
  };
  const depth = { production: [0, 98 * fit], staging: [0, 88 * fit, 156 * fit] };
  const step = narrow ? 92 : 118;
  const anchor = graph.x + graph.width * (narrow ? 0.62 : 0.8);
  const now = time / PERIOD;
  const camera = now - 0.55;
  const xOf = (position: number) => anchor + (position - camera) * step;
  const since = (position: number) => time - position * PERIOD;

  const firstRound = Math.floor((camera - (anchor - graph.x) / step - 3) / ROUND);
  const lastRound = Math.floor((now + 1) / ROUND);
  const rounds = Array.from({ length: lastRound - firstRound + 1 }, (_, i) => firstRound + i);
  const migrations = rounds.flatMap((round) =>
    SLOTS.map((slot, place) => {
      const index = round * ROUND + place;
      const { track } = slot;
      const up = track === "production" ? -1 : 1;
      return {
        index,
        track,
        from: xOf(round * ROUND + slot.from),
        to: xOf(index),
        pill: {
          x: xOf(round * ROUND + slot.pill),
          y: y[track] + up * depth[track][slot.depth],
        },
        colour: colourOf(index),
      };
    }),
  );
  const landed = migrations.filter(({ index }) => since(index) >= 0);
  const flying = migrations.filter(({ index }) => since(index) < 0 && since(index) > -FLIGHT);
  const links = rounds
    .flatMap((round) =>
      LINKS.map(({ from, at, to }) => ({ from, at: round * ROUND + at, to: round * ROUND + to })),
    )
    .filter(({ to }) => since(to) >= 0);
  const stops = (track: Track) =>
    rounds
      .flatMap((round) => STOPS[track].map((stop) => round * ROUND + stop))
      .filter((stop) => since(stop) >= 0);
  const late = OUT_OF_SYNC.some(([from, to]) => {
    const round = Math.floor(now / ROUND) * ROUND;
    return since(round + from) > LAG && since(round + to) < LAG + MOVE;
  });

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <clipPath id="orm-agents-graph">
          <rect x={graph.x} y={graph.y} width={graph.width} height={graph.height} />
        </clipPath>
        <linearGradient id="orm-agents-mask-fade">
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask
          id="orm-agents-mask"
          maskUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={width}
          height={height}
        >
          <rect x={graph.x} y={graph.y} width={graph.width} height={graph.height} fill="#fff" />
          <rect
            x={graph.x}
            y={graph.y}
            width={graph.width * 0.22}
            height={graph.height}
            fill="url(#orm-agents-mask-fade)"
          />
        </mask>
        <linearGradient id="orm-agents-pill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#303236" />
          <stop offset="1" stopColor="#17181a" />
        </linearGradient>
        <radialGradient id="orm-agents-halo">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath="url(#orm-agents-graph)">
        <g mask="url(#orm-agents-mask)">
          {links.map(({ from, at, to }) => {
            const [x1, x2] = [xOf(at), xOf(to)];
            const bend = (x2 - x1) * 0.55;
            const [y1, y2] =
              from === "staging" ? [y.staging, y.production] : [y.production, y.staging];
            return (
              <Line
                key={to}
                d={`M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`}
                colour={from === "staging" ? "#d5d8dc" : URGENT}
                grown={ease(since(to) / GROW)}
                width={2.5}
              />
            );
          })}
          {landed.map(({ index, track, from, to, pill, colour }) => {
            const [before, after] = [(pill.x - from) * 0.55, (to - pill.x) * 0.55];
            return (
              <Line
                key={index}
                d={`M${from} ${y[track]}C${from + before} ${y[track]} ${pill.x - before} ${pill.y} ${pill.x} ${pill.y}C${pill.x + after} ${pill.y} ${to - after} ${y[track]} ${to} ${y[track]}`}
                colour={colour}
                grown={ease(since(index) / GROW)}
                centred
              />
            );
          })}
          {(["staging", "production"] as const).map((track) => {
            const reached = stops(track);
            const [last, latest] = reached.slice(-2);
            const head = last + (latest - last) * ease(since(latest) / GROW);
            return (
              <g key={track}>
                <Line
                  d={`M${graph.x - 20} ${y[track]}L${xOf(head)} ${y[track]}`}
                  colour={TRACK_COLOUR[track]}
                  width={4}
                />
                {reached.map((stop) => {
                  const age = since(stop) - GROW * 0.7;
                  return age < 0 ? null : (
                    <g key={stop} transform={`translate(${xOf(stop)} ${y[track]})`}>
                      <circle
                        r={7 + 22 * clamp(age / 0.7)}
                        fill="none"
                        stroke={TRACK_COLOUR[track]}
                        strokeWidth={2}
                        opacity={0.5 * (1 - clamp(age / 0.7))}
                      />
                      <circle
                        r={6.5 * ease(age / 0.25)}
                        fill="#121212"
                        stroke={TRACK_COLOUR[track]}
                        strokeWidth={3.5}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
          {landed.map(({ index, pill }) => (
            <Pill key={index} index={index} {...pill} />
          ))}
        </g>
        <Database track="staging" x={xOf(positionOn("staging", time))} y={y.staging} late={late} />
        <Database
          track="production"
          x={xOf(positionOn("production", time))}
          y={y.production}
          late={false}
        />
      </g>
      {flying.map(({ index, pill, colour }) => {
        const row = rows[turns[mod(index, turns.length)]];
        if (!row) return null;
        const travelled = 1 + since(index) / FLIGHT;
        const start = { x: row.x - pillWidth(taskAt(index).migration) / 2, y: row.y };
        const at = (amount: number) => {
          const along = ease(amount);
          return {
            x: start.x + (pill.x - start.x) * along,
            y: start.y + (pill.y - start.y) * along - Math.sin(Math.PI * along) * 30,
          };
        };
        const trail = [0.2, 0.15, 0.1, 0.05, 0].map((back) => at(clamp(travelled - back)));
        return (
          <g key={index}>
            {trail.slice(1).map((point, place) => (
              <path
                // eslint-disable-next-line react/no-array-index-key
                key={place}
                d={`M${trail[place].x} ${trail[place].y}L${point.x} ${point.y}`}
                stroke={colour}
                strokeWidth={4 + place * 3}
                strokeLinecap="round"
                opacity={0.08 + place * 0.07}
              />
            ))}
            <Pill
              index={index}
              {...at(travelled)}
              scale={
                0.75 + 0.25 * clamp(travelled * 4) + 0.12 * Math.sin(Math.PI * ease(travelled))
              }
              opacity={clamp(travelled * 6)}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** Many agents at work in parallel, and the migration graph that joins up what they make. */
export function AgentWorkspace() {
  const root = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const clock = useRef(STILL);
  const [time, setTime] = useState(STILL);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [narrow, setNarrow] = useState(false);
  const turns = narrow ? TURNS.narrow : TURNS.wide;

  useEffect(() => {
    const element = screen.current;
    if (!element) return;
    const measure = () => {
      const origin = element.getBoundingClientRect();
      const graph = element.querySelector("[data-graph]")!.getBoundingClientRect();
      setNarrow(origin.width < 720);
      setLayout({
        width: origin.width,
        height: origin.height,
        graph: {
          x: graph.left - origin.left,
          y: graph.top - origin.top,
          width: graph.width,
          height: graph.height,
        },
        rows: [...element.querySelectorAll("[data-agent]")].map((row) => {
          const rect = row.getBoundingClientRect();
          return { x: rect.right - origin.left, y: rect.top + rect.height / 2 - origin.top };
        }),
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [narrow]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    return observeAnimationActivity(element, setVisible);
  }, []);

  useEffect(() => {
    if (!visible || paused) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (last) clock.current += Math.min(now - last, 100) / 1000;
      last = now;
      setTime(clock.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, paused]);

  const title = "text-sm font-semibold";
  return (
    <div
      ref={root}
      className="relative overflow-hidden rounded-2xl bg-[url(/illustrations/orm/landscape.jpg)] bg-cover bg-[position:50%_40%] p-3 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] sm:p-8 lg:p-10"
    >
      <div
        ref={screen}
        role="img"
        aria-label={ormAgents.picture}
        className="relative grid overflow-hidden rounded-2xl bg-[#f6f7f8] shadow-[0_40px_80px_-24px_rgba(18,18,18,0.6)] ring-1 ring-black/20 min-[52rem]:grid-cols-[19rem_minmax(0,1fr)]"
      >
        <div className="p-3">
          <p className={cn(title, "px-1 pb-2.5 pt-1.5 text-[#121212]")}>
            {ormAgents.titles.agents}
          </p>
          <ul>
            {turns.map((_, row) => (
              // Rows are places in the list. The agents' tasks change, and the rows don't.
              // eslint-disable-next-line react/no-array-index-key
              <li key={row} data-agent className="h-[4.1rem] py-[0.2rem]">
                <Agent {...agentAt(time, row, turns)} />
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-h-[26rem] flex-col bg-[#101113] bg-[radial-gradient(55%_70%_at_92%_0%,rgba(1,215,228,0.2),transparent),radial-gradient(50%_60%_at_60%_110%,rgba(243,74,96,0.2),transparent),radial-gradient(40%_50%_at_105%_90%,rgba(243,195,6,0.16),transparent)]">
          <p className={cn(title, "px-5 pt-[1.125rem] text-white")}>{ormAgents.titles.graph}</p>
          <div data-graph className="min-h-0 flex-1" />
        </div>
        {layout ? <Graph time={time} layout={layout} turns={turns} /> : null}
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play the animation" : "Pause the animation"}
        className="absolute bottom-5 right-5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prism-cyan-400 motion-reduce:hidden sm:bottom-11 sm:right-11 lg:bottom-[3.25rem] lg:right-[3.25rem]"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}
