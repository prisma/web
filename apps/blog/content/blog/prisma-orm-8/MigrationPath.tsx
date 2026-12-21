"use client";

import { useState } from "react";
import { DatabaseObject, Scene, type Database } from "./Scene";

type CardId = "base" | "order" | "message" | "merged";
type EdgeId = "add_order" | "add_message" | "add_message_after_order" | "add_order_after_message";
type Accent = "yellow" | "cyan";
type Point = { x: number; y: number };
type Model = { name: string; accent?: Accent };
type Tone = "applied" | "run" | "off";

const EDGES: Record<EdgeId, { from: CardId; to: CardId; side: -1 | 1; accent: Accent }> = {
  add_order: { from: "base", to: "order", side: -1, accent: "yellow" },
  add_message: { from: "base", to: "message", side: 1, accent: "cyan" },
  add_message_after_order: { from: "order", to: "merged", side: -1, accent: "cyan" },
  add_order_after_message: { from: "message", to: "merged", side: 1, accent: "yellow" },
};
const EDGE_IDS = Object.keys(EDGES) as EdgeId[];

type Layout = {
  name: "wide" | "narrow";
  width: number;
  height: number;
  font: number;
  mono: number;
  cards: Record<CardId, Point & { rows: Model[][]; tag?: string }>;
  labels: Record<EdgeId, Point>;
  databases: Record<Database, Point & { size: number; name: string }>;
};

const USER = { name: "User" };
const LISTING = { name: "Listing" };
const ORDER: Model = { name: "Order", accent: "yellow" };
const MESSAGE: Model = { name: "Message", accent: "cyan" };

const LAYOUTS: Layout[] = [
  {
    name: "wide",
    width: 760,
    height: 578,
    font: 15,
    mono: 15,
    cards: {
      base: { x: 380, y: 508, rows: [[USER, LISTING]], tag: "Contract" },
      order: { x: 190, y: 292, rows: [[USER, LISTING, ORDER]] },
      message: { x: 570, y: 292, rows: [[USER, LISTING, MESSAGE]] },
      merged: { x: 380, y: 84, rows: [[USER, LISTING, ORDER, MESSAGE]], tag: "main" },
    },
    labels: {
      add_order: { x: 272, y: 396 },
      add_message: { x: 488, y: 396 },
      add_message_after_order: { x: 232, y: 184 },
      add_order_after_message: { x: 528, y: 184 },
    },
    databases: {
      production: { x: 98, y: 384, size: 106, name: "Production" },
      bob: { x: 662, y: 384, size: 106, name: "Bob’s database" },
    },
  },
  {
    name: "narrow",
    width: 400,
    height: 690,
    font: 15,
    mono: 13.5,
    cards: {
      base: { x: 200, y: 626, rows: [[USER, LISTING]], tag: "Contract" },
      order: { x: 82, y: 360, rows: [[{ ...ORDER, name: "+ Order" }]] },
      message: { x: 318, y: 360, rows: [[{ ...MESSAGE, name: "+ Message" }]] },
      merged: {
        x: 200,
        y: 92,
        rows: [
          [USER, LISTING],
          [ORDER, MESSAGE],
        ],
        tag: "main",
      },
    },
    labels: {
      add_order: { x: 118, y: 528 },
      add_message: { x: 284, y: 528 },
      add_message_after_order: { x: 142, y: 272 },
      add_order_after_message: { x: 284, y: 190 },
    },
    databases: {
      production: { x: 180, y: 400, size: 84, name: "Production" },
      bob: { x: 204, y: 400, size: 84, name: "Bob’s database" },
    },
  },
];

const CHIP_WIDTHS: Record<string, number> = {
  User: 57,
  Listing: 72,
  Order: 66,
  Message: 90,
  "+ Order": 78,
  "+ Message": 103,
};

function cardSize({ cards }: Layout, id: CardId) {
  const rows = cards[id].rows.map((row) =>
    row.reduce((sum, { name }) => sum + CHIP_WIDTHS[name] + 8, -8),
  );
  return { width: Math.max(...rows) + 28, height: rows.length * 40 + 22 };
}

function ContractCard({ layout, id, off }: { layout: Layout; id: CardId; off: boolean }) {
  const { font } = layout;
  const card = layout.cards[id];
  const { width, height } = cardSize(layout, id);
  const tagWidth = card.tag ? card.tag.length * font * 0.53 + 42 : 0;
  return (
    <g
      className="o8-contract"
      data-off={off ? "" : undefined}
      transform={`translate(${card.x} ${card.y})`}
    >
      {id === "merged" && (
        <rect
          className="o8-rim"
          x={-width / 2 - 2}
          y={-height / 2 - 2}
          width={width + 4}
          height={height + 4}
          rx={18}
          fill={`url(#o8-spectrum-${layout.name})`}
        />
      )}
      <rect
        className="o8-face"
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        rx={16}
      />
      {card.rows.map((row, index) => {
        const total = row.reduce((sum, { name }) => sum + CHIP_WIDTHS[name] + 8, -8);
        const y = (index - (card.rows.length - 1) / 2) * 40 + (card.tag ? 3 : 0);
        let left = -total / 2;
        return row.map(({ name, accent }) => {
          const x = left;
          const w = CHIP_WIDTHS[name];
          left += w + 8;
          return (
            <g key={name} className="o8-model" data-accent={accent}>
              <rect x={x} y={y - 16} width={w} height={32} rx={9} />
              <text x={x + w / 2} y={y + font * 0.36} fontSize={font}>
                {name}
              </text>
            </g>
          );
        });
      })}
      {card.tag && (
        <g className="o8-tag" transform={`translate(0 ${-height / 2 - 4})`}>
          <rect x={-tagWidth / 2} y={-14} width={tagWidth} height={28} rx={8} />
          <g transform={`translate(${-tagWidth / 2 + 9} -7)`}>
            {card.tag === "main" ? (
              <g className="o8-tag-icon" transform="scale(0.875)">
                <circle cx={5} cy={3.5} r={1.6} />
                <circle cx={5} cy={12.5} r={1.6} />
                <circle cx={11} cy={5.5} r={1.6} />
                <path d="M5 5.1v5.8M11 7.1c0 2.4-6 1.6-6 3.8" />
              </g>
            ) : (
              <>
                <rect className="o8-tag-icon" x={1} y={1} width={12} height={12} rx={2.5} />
                <path d="M4 5h6M4 9h4" />
              </>
            )}
          </g>
          <text x={10} y={font * 0.35} fontSize={font - 0.5}>
            {card.tag}
          </text>
        </g>
      )}
    </g>
  );
}

function Edge({ layout, id, tone }: { layout: Layout; id: EdgeId; tone: Tone }) {
  const { from, to, side, accent } = EDGES[id];
  const a = layout.cards[from];
  const b = layout.cards[to];
  const start = {
    x: a.x + (from === "base" ? side * 32 : 0),
    y: a.y - cardSize(layout, from).height / 2,
  };
  const end = {
    x: b.x + (to === "merged" ? side * cardSize(layout, to).width * 0.17 : 0),
    y: b.y + cardSize(layout, to).height / 2 + 11,
  };
  const middle = (start.y + end.y) / 2;
  const path = `M${start.x},${start.y} C${start.x},${middle} ${end.x},${middle} ${end.x},${end.y}`;
  return (
    <g className="o8-route" data-accent={accent} data-tone={tone}>
      <path className="o8-route-edge" d={path} />
      <path d={path} />
      <path d={`M${end.x - 9},${end.y + 7} L${end.x},${end.y - 4} L${end.x + 9},${end.y + 7}`} />
    </g>
  );
}

const STATUS: Record<Tone, string> = {
  applied: "✓ already run",
  run: "→ will run",
  off: "not needed",
};

function MigrationLabel({ layout, id, tone }: { layout: Layout; id: EdgeId; tone: Tone }) {
  const { x, y } = layout.labels[id];
  const { mono } = layout;
  const width = id.length * mono * 0.62 + 44;
  const status = STATUS[tone];
  const statusWidth = status.length * 6.9 + 20;
  return (
    <g
      className="o8-migration"
      data-accent={EDGES[id].accent}
      data-tone={tone}
      transform={`translate(${x} ${y})`}
    >
      <rect
        className="o8-status"
        x={-statusWidth / 2}
        y={8}
        width={statusWidth}
        height={32}
        rx={11}
      />
      <text className="o8-status-text" y={33} fontSize={13.5}>
        {status}
      </text>
      <rect className="o8-pill" x={-width / 2} y={-16} width={width} height={32} rx={16} />
      <circle cx={-width / 2 + 16} r={4} />
      <text className="o8-migration-name" x={9} y={mono * 0.33} fontSize={mono}>
        {id}
      </text>
    </g>
  );
}

const PATHS: Record<
  Database,
  { label: string; applied: EdgeId; run: EdgeId; off: CardId; summary: string }
> = {
  production: {
    label: "Production",
    applied: "add_order",
    run: "add_message_after_order",
    off: "message",
    summary:
      "Production has already run add_order. It will run add_message_after_order to reach the contract on main, and it doesn’t need add_message or add_order_after_message.",
  },
  bob: {
    label: "Bob’s database",
    applied: "add_message",
    run: "add_order_after_message",
    off: "order",
    summary:
      "Bob’s database has already run add_message. It will run add_order_after_message to reach the contract on main, and it doesn’t need add_order or add_message_after_order.",
  },
};

/** The finished graph, showing which migrations one database still has to run. */
export function DatabasePath() {
  const [database, setDatabase] = useState<Database>("production");
  const path = PATHS[database];
  const toneOf = (id: EdgeId): Tone =>
    id === path.run ? "run" : id === path.applied ? "applied" : "off";
  return (
    <Scene
      header={
        <>
          <p className="o8-scene-title">Which migrations will run?</p>
          <div className="o8-switch" role="group" aria-label="Choose a database">
            {(Object.keys(PATHS) as Database[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === database}
                onClick={() => setDatabase(id)}
              >
                {PATHS[id].label}
              </button>
            ))}
          </div>
        </>
      }
    >
      {LAYOUTS.map((layout) => (
        <svg
          key={layout.name}
          className="o8-svg"
          data-layout={layout.name}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`o8-spectrum-${layout.name}`}>
              <stop offset="0" stopColor="#01d7e4" />
              <stop offset="0.52" stopColor="#f3c306" />
              <stop offset="1" stopColor="#f34a60" />
            </linearGradient>
          </defs>
          <rect
            className="o8-halo"
            x={layout.cards.merged.x - cardSize(layout, "merged").width / 2 - 14}
            y={layout.cards.merged.y - cardSize(layout, "merged").height / 2 - 14}
            width={cardSize(layout, "merged").width + 28}
            height={cardSize(layout, "merged").height + 28}
            rx={36}
            fill={`url(#o8-spectrum-${layout.name})`}
          />
          {EDGE_IDS.map((id) => (
            <Edge key={id} layout={layout} id={id} tone={toneOf(id)} />
          ))}
          {(Object.keys(layout.cards) as CardId[]).map((id) => (
            <ContractCard key={id} layout={layout} id={id} off={id === path.off} />
          ))}
          <DatabaseObject
            key={database}
            database={database}
            font={layout.font}
            dot={EDGES[path.applied].accent}
            {...layout.databases[database]}
          />
          {EDGE_IDS.map((id) => (
            <MigrationLabel key={id} layout={layout} id={id} tone={toneOf(id)} />
          ))}
        </svg>
      ))}
      <p className="o8-sr" aria-live="polite">
        {path.summary}
      </p>
    </Scene>
  );
}
