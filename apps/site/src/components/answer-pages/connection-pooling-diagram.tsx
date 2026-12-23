// Five functions, two connections: how PgBouncer in Prisma Postgres shares a
// few database connections between many function instances. Rebuilt from the
// "Five functions, two connections" design mockup in the same language as the
// serverless guide's diagram: HTML and CSS boxes that size to their text, with
// SVG only for connectors and logos. The connector SVGs sit in fixed-width
// columns, so they are never stretched and the moving connection dots keep
// their shape. Below 760px of figure width the diagram stacks. Counts are an
// illustration; paths follow docs/postgres/database/connection-pooling.mdx.
// PostgreSQL carries no version.

import { Logo, PGBOUNCER_LOGO, POSTGRES_LOGO, PRISMA_LOGO } from "./diagram-logos";
import styles from "./diagram.module.css";

const CYAN = "#01D7E4";
const LINE = "var(--diagram-line)";
const LABEL = "text-[10.5px] font-medium tracking-[0.1em] text-(--diagram-muted) uppercase";
const NOTE = "text-[11px] leading-4 text-(--diagram-muted)";

const FUNCTIONS = [1, 2, 3, 4, 5];

// Wide layout geometry, in px. Both panels share it so their contents line up:
// 1px border + 20px padding, a 20px header row, a 16px gap, then the stack.
const INSET = 21;
const STACK_TOP = INSET + 20 + 16;
const ROW_H = 48;
const ROW_GAP = 12;
const STACK_H = FUNCTIONS.length * ROW_H + (FUNCTIONS.length - 1) * ROW_GAP;
const MID = STACK_H / 2;
const rowY = (i: number) => i * (ROW_H + ROW_GAP) + ROW_H / 2;

// The fan-in connector spans the gap column plus each panel's inset, so its
// rings start on the function boxes' edges and its arrowhead meets PgBouncer.
const GAP_W = 168;
const FAN_W = GAP_W + 2 * INSET;
const BUS_X = FAN_W / 2;
const TIP = 7;

const DB_OFFSETS = [-16, 16];

const PACKET_DUR = 7;

function Arrow({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - TIP} ${y - 3.5} L${x} ${y} L${x - TIP} ${y + 3.5} Z`} fill={CYAN} />;
}

/** A connection travelling from a function, down the bus and into PgBouncer. */
function Packet({ i }: { i: number }) {
  const y = rowY(i);
  const end = FAN_W - TIP;
  const a = BUS_X;
  const b = Math.abs(MID - y);
  const total = a + b + (end - BUS_X);
  return (
    <circle r="3" fill={CYAN} opacity="0">
      <animateMotion
        dur={`${PACKET_DUR}s`}
        begin={`${-i * (PACKET_DUR / FUNCTIONS.length)}s`}
        repeatCount="indefinite"
        calcMode="linear"
        keyTimes="0;0.28;0.52;0.88;1"
        keyPoints={`0;${(a / total).toFixed(4)};${((a + b) / total).toFixed(4)};1;1`}
        path={`M0 ${y} H${BUS_X} V${MID} H${end}`}
      />
      <animate
        attributeName="opacity"
        dur={`${PACKET_DUR}s`}
        begin={`${-i * (PACKET_DUR / FUNCTIONS.length)}s`}
        repeatCount="indefinite"
        keyTimes="0;0.04;0.88;0.96;1"
        values="0;1;1;0;0"
      />
    </circle>
  );
}

function FanIn() {
  return (
    <svg
      aria-hidden
      width={FAN_W}
      height={STACK_H}
      viewBox={`0 0 ${FAN_W} ${STACK_H}`}
      className="relative z-10 overflow-visible"
      style={{ marginLeft: -INSET, marginRight: -INSET }}
    >
      <g fill="none" stroke={LINE} strokeWidth="1.5" strokeLinecap="round">
        {FUNCTIONS.map((_, i) => (
          <path key={i} d={`M0 ${rowY(i)} H${BUS_X}`} />
        ))}
        <path d={`M${BUS_X} ${rowY(0)} V${rowY(FUNCTIONS.length - 1)}`} />
        <path d={`M${BUS_X} ${MID} H${FAN_W - TIP}`} />
      </g>
      <Arrow x={FAN_W} y={MID} />
      {FUNCTIONS.map((_, i) => (
        <circle
          key={i}
          cx="0"
          cy={rowY(i)}
          r="4"
          fill="var(--card)"
          stroke={CYAN}
          strokeWidth="2"
        />
      ))}
      <g className="motion-reduce:hidden">
        {FUNCTIONS.map((_, i) => (
          <Packet key={i} i={i} />
        ))}
      </g>
    </svg>
  );
}

/**
 * The two database connections between PgBouncer and PostgreSQL. HTML rather
 * than SVG so the lines can take whatever width is left; the dots move by a
 * percentage of that width.
 */
function DbConnections({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative self-stretch ${className}`}>
      <p className={`absolute inset-x-0 px-2 text-center ${NOTE}`} style={{ bottom: MID + 26 }}>
        2 database connections
      </p>
      {DB_OFFSETS.map((dy, i) => (
        <div key={dy} className="absolute inset-x-0" style={{ top: MID + dy }}>
          <div className="mr-[7px] h-[1.5px] -translate-y-1/2" style={{ background: LINE }} />
          <svg viewBox="0 0 7 7" className="absolute top-0 right-0 size-[7px] -translate-y-1/2">
            <path d="M0 0 L7 3.5 L0 7 Z" fill={CYAN} />
          </svg>
          <span
            className="absolute top-0 left-0 size-1.5 -translate-y-1/2 rounded-full opacity-0 animate-[pool-db_3.5s_linear_infinite] motion-reduce:hidden"
            style={{ background: CYAN, animationDelay: `${-i * 1.75}s` }}
          />
        </div>
      ))}
    </div>
  );
}

function FunctionBox({ n, className = "" }: { n: number; className?: string }) {
  return (
    <div
      className={`flex min-w-0 items-center gap-3 rounded-xl border border-(--diagram-edge) bg-card px-4 text-[12.5px] font-medium tracking-[-0.01em] text-(--diagram-ink) ${className}`}
    >
      <span aria-hidden className="size-2 flex-none rounded-[2px]" style={{ background: CYAN }} />
      <span className="truncate">Function {n}</span>
    </div>
  );
}

function PgBouncer({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 rounded-xl border border-(--diagram-edge) bg-card px-3.5 animate-[pool-pulse_7s_ease-in-out_infinite] motion-reduce:animate-none ${className}`}
    >
      <Logo logo={PGBOUNCER_LOGO} className="h-4 w-[18px]" />
      <div className="min-w-0 leading-tight">
        <div className="text-[12.5px] font-semibold tracking-[-0.01em] text-(--diagram-ink)">
          PgBouncer
        </div>
        <div className="mt-1 text-[11px] whitespace-nowrap text-(--diagram-muted)">
          Transaction mode
        </div>
      </div>
    </div>
  );
}

function PrismaHeader() {
  return (
    <div className="flex h-5 items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.1em] text-(--diagram-ink) uppercase">
        <Logo logo={PRISMA_LOGO} className="size-3.5" />
        Prisma Postgres
      </span>
      <span className="rounded-full border border-(--diagram-edge) bg-card px-2.5 py-0.5 text-[10.5px] font-medium text-(--diagram-muted)">
        One region
      </span>
    </div>
  );
}

function HostPill() {
  return (
    <span className="rounded-full border border-(--diagram-edge) bg-card px-2.5 py-1 font-[family-name:var(--font-code)] text-[10.5px] leading-none whitespace-nowrap text-(--diagram-ink)">
      pooled.db.prisma.io
    </span>
  );
}

function WideDiagram() {
  return (
    <div className="hidden grid-cols-[minmax(150px,180fr)_168px_minmax(0,416fr)] @min-[760px]:grid">
      <div className="rounded-2xl border border-dashed border-(--diagram-dashed) bg-background p-5">
        <div className={`flex h-5 items-center ${LABEL}`}>Your app</div>
        <div className="mt-4 grid gap-3" style={{ height: STACK_H }}>
          {FUNCTIONS.map((n) => (
            <FunctionBox key={n} n={n} className="h-12" />
          ))}
        </div>
      </div>

      <div className="relative" style={{ paddingTop: STACK_TOP }}>
        <div className="absolute left-1/2 -translate-x-1/2" style={{ top: INSET - 1 }}>
          <HostPill />
        </div>
        <FanIn />
        <p
          className={`absolute inset-x-0 text-center ${NOTE}`}
          style={{ top: STACK_TOP + rowY(FUNCTIONS.length - 1) + 12 }}
        >
          5 client connections
        </p>
      </div>

      <div className="rounded-2xl border border-(--diagram-zone-edge) bg-(--diagram-zone) p-5">
        <PrismaHeader />
        <div className="mt-4 flex items-center" style={{ height: STACK_H }}>
          <PgBouncer className="h-24 min-w-0 flex-[0_1_210px]" />
          <DbConnections className="min-w-[96px] flex-1" />
          <div className="flex h-[216px] w-[120px] flex-none flex-col items-center justify-center gap-3 rounded-xl border border-(--diagram-edge) bg-card">
            <Logo logo={POSTGRES_LOGO} className="h-8 w-[31px]" />
            <span className="text-[13px] font-semibold tracking-[-0.01em] text-(--diagram-ink)">
              PostgreSQL
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DownArrow({ double = false }: { double?: boolean }) {
  const xs = double ? [3, 15] : [9];
  return (
    <svg aria-hidden viewBox="0 0 18 26" className="h-6 w-[18px] flex-none">
      {xs.map((x) => (
        <g key={x}>
          <path d={`M${x} 0 V19`} stroke={LINE} strokeWidth="1.5" />
          <path d={`M${x - 3.5} 19 L${x} 26 L${x + 3.5} 19 Z`} fill={CYAN} />
        </g>
      ))}
    </svg>
  );
}

function NarrowDiagram() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-3 @min-[760px]:hidden">
      <div className="rounded-2xl border border-dashed border-(--diagram-dashed) bg-background p-4">
        <span className={LABEL}>Your app</span>
        <div className="mt-3 grid gap-2">
          {FUNCTIONS.map((n) => (
            <FunctionBox key={n} n={n} className="h-10" />
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className={NOTE}>5 client connections</span>
        <DownArrow />
        <HostPill />
      </div>
      <div className="rounded-2xl border border-(--diagram-zone-edge) bg-(--diagram-zone) p-4">
        <PrismaHeader />
        <PgBouncer className="mt-3 py-3.5" />
        <div className="flex items-center justify-center gap-2 py-2">
          <DownArrow double />
          <span className={NOTE}>2 database connections</span>
        </div>
        <div className="flex items-center justify-center gap-3 rounded-xl border border-(--diagram-edge) bg-card px-3 py-4">
          <Logo logo={POSTGRES_LOGO} className="h-7 w-[27px]" />
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-(--diagram-ink)">
            PostgreSQL
          </span>
        </div>
      </div>
    </div>
  );
}

/** Five function instances sharing two database connections through PgBouncer. */
export function ConnectionPoolingDiagram() {
  return (
    <figure
      className={`${styles.palette} not-prose @container my-12 xl:-mr-[140px]`}
      aria-label="Five function instances connect to PgBouncer at pooled.db.prisma.io, which shares two database connections to PostgreSQL between them."
    >
      <WideDiagram />
      <NarrowDiagram />
      <figcaption className="mx-auto mt-6 max-w-xl border-t border-(--diagram-zone-edge) pt-5 text-[12.5px] leading-5 text-(--diagram-muted) @min-[760px]:max-w-none">
        <b className="font-semibold text-foreground">Five functions, two connections.</b> PgBouncer
        lends each transaction a free database connection, then takes it back. The numbers are an
        illustration: your plan sets each database's pooled connection limit.
      </figcaption>
    </figure>
  );
}
