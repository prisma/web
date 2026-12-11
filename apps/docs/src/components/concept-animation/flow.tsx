"use client";

import { type CSSProperties, useId } from "react";
import type {
  FlowEdge,
  FlowIconName,
  FlowNode,
  FlowRow,
  FlowScene,
  FlowVariant,
  RowOrigin,
  Side,
} from "./flow-presets";
import { AppWindow, Network } from "lucide-react";
import { withDocsBasePath } from "@/lib/urls";
import { PlayerShell } from "./shell";

const EDGE_COLOR = "var(--color-fd-muted-foreground)";
// The brand mono face, with the previous stack kept as the fallback chain.
const MONO = "var(--font-mono, ui-monospace), ui-monospace, SFMono-Regular, Menlo, monospace";

/**
 * Box styling per role. Boxes are quiet and neutral: a faint ink lift on the
 * card with a hairline edge, ink labels and muted sub-lines. A role's colour is
 * a sprinkle of the Prisma prism palette, not a fill: a thin stripe on the
 * box's left edge. Cyan, yellow and red keep roles apart where a diagram has
 * several (production, variables, scopes).
 */
type Accent = "cyan" | "yellow" | "red" | null;

const ACCENT: Record<FlowVariant, Accent> = {
  source: "cyan",
  production: "cyan",
  vars: "yellow",
  project: "yellow",
  branch: "yellow",
  scope: "red",
  resolved: null,
  infra: null,
  neutral: null,
};

const ACCENT_FILL: Record<Exclude<Accent, null>, string> = {
  cyan: "fill-prism-cyan-500 dark:fill-prism-cyan-400",
  yellow: "fill-prism-yellow-500 dark:fill-prism-yellow-400",
  red: "fill-prism-red-500 dark:fill-prism-red-400",
};

const ACCENT_STROKE: Record<Exclude<Accent, null>, string> = {
  cyan: "stroke-prism-cyan-500 dark:stroke-prism-cyan-400",
  yellow: "stroke-prism-yellow-500 dark:stroke-prism-yellow-400",
  red: "stroke-prism-red-500 dark:stroke-prism-red-400",
};

const NEUTRAL_BOX = {
  rect: "fill-fd-foreground/[0.03] stroke-stroke-neutral",
  label: "fill-fd-foreground",
  sub: "fill-fd-muted-foreground",
};

const BOX: Record<FlowVariant, { rect: string; label: string; sub: string }> = Object.fromEntries(
  (Object.keys(ACCENT) as FlowVariant[]).map((variant) => {
    return [
      variant,
      {
        ...NEUTRAL_BOX,
        // Infra boxes stay see-through (dashed, drawn below).
        rect: variant === "infra" ? "fill-transparent stroke-stroke-neutral" : NEUTRAL_BOX.rect,
      },
    ];
  }),
) as Record<FlowVariant, { rect: string; label: string; sub: string }>;

type ChipKind = "vars" | "scope" | "production";
const CHIP_ACCENT: Record<ChipKind, Exclude<Accent, null>> = {
  vars: "yellow",
  scope: "red",
  production: "cyan",
};
function chipKind(variant: string): ChipKind {
  if (variant === "vars") return "vars";
  if (variant === "production") return "production";
  return "scope";
}

/** Coloured bar drawn beside a variable row, by where its value came from. */
const ORIGIN_BAR: Record<RowOrigin, string> = {
  production: ACCENT_FILL.cyan,
  preview: ACCENT_FILL.yellow,
  override: ACCENT_FILL.red,
};
// Small (10px) labels, so a step darker in light than the bars to clear 4.5:1.
const ORIGIN_TEXT: Record<RowOrigin, string> = {
  production: "fill-prism-cyan-900 dark:fill-prism-cyan-300",
  preview: "fill-prism-yellow-900 dark:fill-prism-yellow-300",
  override: "fill-prism-red-800 dark:fill-prism-red-300",
};

const ROW_H = 23;
const ROW_TOP = 34;

interface Point {
  x: number;
  y: number;
}

function anchor(n: FlowNode, side: Side, dy = 0): Point {
  switch (side) {
    case "l":
      return { x: n.x, y: n.y + n.h / 2 + dy };
    case "r":
      return { x: n.x + n.w, y: n.y + n.h / 2 + dy };
    case "t":
      return { x: n.x + n.w / 2, y: n.y };
    case "b":
      return { x: n.x + n.w / 2, y: n.y + n.h };
  }
}

/** Orthogonal waypoints between two anchors, based on which side each exits. */
function routePoints(a: Point, fromSide: Side, b: Point, toSide: Side, bendX?: number): Point[] {
  const horizFrom = fromSide === "l" || fromSide === "r";
  const horizTo = toSide === "l" || toSide === "r";
  if (horizFrom && horizTo) {
    const midX = bendX ?? (a.x + b.x) / 2;
    return [a, { x: midX, y: a.y }, { x: midX, y: b.y }, b];
  }
  if (horizFrom && !horizTo) return [a, { x: b.x, y: a.y }, b];
  if (!horizFrom && horizTo) return [a, { x: a.x, y: b.y }, b];
  const midY = (a.y + b.y) / 2;
  return [a, { x: a.x, y: midY }, { x: b.x, y: midY }, b];
}

/** Polyline with rounded corners. */
function roundedPath(pts: Point[], r = 9): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const len1 = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    const len2 = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
    const rr = Math.min(r, len1 / 2, len2 / 2);
    const s = { x: p1.x - ((p1.x - p0.x) / len1) * rr, y: p1.y - ((p1.y - p0.y) / len1) * rr };
    const e = { x: p1.x + ((p2.x - p1.x) / len2) * rr, y: p1.y + ((p2.y - p1.y) / len2) * rr };
    d += ` L ${s.x} ${s.y} Q ${p1.x} ${p1.y} ${e.x} ${e.y}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function Edge({
  edge,
  byId,
  visible,
}: {
  edge: FlowEdge;
  byId: Map<string, FlowNode>;
  visible: boolean;
}) {
  const from = byId.get(edge.from);
  const to = byId.get(edge.to);
  if (!from || !to) return null;
  const pts = routePoints(
    anchor(from, edge.fromSide, edge.fromDy ?? 0),
    edge.fromSide,
    anchor(to, edge.toSide, edge.toDy ?? 0),
    edge.toSide,
    edge.bendX,
  );
  const d = roundedPath(pts);

  const mid = Math.floor((pts.length - 1) / 2);
  const lx = (pts[mid].x + pts[mid + 1].x) / 2;
  const ly = (pts[mid].y + pts[mid + 1].y) / 2;
  const labelW = edge.label ? edge.label.length * 6 + 12 : 0;

  return (
    <g
      className="transition-opacity duration-[450ms] motion-reduce:transition-none"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <path
        d={d}
        fill="none"
        stroke={EDGE_COLOR}
        strokeWidth={1.5}
        strokeOpacity={0.75}
        strokeLinecap="round"
        markerEnd="url(#flow-arrow)"
        pathLength={edge.dashed ? undefined : 1}
        strokeDasharray={edge.dashed ? "5 4" : 1}
        strokeDashoffset={edge.dashed ? undefined : visible ? 0 : 1}
        className={
          edge.dashed
            ? undefined
            : "transition-[stroke-dashoffset] duration-[650ms] ease-out motion-reduce:transition-none"
        }
      />
      {edge.label ? (
        <g>
          <rect
            x={lx - labelW / 2}
            y={ly - 9}
            width={labelW}
            height={18}
            rx={5}
            className="fill-fd-card stroke-stroke-neutral"
            strokeWidth={1}
          />
          <text
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10.5}
            fontWeight={500}
            className="fill-fd-muted-foreground"
          >
            {edge.label}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function Rows({ node, rows }: { node: FlowNode; rows: FlowRow[] }) {
  const rowTop = node.subBelow ? ROW_TOP + 12 : ROW_TOP;
  return (
    <>
      {rows.map((row, i) => {
        const y0 = node.y + rowTop + i * ROW_H;
        const cy = y0 + ROW_H / 2;
        return (
          <g key={`${node.id}-${row.key}`}>
            <rect
              x={node.x + 12}
              y={y0 + 3}
              width={3}
              height={ROW_H - 6}
              rx={1.5}
              className={ORIGIN_BAR[row.origin]}
            />
            <text
              x={node.x + 22}
              y={cy}
              dominantBaseline="central"
              fontSize={11}
              fontFamily={MONO}
              className="fill-fd-foreground"
            >
              {row.key}
            </text>
            <text
              x={node.x + node.w - 12}
              y={cy}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={11}
              fontFamily={MONO}
              className="fill-fd-muted-foreground"
            >
              {row.value}
            </text>
          </g>
        );
      })}
    </>
  );
}

function Chips({ node }: { node: FlowNode }) {
  const chips = node.chips ?? [];
  const gap = 8;
  const padX = 12;
  const chipH = 34;
  const widths = chips.map((c) => Math.max(38, c.label.length * 6.6 + 18));
  const total = widths.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
  let x = node.x + Math.max(padX, (node.w - total) / 2);
  const y = node.y + (node.h - chipH) / 2;
  return (
    <>
      {chips.map((chip, i) => {
        const w = widths[i];
        const kind = chipKind(chip.variant);
        const cell = (
          <g key={chip.label}>
            <rect
              x={x}
              y={y}
              width={w}
              height={chipH}
              rx={7}
              strokeWidth={1.25}
              strokeOpacity={0.6}
              // Neutral like the boxes; the role shows as a thin prism edge.
              className={`fill-fd-foreground/[0.03] ${ACCENT_STROKE[CHIP_ACCENT[kind]]}`}
            />
            <text
              x={x + w / 2}
              y={y + chipH / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={11}
              fontWeight={500}
              className="fill-fd-foreground"
            >
              {chip.label}
            </text>
          </g>
        );
        x += w + gap;
        return cell;
      })}
    </>
  );
}

function Node({
  node,
  rows,
  visible,
  emphasized,
}: {
  node: FlowNode;
  rows?: FlowRow[];
  visible: boolean;
  emphasized: boolean;
}) {
  const style = BOX[node.variant];
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  const hasRows = rows != null && rows.length > 0;
  // Row boxes get a left-aligned header; chip and plain boxes don't.
  const titled = hasRows;
  const groupStyle: CSSProperties = {
    opacity: visible ? 1 : 0,
    transform: visible ? "scale(1)" : "scale(0.96)",
    transformBox: "fill-box",
    transformOrigin: "center",
  };

  return (
    <g
      className="transition duration-[450ms] ease-out motion-reduce:transition-none"
      style={groupStyle}
    >
      <rect
        x={node.x}
        y={node.y}
        width={node.w}
        height={node.h}
        rx={10}
        strokeWidth={1.5}
        strokeDasharray={node.variant === "infra" ? "4 4" : undefined}
        className={style.rect}
      />
      {/* The step's focus changes fill under the same hairline edge: true
          black in dark mode, Eclipse's --secondary grey wash in light (white
          would vanish on the white card). Shown by fill alone, so nothing is
          drawn that arrows could run into. */}
      <rect
        x={node.x + 0.75}
        y={node.y + 0.75}
        width={node.w - 1.5}
        height={node.h - 1.5}
        rx={9.25}
        className="fill-(--eclipse-secondary) transition-opacity duration-[450ms] motion-reduce:transition-none dark:fill-black"
        style={{ opacity: emphasized ? 1 : 0 }}
      />
      {/* The role's colour: a thin prism stripe inside the left edge. */}
      {ACCENT[node.variant] ? (
        <rect
          x={node.x + 1.5}
          y={node.y + 14}
          width={2.5}
          height={Math.max(node.h - 28, 8)}
          rx={1.25}
          className={ACCENT_FILL[ACCENT[node.variant] as Exclude<Accent, null>]}
        />
      ) : null}

      {node.chips ? <Chips node={node} /> : null}

      {titled ? (
        <>
          {/* Header: title left; sub either on its own line below (scope
              boxes, avoids overflow) or to the right (resolved boxes). */}
          <text
            x={node.x + 14}
            y={node.y + (node.subBelow ? 17 : 19)}
            dominantBaseline="central"
            fontSize={12.5}
            fontWeight={600}
            className={style.label}
          >
            {node.label}
          </text>
          {node.sub ? (
            <text
              x={node.subBelow ? node.x + 14 : node.x + node.w - 12}
              y={node.y + (node.subBelow ? 33 : 19)}
              textAnchor={node.subBelow ? "start" : "end"}
              dominantBaseline="central"
              fontSize={10}
              fontFamily={node.subBelow ? MONO : undefined}
              className={node.subOrigin ? ORIGIN_TEXT[node.subOrigin] : style.sub}
            >
              {node.sub}
            </text>
          ) : null}
          {hasRows ? <Rows node={node} rows={rows} /> : null}
        </>
      ) : node.chips ? null : node.icon ? (
        <IconStack node={node} labelClass={style.label} subClass={style.sub} />
      ) : (
        <>
          <text
            x={cx}
            y={node.sub ? cy - 7 : cy}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={14}
            fontWeight={600}
            className={style.label}
          >
            {node.label}
          </text>
          {node.sub ? (
            <text
              x={cx}
              y={cy + 12}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={10.5}
              className={style.sub}
            >
              {node.sub}
            </text>
          ) : null}
        </>
      )}
    </g>
  );
}

const NAMED_ICONS = { app: AppWindow, proxy: Network } satisfies Record<FlowIconName, unknown>;

const ICON_SIZE = 20;
// Logos fill their box edge to edge, while Lucide icons keep 2/24 padding on
// every side, so a Lucide icon is drawn larger to match a logo's visual size.
const LUCIDE_SIZE = ICON_SIZE * (24 / 20);
const LABEL_GAP = 20; // icon bottom to label center
const SUB_GAP = 17; // label center to sub center

/**
 * Icon, label and optional sub stacked and centered in the box, on fixed
 * lines so a row of cards lines up.
 */
function IconStack({
  node,
  labelClass,
  subClass,
}: {
  node: FlowNode;
  labelClass: string;
  subClass: string;
}) {
  const cx = node.x + node.w / 2;
  // Always reserve the sub line, so icons and labels line up across a row of
  // cards whether or not each card has a sub.
  const groupH = ICON_SIZE + LABEL_GAP + SUB_GAP + 6;
  const top = node.y + (node.h - groupH) / 2;
  const labelY = top + ICON_SIZE + LABEL_GAP;
  return (
    <>
      <NodeIcon node={node} x={cx - ICON_SIZE / 2} y={top} />
      <text
        x={cx}
        y={labelY}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={14}
        fontWeight={600}
        className={labelClass}
      >
        {node.label}
      </text>
      {node.sub ? (
        <text
          x={cx}
          y={labelY + SUB_GAP}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={10.5}
          className={subClass}
        >
          {node.sub}
        </text>
      ) : null}
    </>
  );
}

/**
 * A node's icon in the muted text grey: a Lucide icon, or a logo file used as
 * an alpha mask so its brand colours never show.
 */
function NodeIcon({ node, x, y }: { node: FlowNode; x: number; y: number }) {
  // useId can contain characters that are unsafe inside url(#...).
  const maskId = `icon-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  if (!node.icon) return null;
  if (node.icon.startsWith("/")) {
    return (
      <g aria-hidden className="text-fd-muted-foreground">
        <mask id={maskId} style={{ maskType: "alpha" }}>
          <image
            href={withDocsBasePath(node.icon)}
            x={x}
            y={y}
            width={ICON_SIZE}
            height={ICON_SIZE}
          />
        </mask>
        <rect
          x={x}
          y={y}
          width={ICON_SIZE}
          height={ICON_SIZE}
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
    );
  }
  const Icon = NAMED_ICONS[node.icon as FlowIconName];
  const offset = (LUCIDE_SIZE - ICON_SIZE) / 2;
  return (
    <Icon
      x={x - offset}
      y={y - offset}
      width={LUCIDE_SIZE}
      height={LUCIDE_SIZE}
      strokeWidth={1.75}
      aria-hidden
      className="text-fd-muted-foreground"
    />
  );
}

function Legend({ scene }: { scene: FlowScene }) {
  const items = scene.legend ?? [];
  if (items.length === 0) return null;
  const widths = items.map((it) => 16 + it.label.length * 5.6 + 22);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = (scene.width - total) / 2;
  const y = scene.height - 16;
  return (
    <>
      {items.map((it, i) => {
        const startX = x;
        x += widths[i];
        return (
          <g key={it.origin}>
            <rect
              x={startX}
              y={y - 5}
              width={10}
              height={10}
              rx={2.5}
              className={ORIGIN_BAR[it.origin]}
            />
            <text
              x={startX + 16}
              y={y}
              dominantBaseline="central"
              fontSize={10.5}
              className="fill-fd-muted-foreground"
            >
              {it.label}
            </text>
          </g>
        );
      })}
    </>
  );
}

function FlowDiagram({ scene, active }: { scene: FlowScene; active: number }) {
  const step = scene.steps[active];
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));
  const visibleNodes = new Set(step.nodes);
  const visibleEdges = new Set(step.edges);
  const emphasized = new Set(step.emphasize ?? []);

  return (
    <div className="overflow-x-auto px-4 py-5">
      <svg
        viewBox={`0 0 ${scene.width} ${scene.height}`}
        className="mx-auto block h-auto w-full max-w-[760px]"
        role="img"
        aria-label={scene.label}
      >
        <defs>
          <marker
            id="flow-arrow"
            viewBox="0 0 10 10"
            refX={8.5}
            refY={5}
            markerWidth={6.5}
            markerHeight={6.5}
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill={EDGE_COLOR} />
          </marker>
        </defs>

        {scene.groupLabels?.map((g) => (
          <text
            key={g.text}
            x={g.x}
            y={g.y}
            fontSize={11}
            fontWeight={600}
            className="fill-fd-muted-foreground"
            style={{ letterSpacing: "0.04em" }}
          >
            {g.text}
          </text>
        ))}

        {scene.edges.map((edge) => (
          <Edge key={edge.id} edge={edge} byId={byId} visible={visibleEdges.has(edge.id)} />
        ))}
        {scene.nodes.map((node) => (
          <Node
            key={node.id}
            node={node}
            rows={step.rowOverrides?.[node.id] ?? node.rows}
            visible={visibleNodes.has(node.id)}
            emphasized={emphasized.has(node.id)}
          />
        ))}

        <Legend scene={scene} />
      </svg>
    </div>
  );
}

/** Player for the visual box-and-arrow flow scenes. */
export function FlowPlayer({ scene }: { scene: FlowScene }) {
  const steps = scene.steps.map((s) => ({ title: s.title, caption: s.caption }));
  return (
    <PlayerShell label={scene.label} steps={steps}>
      {(active) => <FlowDiagram scene={scene} active={active} />}
    </PlayerShell>
  );
}
