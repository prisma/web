"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Database, GitMerge, Pause, Play, X } from "lucide-react";
import { ormAgents } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

/* fixed-colour-begin: a picture of an app over a landscape, the same in both themes */
/** How long a migration flies, and how long its lines take to grow. */
const FLIGHT = 1;
const GROW = 0.45;
/** How long a database takes to reach its next contract, and the picture to catch up. */
const GLIDE = 1.8;
const FOLLOW = 7;
/** With less room than this for the graph, there are fewer agents, or production would drift out of view. */
const WIDE_ENOUGH = 760;
/** The average time between two finished tasks. Longer than a flight, so only one flies at a time. */
const SPACING = 1.55;
/** A full frame, for the server and for people who've turned off motion. */
const STILL = 136.4;
const TASKS_DONE = 500;

const COLOURS = ["#01d7e4", "#f3c306", "#ff7682"];

/** A finished task. Its migration leads to a new contract. */
type Task = { at: number; row: number; conflicts: boolean; contract: number };
/** A contract: where it is, and which contracts lead to it. */
type Contract = {
  /** Across, in units that the layout scales, and down, from -1 to 1. */
  x: number;
  y: number;
  at: number;
  from: number[];
  /** The task that made it. Without one, Prisma joined up two or more paths. */
  task?: number;
};
type Move = { start: number; end: number; from: number; to: number };
type Schedule = {
  rows: number;
  tasks: Task[];
  contracts: Contract[];
  production: Move[];
};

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

/** How many contracts each path has, from the top one down, before they join again. */
const SHAPES = [
  [2, 2, 2],
  [2, 1, 2, 2],
  [2, 2, 1, 2],
  [2, 2, 2, 2],
  [2, 2, 2, 2],
];
const NARROW_SHAPES = [
  [1, 1, 1],
  [1, 1],
  [1, 1, 1],
];

/**
 * Agents finish at irregular moments. Their paths split from one contract, and
 * Prisma joins them up in a later one. Production waits on a contract where
 * paths have joined, and moves on once the next paths have joined too.
 */
function plan(rows: number, seed: number): Schedule {
  const random = randomFrom(seed);
  const pick = <T,>(from: T[]) => from[Math.floor(random(0, from.length))];
  const done: Task[] = [];
  const contracts: Contract[] = [{ x: 0, y: 0, at: 0, from: [] }];
  const production: Move[] = [];
  const lastOf = Array.from({ length: rows }, (_, row) => row - rows);
  let time = 1;
  let joined = 0;
  let free = 0;

  const nextRow = () => {
    const index = done.length;
    const waiting = lastOf.map((last, row) => ({ row, idle: index - last }));
    const overdue = waiting.find(({ idle }) => idle > rows * 1.7);
    const row =
      overdue?.row ?? pick(waiting.filter(({ idle }) => idle >= Math.ceil(rows * 0.6))).row;
    lastOf[row] = index;
    return row;
  };

  while (done.length < TASKS_DONE) {
    const start = contracts[joined];
    const shape = pick(rows > 4 ? SHAPES : NARROW_SHAPES);
    const planned = shape
      .flatMap((length, path) => {
        const height = shape.length === 1 ? 0 : (path / (shape.length - 1)) * 2 - 1;
        let x = start.x + random(1.9, 2.4);
        return Array.from({ length }, (_, place) => {
          if (place > 0) x += random(2, 2.3);
          const y = height + random(-0.12, 0.12);
          return { path, place, x, y };
        });
      })
      .sort((a, b) => a.x - b.x);
    const paths: number[][] = shape.map(() => []);
    const waits = planned.map(() => {
      return random(0.8, 1.3);
    });
    // The next paths never join before production has arrived, so it doesn't fall behind.
    const until = Math.max(time + planned.length * SPACING, free);
    const stretch = (until - time) / waits.reduce((sum, wait) => sum + wait, 0);
    for (const [order, { path, x, y }] of planned.entries()) {
      time += waits[order] * stretch;
      const from = paths[path][paths[path].length - 1] ?? joined;
      paths[path].push(contracts.length);
      done.push({
        at: time,
        row: nextRow(),
        conflicts: random(0, 1) < 0.9,
        contract: contracts.length,
      });
      contracts.push({ x, y, at: time, from: [from], task: done.length - 1 });
    }
    const ends = paths.map((path) => path[path.length - 1]);
    const join = contracts.length;
    const joinedAt = time + random(0.5, 0.8);
    contracts.push({
      x: Math.max(...ends.map((end) => contracts[end].x)) + random(1.3, 1.6),
      y: start.y > 0 ? random(-0.6, 0.05) : random(-0.05, 0.6),
      at: joinedAt,
      from: ends,
    });

    let at = joined;
    let ready = Math.max(free, joinedAt + GROW + 0.4);
    for (const to of [...pick(paths), join]) {
      production.push({ start: ready, end: ready + GLIDE, from: at, to });
      at = to;
      ready += GLIDE + 0.1;
    }
    free = ready + 1.2;
    joined = join;
  }
  return { rows, tasks: done, contracts, production };
}

const WIDE = plan(8, 49);
const NARROW = plan(4, 49);
const END = WIDE.tasks[TASKS_DONE - 40].at;

const { tasks, statuses, database, feed } = ormAgents;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
  const t = clamp(value);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};
const mod = (value: number, by: number) => ((value % by) + by) % by;
const taskAt = (index: number) => tasks[mod(index, tasks.length)];
const colourOf = (index: number) => COLOURS[mod(index, COLOURS.length)];

/** How far along the picture is. It drifts after the newest contract, without jumping. */
function cameraAt(time: number, { contracts }: Schedule) {
  const first = contracts.findIndex(({ at }) => at > time - FOLLOW);
  let x = contracts[first - 1].x;
  for (let index = first; contracts[index].at <= time; index++) {
    const t = (time - contracts[index].at) / FOLLOW;
    x += (contracts[index].x - contracts[index - 1].x) * t * t * (3 - 2 * t);
  }
  return x;
}

type Status = keyof typeof statuses;

/** After another agent's merge, how long a branch is in conflict, and how long its agent plans. */
const CONFLICT = 1.8;
const PLANNING = 2.6;

/** What the agent in one row is doing. */
function agentAt(time: number, row: number, { tasks: done }: Schedule) {
  const index = done.findIndex((task) => task.row === row && task.at > time - 0.8);
  const before = done.slice(0, index).findLast((task) => task.row === row);
  const start = before ? before.at + 0.8 : 0;
  const { at, conflicts } = done[index];
  const progress = (time - start) / (at - start);
  const ready = start + (at - start) * 0.8;
  const merge = conflicts
    ? done.find((task) => task.row !== row && task.at > start + (at - start) * 0.25)
    : undefined;
  const clash = merge && merge.at + 0.6 + CONFLICT + PLANNING < ready ? merge.at + 0.6 : Infinity;
  let status: Status = "working";
  if (time >= at) status = "merged";
  else if (time > ready) status = "ready";
  else if (time > clash + CONFLICT + PLANNING) status = "working";
  else if (time > clash + CONFLICT) status = "planning";
  else if (time > clash) status = "conflict";
  return { index, status, progress: clamp(progress / 0.8), arrived: clamp((time - start) / 0.35) };
}

const RING = 2 * Math.PI * 9;

function Agent({ index, status, progress, arrived }: ReturnType<typeof agentAt>) {
  const done = status === "ready" || status === "merged";
  const inConflict = status === "conflict";
  const planning = status === "planning";
  const Icon = status === "merged" ? GitMerge : status === "conflict" ? X : Check;
  return (
    <div
      className={cn(
        "flex h-full items-center gap-3 rounded-xl px-3 ring-1 ring-transparent",
        !done &&
          !inConflict &&
          !planning &&
          "bg-white shadow-[0_1px_2px_rgba(18,18,18,0.06)] ring-black/[0.05]",
        inConflict && "bg-prism-red-50 ring-prism-red-100",
        planning && "bg-prism-yellow-50 ring-prism-yellow-100",
        done && "bg-[#edfdf5] ring-[#b9f0d6]",
      )}
    >
      {status === "working" || planning ? (
        <svg viewBox="0 0 24 24" className="size-6 shrink-0 -rotate-90">
          <circle cx={12} cy={12} r={9} fill="none" stroke="#e4e6e9" strokeWidth={3} />
          <circle
            cx={12}
            cy={12}
            r={9}
            fill="none"
            stroke={planning ? "#eaa700" : "#00bbcb"}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${RING * progress} ${RING}`}
          />
        </svg>
      ) : (
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full text-white",
            inConflict ? "bg-prism-red-500" : "bg-[#1f9e78]",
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
            inConflict
              ? "font-medium text-prism-red-600"
              : planning
                ? "font-medium text-prism-yellow-700"
                : done
                  ? "text-[#0d6b50]"
                  : "text-[#646567]",
          )}
        >
          {statuses[status]}
        </span>
      </span>
    </div>
  );
}

/** How many merges and deployments the feed shows. */
const FEED = 4;

/** What has just been merged and deployed, with the newest at the end. */
function Feed({ time, schedule }: { time: number; schedule: Schedule }) {
  const merges = schedule.tasks
    .filter(({ at }) => at <= time)
    .slice(-FEED)
    .map(({ at, contract }) => ({ at, task: schedule.contracts[contract].task }));
  const deployments = schedule.production
    .filter(({ end, to }) => end <= time && schedule.contracts[to].task === undefined)
    .slice(-FEED)
    .map(({ end }) => ({ at: end, task: undefined }));
  const latest = [...merges, ...deployments].sort((a, b) => a.at - b.at).slice(-FEED);
  return (
    <ul className="pointer-events-none absolute right-5 top-4 z-10 flex w-60 flex-col gap-1.5 max-lg:hidden">
      {latest.map(({ at, task }, place) => {
        const Icon = task === undefined ? Database : GitMerge;
        return (
          <li
            key={at}
            className={cn(
              "flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[0.8125rem] text-[#121212] shadow-[0_6px_16px_-8px_rgba(0,0,0,0.6)]",
              task === undefined && "bg-prism-cyan-100 font-semibold",
            )}
            style={{ opacity: clamp((time - at) / 0.3) * (1 - (latest.length - 1 - place) * 0.22) }}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="truncate">
              {task === undefined ? (
                feed.deployed
              ) : (
                <>
                  {feed.merged} <strong className="font-semibold">{taskAt(task).migration}</strong>
                </>
              )}
            </span>
          </li>
        );
      })}
    </ul>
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

function edgePath(a: Point, b: Point) {
  const bend = (b.x - a.x) * 0.5;
  return `M${a.x} ${a.y}C${a.x + bend} ${a.y} ${b.x - bend} ${b.y} ${b.x} ${b.y}`;
}

function alongEdge(a: Point, b: Point, t: number): Point {
  const u = 1 - t;
  const bend = (b.x - a.x) * 0.5;
  return {
    x: u ** 3 * a.x + 3 * u * u * t * (a.x + bend) + 3 * u * t * t * (b.x - bend) + t ** 3 * b.x,
    y: between(a.y, b.y, t * t * (3 - 2 * t)),
  };
}

const DATABASE = 54;

/** It grows to the left, because the names of the next migrations are on the right. */
function Label({
  text,
  left,
  right,
  y,
}: {
  text: string;
  /** It never starts further left than this. */
  left: number;
  right: number;
  y: number;
}) {
  const width = text.length * 7.1 + 24;
  return (
    <g transform={`translate(${Math.max(left + width, right) - width / 2} ${y})`}>
      <rect x={-width / 2} y={-12} width={width} height={24} rx={12} fill="#fff" />
      <text y={4.5} textAnchor="middle" fontSize={13} fontWeight={600} fill="#121212">
        {text}
      </text>
    </g>
  );
}

/** The graph of contracts. Production finds its way through it. */
function Graph({ time, layout, schedule }: { time: number; layout: Layout; schedule: Schedule }) {
  const { graph, rows, width, height } = layout;
  const { contracts, tasks: done } = schedule;
  const narrow = schedule.rows <= 4;
  const unit = narrow ? 80 : 98;
  const middle = graph.y + graph.height * 0.56;
  const reach = Math.min(170, graph.height * 0.31);
  const anchor = graph.x + graph.width * (narrow ? 0.57 : 0.6);

  const latest = contracts.findLastIndex(({ at }) => at <= time);
  const camera = cameraAt(time, schedule);
  const pointOf = (index: number): Point => ({
    x: anchor + (contracts[index].x - camera) * unit,
    y: middle + contracts[index].y * reach,
  });
  /** On a steep line, the name stays clear of the database at the end. */
  const pillOf = (index: number) => {
    const from = pointOf(contracts[index].from[0]);
    const to = pointOf(index);
    return alongEdge(from, to, narrow || Math.abs(to.y - from.y) > 80 ? 0.42 : 0.55);
  };

  const landed: number[] = [];
  for (let index = latest; index >= 0 && pointOf(index).x > graph.x - unit * 4; index--) {
    landed.unshift(index);
  }
  const flying = Array.from({ length: 6 }, (_, ahead) => latest + 1 + ahead).filter(
    (index) => contracts[index]?.task !== undefined && time > contracts[index].at - FLIGHT,
  );
  const colourAt = (index: number): string => {
    const { task } = contracts[index];
    return task === undefined ? "#fff" : colourOf(task);
  };

  const production = (() => {
    const moves = schedule.production;
    const move = moves.findLast(({ start }) => start <= time) ?? moves[0];
    const hop = (1 - Math.cos(Math.PI * clamp((time - move.start) / (move.end - move.start)))) / 2;
    return alongEdge(pointOf(move.from), pointOf(move.to), hop);
  })();
  const databaseLift = DATABASE / 2 + 5;
  const labelLift = DATABASE + 20;

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <clipPath id="orm-agents-graph">
          <rect x={graph.x} y={graph.y - 30} width={graph.width} height={graph.height + 30} />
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
          <rect x={graph.x} y={graph.y - 30} width={graph.width} height={height} fill="#fff" />
          <rect
            x={graph.x}
            y={graph.y - 30}
            width={graph.width * 0.2}
            height={height}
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
          {landed.flatMap((index) =>
            contracts[index].from.map((from) => (
              <Line
                key={`${from}-${index}`}
                d={edgePath(pointOf(from), pointOf(index))}
                colour={contracts[index].task === undefined ? colourAt(from) : colourAt(index)}
                grown={ease((time - contracts[index].at) / GROW)}
                centred={contracts[index].task !== undefined}
              />
            )),
          )}
          {landed.map((index) => {
            const age = time - contracts[index].at - GROW * 0.7;
            if (age < 0) return null;
            const { x, y } = pointOf(index);
            const join = contracts[index].task === undefined;
            return (
              <g key={index} transform={`translate(${x} ${y})`}>
                <circle
                  r={8 + 22 * clamp(age / 0.7)}
                  fill="none"
                  stroke={colourAt(index)}
                  strokeWidth={2}
                  opacity={0.5 * (1 - clamp(age / 0.7))}
                />
                <circle
                  r={(join ? 9 : 7.5) * ease(age / 0.25)}
                  fill="#121212"
                  stroke={colourAt(index)}
                  strokeWidth={join ? 4 : 3.5}
                />
              </g>
            );
          })}
          {landed.map((index) => {
            const { task } = contracts[index];
            return task === undefined ? null : <Pill key={index} index={task} {...pillOf(index)} />;
          })}
        </g>
        <g transform={`translate(${production.x} ${production.y - databaseLift})`}>
          <circle r={42} fill="url(#orm-agents-halo)" />
          <image
            href="/illustrations/orm/database.webp"
            x={-DATABASE / 2}
            y={-DATABASE / 2}
            width={DATABASE}
            height={DATABASE}
          />
        </g>
        <Label
          text={database}
          left={graph.x + 8}
          right={production.x + 36}
          y={production.y - labelLift}
        />
      </g>
      {flying.map((index) => {
        const task = contracts[index].task!;
        const row = rows[done[task].row];
        if (!row) return null;
        const travelled = 1 + (time - contracts[index].at) / FLIGHT;
        const pill = pillOf(index);
        const start = { x: row.x - pillWidth(taskAt(task).migration) / 2, y: row.y };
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
                stroke={colourOf(task)}
                strokeWidth={4 + place * 3}
                strokeLinecap="round"
                opacity={0.08 + place * 0.07}
              />
            ))}
            <Pill
              index={task}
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
      setNarrow(graph.width < WIDE_ENOUGH);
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
        {narrow ? null : <Feed time={time} schedule={schedule} />}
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
/* fixed-colour-end */
