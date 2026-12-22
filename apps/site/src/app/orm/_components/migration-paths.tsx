"use client";

import { useEffect, useRef, useState } from "react";
import { ormMerging } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { Panel } from "./code";

type PathId = "production" | "teammate";
type Model = { name: string; tone?: "yellow" | "cyan" };
type Node = { x: number; y: number; rows: Model[][] };

const PATHS = ormMerging.paths as { id: PathId; database: string; summary: string }[];
const TURN_MS = 4500;

const USER = { name: "User" };
const POST = { name: "Post" };
const LIKE = { name: "Like", tone: "yellow" } as const;
const MESSAGE = { name: "Message", tone: "cyan" } as const;

const LAYOUTS: {
  id: "wide" | "tall";
  box: string;
  nodes: Record<"start" | "likes" | "messages" | "merged", Node>;
  className: string;
  vertical: boolean;
}[] = [
  {
    id: "wide",
    box: "0 0 1120 440",
    vertical: false,
    className: "hidden md:block",
    nodes: {
      start: { x: 120, y: 220, rows: [[USER, POST]] },
      likes: { x: 520, y: 90, rows: [[USER, POST, LIKE]] },
      messages: { x: 520, y: 350, rows: [[USER, POST, MESSAGE]] },
      merged: { x: 940, y: 220, rows: [[USER, POST, LIKE, MESSAGE]] },
    },
  },
  {
    id: "tall",
    box: "0 0 360 620",
    vertical: true,
    className: "md:hidden",
    nodes: {
      start: { x: 180, y: 50, rows: [[USER, POST]] },
      likes: { x: 88, y: 290, rows: [[USER, POST], [LIKE]] },
      messages: { x: 272, y: 290, rows: [[USER, POST], [MESSAGE]] },
      merged: {
        x: 180,
        y: 555,
        rows: [
          [USER, POST],
          [LIKE, MESSAGE],
        ],
      },
    },
  },
];

const width = (name: string) => name.length * 9 + 22;
const rowWidth = (row: Model[]) => row.reduce((sum, { name }) => sum + width(name) + 8, -8);
const nodeWidth = (node: Node) => Math.max(...node.rows.map(rowWidth)) + 28;
const ROW_HEIGHT = 40;
const nodeHeight = (node: Node) => node.rows.length * ROW_HEIGHT + 20;

const FILL = { yellow: "#fff7e0", cyan: "#e6fbfc", none: "#f4f5f7" };
const INK = { yellow: "#965100", cyan: "#007f8d", none: "#3a3b3c" };

function edge(a: Node, b: Node, vertical: boolean, belowLabel: boolean) {
  if (vertical) {
    const from = a.y + nodeHeight(a) / 2 + (belowLabel ? 42 : 0);
    const to = b.y - nodeHeight(b) / 2 - 8;
    const middle = (from + to) / 2;
    return `M${a.x} ${from} C${a.x} ${middle} ${b.x} ${middle} ${b.x} ${to}`;
  }
  const from = a.x + nodeWidth(a) / 2;
  const to = b.x - nodeWidth(b) / 2 - 8;
  const middle = (from + to) / 2;
  return `M${from} ${a.y} C${middle} ${a.y} ${middle} ${b.y} ${to} ${b.y}`;
}

function VersionCard({ node, off, here }: { node: Node; off: boolean; here?: string }) {
  const total = nodeWidth(node);
  const height = nodeHeight(node);
  return (
    <g
      transform={`translate(${node.x} ${node.y})`}
      className="transition-opacity duration-500 motion-reduce:transition-none"
      opacity={off ? 0.35 : 1}
    >
      <rect
        x={-total / 2}
        y={-height / 2}
        width={total}
        height={height}
        rx={16}
        fill="#fff"
        stroke={here ? "#121212" : "#dcdcdb"}
        strokeWidth={here ? 2 : 1.25}
      />
      {node.rows.flatMap((row, rowIndex) => {
        let left = -rowWidth(row) / 2;
        const middle = (rowIndex - (node.rows.length - 1) / 2) * ROW_HEIGHT;
        return row.map(({ name, tone }) => {
          const x = left;
          left += width(name) + 8;
          return (
            <g key={name}>
              <rect
                x={x}
                y={middle - 16}
                width={width(name)}
                height={32}
                rx={9}
                fill={FILL[tone ?? "none"]}
              />
              <text
                x={x + width(name) / 2}
                y={middle + 5}
                textAnchor="middle"
                fontSize={15}
                fontWeight={600}
                fill={INK[tone ?? "none"]}
              >
                {name}
              </text>
            </g>
          );
        });
      })}
      {here ? (
        <g transform={`translate(0 ${height / 2 + 26})`}>
          <rect
            x={-(here.length * 7.4 + 28) / 2}
            y={-15}
            width={here.length * 7.4 + 28}
            height={30}
            rx={15}
            fill="#121212"
          />
          <text textAnchor="middle" y={5} fontSize={13.5} fontWeight={600} fill="#fff">
            {here}
          </text>
        </g>
      ) : null}
    </g>
  );
}

/** Two databases, each taking its own way through the graph to the same version. */
export function MigrationPaths() {
  const [active, setActive] = useState<PathId>("production");
  const [playing, setPlaying] = useState(false);
  const used = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    return observeAnimationActivity(element, (on) => setPlaying(on && !used.current));
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setActive((id) => (id === "production" ? "teammate" : "production")),
      TURN_MS,
    );
    return () => clearInterval(timer);
  }, [playing]);

  const viaLikes = active === "production";
  const path = PATHS.find(({ id }) => id === active)!;

  return (
    <div ref={root}>
      <div role="group" aria-label="Choose a database" className="mb-4 flex flex-wrap gap-2">
        {PATHS.map(({ id, database }) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            onClick={() => {
              used.current = true;
              setPlaying(false);
              setActive(id);
            }}
            className={cn(
              "min-h-9 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d]",
              active === id
                ? "border-[#121212] bg-[#121212] text-white"
                : "border-black/[0.12] bg-white text-[#646567] hover:text-[#121212]",
            )}
          >
            {database}
          </button>
        ))}
      </div>
      <Panel className="p-4 sm:p-8">
        {LAYOUTS.map(({ id, box, nodes, vertical, className }) => {
          const edges = [
            { from: nodes.start, to: nodes.likes, likes: true, next: false },
            { from: nodes.start, to: nodes.messages, likes: false, next: false },
            { from: nodes.likes, to: nodes.merged, likes: true, next: true },
            { from: nodes.messages, to: nodes.merged, likes: false, next: true },
          ];
          return (
            <svg key={id} viewBox={box} aria-hidden className={cn("h-auto w-full", className)}>
              <defs>
                <marker
                  id={`orm-arrow-${id}`}
                  viewBox="0 0 10 10"
                  refX={6}
                  refY={5}
                  markerWidth={5}
                  markerHeight={5}
                  orient="auto-start-reverse"
                >
                  <path d="M1 1 L8 5 L1 9" fill="none" stroke="context-stroke" strokeWidth={2} />
                </marker>
              </defs>
              {edges.map(({ from, to, likes, next }) => {
                const on = likes === viaLikes;
                return (
                  <path
                    key={`${likes}-${next}`}
                    d={edge(from, to, vertical, on && next)}
                    fill="none"
                    markerEnd={on || !next ? `url(#orm-arrow-${id})` : undefined}
                    className="transition-[stroke,opacity] duration-500 motion-reduce:transition-none"
                    stroke={on ? (next ? (likes ? "#00a3b4" : "#d79a00") : "#121212") : "#dcdcdb"}
                    strokeWidth={on && next ? 4 : 2}
                  />
                );
              })}
              <VersionCard node={nodes.start} off={false} />
              <VersionCard
                node={nodes.likes}
                off={!viaLikes}
                here={viaLikes ? "Production" : undefined}
              />
              <VersionCard
                node={nodes.messages}
                off={viaLikes}
                here={viaLikes ? undefined : "Your teammate"}
              />
              <VersionCard node={nodes.merged} off={false} />
            </svg>
          );
        })}
        <p
          aria-live={playing ? "off" : "polite"}
          className="mt-4 text-center text-base font-medium text-foreground"
        >
          {path.summary}
        </p>
      </Panel>
    </div>
  );
}
