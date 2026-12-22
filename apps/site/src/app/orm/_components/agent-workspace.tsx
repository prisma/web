"use client";

import { useEffect, useRef, useState } from "react";
import { Check, GitMerge, Pause, Play, X } from "lucide-react";
import { ormAgents } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

/** How long a migration flies, and how long its lines take to grow. */
const FLIGHT = 1;
const GROW = 0.45;
/** A full frame, for the server and for people who've turned off motion. */
const STILL = 60;
const MERGES = 500;

const COLOURS = ["#01d7e4", "#f3c306", "#ff7682"];
const SYNCED = "#4ade80";

type Merge = {
  at: number;
  row: number;
  /** Starts this many contracts back, and rejoins main as a new one. */
  span: number;
  /** Above main or below it, and how far out. */
  side: 1 | -1;
  depth: 1 | 2;
  mistake: boolean;
};
/** One edge of the graph: along main, or along a branch to where it merges. */
type Edge = { from: number; to: number; branch: boolean };
type Move = { start: number; end: number; from: number; to: number; route: Edge[] };
type Schedule = { merges: Merge[]; rows: number; production: Move[]; staging: Move[] };

/** The same numbers every time, so that the server and the browser agree. */
function randomFrom(seed: number) {
  let state = seed;
  return (from: number, to: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from);
  };
}

const edgeTime = ({ from, to, branch }: Edge) => (branch ? 0.2 + (to - from) * 0.16 : 0.3);

/** The shortest way from one contract to a later one: branches skip ahead where they can. */
function routeBetween(merges: Merge[], from: number, to: number) {
  const route: Edge[] = [];
  let at = from;
  while (at < to) {
    let next: Edge = { from: at, to: at + 1, branch: false };
    for (let index = at + 2; index <= Math.min(to, at + 3); index++) {
      if (index - merges[index].span === at) next = { from: at, to: index, branch: true };
    }
    route.push(next);
    at = next.to;
  }
  return route;
}

/**
 * Agents merge at irregular moments. Staging follows main as soon as it can.
 * Production follows staging, to the very same contract.
 */
function plan(rows: number, pace: number, seed: number): Schedule {
  const random = randomFrom(seed);
  const merges: Merge[] = [];
  const lastOf = Array.from({ length: rows }, (_, row) => row - rows);
  let time = 1;
  for (let index = 0; index < MERGES; index++) {
    // A burst is three quick merges at most, so that the databases can keep up.
    const burst = index > 3 && time - merges[index - 3].at < 1.6 * pace;
    const kind = burst ? random(0.75, 1) : random(0, 1);
    time +=
      pace * (kind < 0.3 ? random(0.25, 0.5) : kind < 0.85 ? random(0.6, 1.2) : random(1.6, 2.2));
    const waiting = lastOf.map((last, row) => ({ row, idle: index - last }));
    const overdue = waiting.find(({ idle }) => idle > rows * 1.7);
    const free = waiting.filter(({ idle }) => idle >= Math.ceil(rows * 0.6));
    const { row } = overdue ?? free[Math.floor(random(0, free.length))];
    lastOf[row] = index;
    const lanes = (rows > 4 ? [1, -1, 2, -2] : [1, -1]).filter(
      (lane) => !merges.slice(rows > 4 ? -2 : -1).some(({ side, depth }) => side * depth === lane),
    );
    const lane = lanes[Math.floor(random(0, lanes.length))];
    const depth = Math.abs(lane) as 1 | 2;
    merges.push({
      at: time,
      row,
      side: lane > 0 ? 1 : -1,
      depth,
      span: depth + 1,
      mistake: random(0, 1) < 0.28,
    });
  }

  const tipAt = (moment: number) => merges.findLastIndex(({ at }) => at + GROW <= moment);
  const moves = { production: [] as Move[], staging: [] as Move[] };
  const position = { production: 3, staging: 3 };
  const go = (database: Track, start: number, to: number) => {
    const from = position[database];
    const route = routeBetween(merges, from, to);
    const end = start + route.reduce((sum, edge) => sum + edgeTime(edge), 0);
    moves[database].push({ start, end, from, to, route });
    position[database] = to;
    return end;
  };
  let now = merges[4].at;
  let left = 1;
  while (now < merges[MERGES - 20].at) {
    now += random(0.05, 0.35);
    if (tipAt(now) <= position.staging) {
      now = merges[position.staging + 1].at + GROW + random(0.02, 0.2);
    }
    now = go("staging", now, tipAt(now));
    left -= 1;
    if (left > 0 && position.staging - position.production < 2) continue;
    now = go("production", now + random(0.05, 0.25), position.staging) + random(0.55, 0.95);
    left = rows > 4 && random(0, 1) < 0.35 ? 2 : 1;
  }
  return { merges, rows, ...moves };
}

type Track = "production" | "staging";

const WIDE = plan(8, 1.12, 4);
const NARROW = plan(4, 2.1, 3);
const END = WIDE.merges[MERGES - 40].at;

const { tasks, statuses, databases } = ormAgents;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
  const t = clamp(value);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};
const mod = (value: number, by: number) => ((value % by) + by) % by;
const taskAt = (index: number) => tasks[mod(index, tasks.length)];
const colourOf = (index: number) => COLOURS[mod(index, COLOURS.length)];

type Status = keyof typeof statuses;

/** What the agent in one row is doing. */
function agentAt(time: number, row: number, { merges }: Schedule) {
  const index = merges.findIndex((merge) => merge.row === row && merge.at > time - 0.8);
  const before = merges.slice(0, index).findLast((merge) => merge.row === row);
  const start = before ? before.at + 0.8 : 0;
  const { at, mistake } = merges[index];
  const progress = (time - start) / (at - start);
  const wrong = mistake && at - start > 3.5;
  let status: Status = "working";
  if (time >= at) status = "merged";
  else if (progress > 0.8) status = "ready";
  else if (wrong && progress > 0.56) status = "fixing";
  else if (wrong && progress > 0.3) status = "mistake";
  return { index, status, progress: clamp(progress / 0.8), arrived: clamp((time - start) / 0.35) };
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

type Point = { x: number; y: number };

const between = (from: number, to: number, t: number) => from + (to - from) * t;

/** A branch: out from an earlier contract to its migration, and back into main. */
function branchPath(from: Point, pill: Point, to: Point) {
  const out = (pill.x - from.x) * 0.55;
  const back = (to.x - pill.x) * 0.55;
  return {
    d: `M${from.x} ${from.y}C${from.x + out} ${from.y} ${pill.x - out} ${pill.y} ${pill.x} ${pill.y}C${pill.x + back} ${pill.y} ${to.x - back} ${to.y} ${to.x} ${to.y}`,
    at: (t: number): Point => {
      const [a, b, bend, u] = t < 0.5 ? [from, pill, out, t * 2] : [pill, to, back, t * 2 - 1];
      const v = 1 - u;
      return {
        x:
          v ** 3 * a.x + 3 * v * v * u * (a.x + bend) + 3 * v * u * u * (b.x - bend) + u ** 3 * b.x,
        y: between(a.y, b.y, u * u * (3 - 2 * u)),
      };
    },
  };
}

function Database({ track, x, y }: Point & { track: Track }) {
  const size = 54;
  const up = track === "production" ? -1 : 1;
  const label = databases[track];
  const width = label.length * 7.3 + 24;
  return (
    <g transform={`translate(${x} ${y + up * 36})`}>
      <circle r={42} fill="url(#orm-agents-halo)" />
      <image
        href={`/illustrations/orm/${track === "production" ? "database" : "database-staging"}.webp`}
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
      />
      <g transform={`translate(0 ${up * 36})`}>
        <rect x={-width / 2} y={-11.5} width={width} height={23} rx={11.5} fill="#fff" />
        <text y={4.5} textAnchor="middle" fontSize={13} fontWeight={600} fill="#121212">
          {label}
        </text>
      </g>
    </g>
  );
}

/** One graph of contracts. Both databases find their way through it. */
function Graph({ time, layout, schedule }: { time: number; layout: Layout; schedule: Schedule }) {
  const { graph, rows, width, height } = layout;
  const { merges } = schedule;
  const narrow = schedule.rows <= 4;
  const main = graph.y + graph.height * 0.47;
  const fit = Math.min(1, graph.height / 480);
  const reach = { 1: 116 * fit, 2: 190 * fit };
  const step = narrow ? 78 : 106;
  const anchor = graph.x + graph.width * (narrow ? 0.7 : 0.8);

  const latest = merges.findLastIndex(({ at }) => at <= time);
  const recent = [0, 1, 2, 3, 4].map((back) => latest - back).filter((index) => index >= 0);
  const camera =
    latest -
    recent.length +
    recent.reduce((sum, index) => sum + ease((time - merges[index].at) / 1.1), 0);
  const nodeAt = (index: number): Point => ({ x: anchor + (index - camera) * step, y: main });
  const pillAt = (index: number): Point => {
    const { span, side, depth } = merges[index];
    return { x: nodeAt(index - span / 2).x, y: main - side * reach[depth] };
  };
  const branchAt = (index: number) =>
    branchPath(nodeAt(index - merges[index].span), pillAt(index), nodeAt(index));

  const first = Math.max(0, Math.floor(camera - (anchor - graph.x) / step) - 1);
  const landed = Array.from({ length: latest - first + 1 }, (_, offset) => first + offset);
  const flying = [1, 2, 3, 4]
    .map((ahead) => latest + ahead)
    .filter((index) => merges[index] && time > merges[index].at - FLIGHT);
  const grown = (index: number) => ease((time - merges[index].at) / GROW);
  const head = nodeAt(latest - 1 + grown(latest)).x;

  const whereIs = (track: Track) => {
    const moves = schedule[track];
    const move = moves.findLast(({ start }) => start <= time) ?? moves[0];
    if (time <= move.start) return { ...nodeAt(move.from), node: move.from, since: 0 };
    if (time >= move.end) return { ...nodeAt(move.to), node: move.to, since: move.end };
    const total = move.end - move.start;
    let travelled = ease((time - move.start) / total) * total;
    let edge = move.route[0];
    for (const next of move.route) {
      edge = next;
      if (travelled <= edgeTime(next)) break;
      if (next !== move.route[move.route.length - 1]) travelled -= edgeTime(next);
    }
    const along = clamp(travelled / edgeTime(edge));
    const point = edge.branch
      ? branchAt(edge.to).at(along)
      : nodeAt(between(edge.from, edge.to, along));
    return { ...point, node: null, since: 0 };
  };
  const production = whereIs("production");
  const staging = whereIs("staging");
  const synced = production.node !== null && production.node === staging.node;
  const sync = synced ? clamp((time - Math.max(production.since, staging.since)) / 0.3) : 0;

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
          {landed.map((index) => (
            <Line
              key={index}
              d={branchAt(index).d}
              colour={colourOf(index)}
              grown={grown(index)}
              centred
            />
          ))}
          <Line d={`M${graph.x - 20} ${main}L${head} ${main}`} colour="#fff" width={4} />
          {landed.map((index) => {
            const age = time - merges[index].at - GROW * 0.7;
            if (age < 0) return null;
            return (
              <g key={index} transform={`translate(${nodeAt(index).x} ${main})`}>
                <circle
                  r={7 + 22 * clamp(age / 0.7)}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={2}
                  opacity={0.5 * (1 - clamp(age / 0.7))}
                />
                <circle r={7 * ease(age / 0.25)} fill="#121212" stroke="#fff" strokeWidth={3.5} />
              </g>
            );
          })}
          {landed.map((index) => (
            <Pill key={index} index={index} {...pillAt(index)} />
          ))}
        </g>
        <Database track="staging" x={staging.x} y={staging.y} />
        <Database track="production" x={production.x} y={production.y} />
        {synced ? (
          <g transform={`translate(${production.x} ${main})`} opacity={sync}>
            <circle r={11 + 14 * (1 - sync)} fill="none" stroke={SYNCED} strokeWidth={3} />
            <circle r={5} fill={SYNCED} />
            <g transform="translate(20 -12)">
              <rect width={74} height={24} rx={12} fill={SYNCED} />
              <text
                x={37}
                y={16.5}
                textAnchor="middle"
                fontSize={13}
                fontWeight={700}
                fill="#06351a"
              >
                {databases.synced}
              </text>
            </g>
          </g>
        ) : null}
      </g>
      {flying.map((index) => {
        const row = rows[merges[index].row];
        if (!row) return null;
        const travelled = 1 + (time - merges[index].at) / FLIGHT;
        const pill = pillAt(index);
        const start = { x: row.x - pillWidth(taskAt(index).migration) / 2, y: row.y };
        const at = (amount: number) => {
          const along = ease(amount);
          return {
            x: between(start.x, pill.x, along),
            y: between(start.y, pill.y, along) - Math.sin(Math.PI * along) * 30,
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
                stroke={colourOf(index)}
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
  const schedule = narrow ? NARROW : WIDE;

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
      if (clock.current > END) clock.current = STILL;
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
            {Array.from({ length: schedule.rows }, (_, row) => (
              // Rows are places in the list. The agents' tasks change, and the rows don't.
              // eslint-disable-next-line react/no-array-index-key
              <li key={row} data-agent className="h-[4.1rem] py-[0.2rem]">
                <Agent {...agentAt(time, row, schedule)} />
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-h-[26rem] flex-col bg-[#101113] bg-[radial-gradient(55%_70%_at_92%_0%,rgba(1,215,228,0.2),transparent),radial-gradient(50%_60%_at_60%_110%,rgba(243,74,96,0.2),transparent),radial-gradient(40%_50%_at_105%_90%,rgba(243,195,6,0.16),transparent)]">
          <p className={cn(title, "px-5 pt-[1.125rem] text-white")}>{ormAgents.titles.graph}</p>
          <div data-graph className="min-h-0 flex-1" />
        </div>
        {layout ? <Graph time={time} layout={layout} schedule={schedule} /> : null}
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
