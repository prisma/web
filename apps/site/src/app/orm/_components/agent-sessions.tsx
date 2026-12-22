"use client";

import { useEffect, useRef, useState } from "react";
import { Check, GitMerge, LoaderCircle, Pause, Play, X } from "lucide-react";
import { ormAgents } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

/**
 * The whole picture is a function of time. Agents finish in turn, one every
 * PERIOD seconds. Each finished migration flies to the graph, joins main, and
 * production moves on to it.
 */
const PERIOD = 1.3;
const FLIGHT = 0.95;
const PRODUCTION_LAG = 0.5;
const PRODUCTION_MOVE = 0.8;
/** A full frame, for the server and for people who've turned off motion. */
const STILL = 41.1;

/** The order in which the agents finish, so that it doesn't run down the list. */
const TURNS = { wide: [2, 5, 0, 6, 3, 7, 1, 4], narrow: [2, 0, 3, 1] };
const LANES = { wide: [1, -1, 2, -2], narrow: [1, -1] };
const COLOURS = ["#f3c306", "#01d7e4", "#ff7682"];

const STEP = 116;
const DATABASE = 74;

const { tasks, statuses } = ormAgents;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
  const t = clamp(value);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};
const mod = (value: number, by: number) => ((value % by) + by) % by;
const taskAt = (index: number) => tasks[mod(index, tasks.length)];
const colourOf = (index: number) => COLOURS[mod(index, COLOURS.length)];
const mergedAt = (index: number) => index * PERIOD;
/** Every third task has a mistake in it. */
const hasMistake = (index: number) => mod(index, 3) === 1;

type Status = keyof typeof statuses;

/** What the agent in one row is doing. */
function agentAt(time: number, row: number, turns: number[]) {
  const turn = turns.indexOf(row);
  const cycle = turns.length * PERIOD;
  const justMerged = Math.floor((time - 0.7 - mergedAt(turn)) / cycle) + 1;
  const index = justMerged * turns.length + turn;
  const start = mergedAt(index) - cycle + 0.7;
  const progress = (time - start) / (cycle - 0.7);
  let status: Status = "working";
  if (time >= mergedAt(index)) status = "merged";
  else if (progress > 0.76) status = "ready";
  else if (hasMistake(index) && progress > 0.54) status = "fixing";
  else if (hasMistake(index) && progress > 0.3) status = "mistake";
  return { index, status };
}

const ICON: Record<Status, { icon: typeof Check; className: string; spin?: boolean }> = {
  working: { icon: LoaderCircle, className: "text-[#8b8d91]", spin: true },
  mistake: { icon: X, className: "bg-prism-red-600 text-white" },
  fixing: { icon: LoaderCircle, className: "text-prism-red-600", spin: true },
  ready: { icon: Check, className: "bg-[#12894a] text-white" },
  merged: { icon: GitMerge, className: "bg-[#12894a] text-white" },
};

function Agent({ index, status }: { index: number; status: Status }) {
  const { icon: Icon, className, spin } = ICON[status];
  return (
    <div
      className={cn(
        "flex h-full items-center gap-3 rounded-xl px-3 transition-colors duration-300",
        status === "mistake" && "bg-prism-red-50",
        (status === "ready" || status === "merged") && "bg-[#e9f8ef]",
      )}
    >
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
          className,
        )}
      >
        <Icon className={cn(spin ? "size-5 motion-safe:animate-spin" : "size-4")} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[0.9375rem] font-medium leading-snug text-[#121212]">
          {taskAt(index).title}
        </span>
        <span
          className={cn(
            "block text-[0.8125rem] leading-snug",
            status === "mistake" || status === "fixing" ? "text-prism-red-700" : "text-[#646567]",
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

const pillWidth = (name: string) => name.length * 8.1 + 38;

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
        x={-width / 2}
        y={-15}
        width={width}
        height={30}
        rx={15}
        fill="#1f2022"
        stroke={colour}
        strokeWidth={2}
      />
      <circle cx={-width / 2 + 15} r={4} fill={colour} />
      <text x={8} y={4.5} textAnchor="middle" fontSize={13} fill="#fff" className="studio-mono">
        {migration}
      </text>
    </g>
  );
}

/** The graph, and the migrations on their way to it. */
function Graph({ time, layout, turns }: { time: number; layout: Layout; turns: number[] }) {
  const { graph, rows, width, height } = layout;
  const middle = graph.y + graph.height / 2;
  const lanes = turns.length === TURNS.wide.length ? LANES.wide : LANES.narrow;
  const lane = Math.min(92, graph.height / 2 / (lanes.length === 2 ? 1.4 : 2.55));
  const step = Math.min(STEP, graph.width / 3.1);
  const anchor = graph.x + graph.width * 0.79;
  const camera = (time - 0.9) / PERIOD;
  const xOf = (index: number) => anchor + (index - camera) * step;

  const latest = Math.floor(time / PERIOD);
  const moves = (time - PRODUCTION_LAG) / PERIOD;
  const production =
    Math.floor(moves) - 1 + ease(((moves - Math.floor(moves)) * PERIOD) / PRODUCTION_MOVE);
  const first = Math.floor(camera - (anchor - graph.x) / step) - 2;
  const landed = Array.from({ length: latest - first + 1 }, (_, offset) => first + offset);
  const flying = [latest + 1].filter((index) => time > mergedAt(index) - FLIGHT);

  const pillAt = (index: number) => ({
    x: xOf(index - 1),
    y: middle - lanes[mod(index, lanes.length)] * lane,
  });
  const head = xOf(latest - 1 + ease((time - mergedAt(latest)) / 0.45));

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
        <linearGradient id="orm-agents-fade">
          <stop offset="0" stopColor="#121212" />
          <stop offset="1" stopColor="#121212" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath="url(#orm-agents-graph)">
        {landed.map((index) => {
          const from = xOf(index - 2);
          const to = xOf(index);
          const { x, y } = pillAt(index);
          const bend = step * 0.55;
          const grown = ease((time - mergedAt(index)) / 0.45);
          return (
            <path
              key={index}
              d={`M${from} ${middle}C${from + bend} ${middle} ${x - bend} ${y} ${x} ${y}S${to - bend} ${middle} ${to} ${middle}`}
              fill="none"
              stroke={colourOf(index)}
              strokeWidth={3}
              pathLength={1}
              strokeDasharray={`${grown} 1`}
              strokeDashoffset={(grown - 1) / 2}
            />
          );
        })}
        <path d={`M${graph.x} ${middle}H${head}`} stroke="#fff" strokeWidth={4} />
        {landed.map((index) => (
          <circle
            key={index}
            cx={xOf(index)}
            cy={middle}
            r={7 * ease((time - mergedAt(index) - 0.3) / 0.3)}
            opacity={clamp((time - mergedAt(index) - 0.3) / 0.1)}
            fill="#121212"
            stroke="#fff"
            strokeWidth={3.5}
          />
        ))}
        {landed.map((index) => (
          <Pill key={index} index={index} {...pillAt(index)} />
        ))}
        <rect
          x={graph.x}
          y={graph.y}
          width={Math.min(110, graph.width * 0.25)}
          height={graph.height}
          fill="url(#orm-agents-fade)"
        />
        <g transform={`translate(${xOf(production)} ${middle})`}>
          <image
            href="/illustrations/orm/database.webp"
            x={-DATABASE / 2}
            y={-DATABASE / 2}
            width={DATABASE}
            height={DATABASE}
          />
          <rect x={-46} y={DATABASE / 2 - 3} width={92} height={25} rx={12.5} fill="#fff" />
          <text
            y={DATABASE / 2 + 14}
            textAnchor="middle"
            fontSize={13.5}
            fontWeight={600}
            fill="#121212"
          >
            {ormAgents.database}
          </text>
        </g>
      </g>
      {flying.map((index) => {
        const row = rows[turns[mod(index, turns.length)]];
        if (!row) return null;
        const travelled = clamp((time - mergedAt(index) + FLIGHT) / FLIGHT);
        const along = ease(travelled);
        const to = pillAt(index);
        const half = pillWidth(taskAt(index).migration) / 2;
        return (
          <Pill
            key={index}
            index={index}
            x={row.x - half + (to.x - row.x + half) * along}
            y={row.y + (to.y - row.y) * along - Math.sin(Math.PI * along) * 26}
            scale={0.8 + 0.2 * clamp(travelled * 4) + 0.12 * Math.sin(Math.PI * along)}
            opacity={clamp(travelled * 6)}
          />
        );
      })}
    </svg>
  );
}

/** Many agents at work in parallel, and the migration graph that joins up what they make. */
export function AgentSessions() {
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
      className="relative overflow-hidden rounded-2xl bg-[url(/illustrations/orm/landscape.jpg)] bg-cover bg-[position:50%_40%] p-3 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] sm:p-8 lg:p-12"
    >
      <div
        ref={screen}
        role="img"
        aria-label={ormAgents.picture}
        className="relative grid overflow-hidden rounded-xl bg-white shadow-[0_32px_64px_-24px_rgba(18,18,18,0.55)] min-[52rem]:grid-cols-[19rem_minmax(0,1fr)]"
      >
        <div className="p-3">
          <p className={cn(title, "px-3 pb-2 pt-1.5 text-[#121212]")}>{ormAgents.titles.agents}</p>
          <ul>
            {turns.map((_, row) => (
              // Rows are places in the list. The agents' tasks change, and the rows don't.
              // eslint-disable-next-line react/no-array-index-key
              <li key={row} data-agent className="h-[3.75rem] py-0.5">
                <Agent {...agentAt(time, row, turns)} />
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-h-[21rem] flex-col bg-[#121212]">
          <p className={cn(title, "px-5 pt-[1.125rem] text-white")}>{ormAgents.titles.graph}</p>
          <div data-graph className="min-h-0 flex-1" />
        </div>
        {layout ? <Graph time={time} layout={layout} turns={turns} /> : null}
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play the animation" : "Pause the animation"}
        className="absolute bottom-5 right-5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prism-cyan-400 motion-reduce:hidden sm:bottom-10 sm:right-10 lg:bottom-14 lg:right-14"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}
