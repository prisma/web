// How apps reach Prisma Postgres: an architecture diagram from the "How apps
// reach Prisma Postgres" design mockup. Built in HTML and CSS grid, as the
// mockup is, so every box sizes to its text and nothing can run past an edge;
// only connectors and logos are SVG. A container query switches between the
// three-row grid and a stacked phone layout. Tokens follow the mockup:
// #E4E4E4 / #EDEDED / #D4D4D4 borders, 12 and 16 px radii, #CFCFCF connectors
// with prism-coloured arrowheads and start rings, mono host pills and grey
// route cells. PostgreSQL carries no version. Paths follow
// docs/postgres/database/connection-pooling.mdx and serverless-driver.mdx.

import type { ReactNode } from "react";
import { Logo, PGBOUNCER_LOGO, POSTGRES_LOGO, PRISMA_LOGO } from "./diagram-logos";
import styles from "./diagram.module.css";

const CYAN = "#01D7E4";
const YELLOW = "#F3C306";
const RED = "#F34A60";

/** Text alternative, also used for the guide's Markdown rendition. */
export const SERVERLESS_PATHS_DIAGRAM_TEXT =
  "How apps reach Prisma Postgres. Serverless functions and Prisma Compute apps connect over TCP to the pooled host, pooled.db.prisma.io, where PgBouncer in transaction mode shares a few database connections. Edge runtimes use the serverless driver over HTTP and WebSockets. Migrations, Prisma Studio and pg_dump use the direct host, db.prisma.io. All three paths reach one PostgreSQL database in the region you chose.";

const ROUTES = [
  {
    key: "pooled",
    color: CYAN,
    title: "Functions",
    sub: "Node.js, Bun",
    host: "pooled.db.prisma.io",
  },
  { key: "driver", color: YELLOW, title: "Edge runtime", sub: "No TCP", host: "@prisma/ppg" },
  {
    key: "direct",
    color: RED,
    title: "Admin tools",
    sub: "Migrations, pg_dump",
    host: "db.prisma.io",
  },
] as const;

type Route = (typeof ROUTES)[number];

const LABEL = "text-[10.5px] font-medium tracking-[0.1em] text-(--diagram-muted) uppercase";

function Dot({ color }: { color: string }) {
  return (
    <span aria-hidden className="size-2 flex-none rounded-[2px]" style={{ background: color }} />
  );
}

/** A white component box: bold name, muted detail, optional leading mark. */
function Box({
  title,
  sub,
  lead,
  className = "",
}: {
  title: string;
  sub: string;
  lead?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 rounded-xl border border-(--diagram-edge) bg-card px-4 py-3.5 ${className}`}
    >
      {lead}
      <div className="min-w-0 leading-tight">
        <div className="text-[12.5px] font-semibold tracking-[-0.01em] whitespace-nowrap text-(--diagram-ink)">
          {title}
        </div>
        <div className="mt-1 text-[11px] whitespace-nowrap text-(--diagram-muted)">{sub}</div>
      </div>
    </div>
  );
}

function HostPill({ text }: { text: string }) {
  return (
    <span className="relative z-10 rounded-full border border-(--diagram-edge) bg-card px-2 py-1 font-[family-name:var(--font-code)] text-[10px] leading-none whitespace-nowrap text-(--diagram-ink)">
      {text}
    </span>
  );
}

function Arrowhead({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 6 6" className={`size-[7px] flex-none ${className}`}>
      <path d="M0 0 L6 3 L0 6 Z" fill={color} />
    </svg>
  );
}

/** A horizontal connector: start ring, line, optional pill on the line, arrowhead. */
function Connector({
  color,
  pill,
  ring = false,
}: {
  color: string;
  pill?: string;
  ring?: boolean;
}) {
  return (
    <div className="relative flex w-full items-center self-center">
      {ring ? (
        <span
          aria-hidden
          className="relative z-10 -ml-[5px] size-[9px] flex-none rounded-full border-2 bg-card"
          style={{ borderColor: color }}
        />
      ) : null}
      <div className="relative flex flex-1 items-center justify-center">
        <span
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-(--diagram-line)"
        />
        {pill ? <HostPill text={pill} /> : null}
      </div>
      <Arrowhead color={color} className="-ml-px" />
    </div>
  );
}

function PrismaLabel() {
  return (
    <span className="inline-flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.1em] text-(--diagram-ink) uppercase">
      <Logo logo={PRISMA_LOGO} className="size-3.5" />
      Prisma Postgres
    </span>
  );
}

function RegionPill() {
  return (
    <span className="rounded-full border border-(--diagram-edge) bg-card px-2.5 py-0.5 text-[10.5px] font-medium text-(--diagram-muted)">
      One region
    </span>
  );
}

/** The "connects through" cell for each route. */
function RouteCell({ route }: { route: Route }) {
  if (route.key === "pooled") {
    return (
      // Below 400px of figure width there is no room for the two cards side by
      // side, so they stack with the arrow pointing down.
      <div className="flex h-full items-stretch rounded-xl border border-(--diagram-inset-edge) bg-(--diagram-inset) p-2 @max-[400px]:flex-col">
        <Box title="Proxy" sub="Connections" className="w-[100px] flex-none @max-[400px]:w-auto" />
        <Arrowhead
          color={CYAN}
          className="mx-2.5 self-center @max-[400px]:mx-0 @max-[400px]:my-1.5 @max-[400px]:rotate-90"
        />
        <Box
          title="PgBouncer"
          sub="Transaction mode"
          className="min-w-0 flex-1"
          lead={<Logo logo={PGBOUNCER_LOGO} className="h-3.5 w-4" />}
        />
      </div>
    );
  }
  const label =
    route.key === "driver"
      ? { title: "Serverless driver", sub: "HTTPS and WebSocket" }
      : { title: "Direct", sub: "Bypasses the pooler" };
  return (
    <div className="flex h-full items-center justify-center gap-2.5 rounded-xl border border-(--diagram-inset-edge) bg-(--diagram-inset) px-4 py-3">
      <span
        aria-hidden
        className="size-1.5 flex-none rounded-full"
        style={{ background: route.color }}
      />
      <div className="text-center leading-tight">
        <div className="text-[12.5px] font-semibold text-(--diagram-ink)">{label.title}</div>
        <div className="mt-1 text-[11px] text-(--diagram-muted)">{label.sub}</div>
      </div>
    </div>
  );
}

function Database({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-3 rounded-xl border border-(--diagram-edge-strong) bg-card px-3 py-4 ${className}`}
    >
      <Logo logo={POSTGRES_LOGO} className="h-7 w-[27px]" />
      <span className="text-[13px] font-semibold tracking-[-0.01em] text-(--diagram-ink)">
        PostgreSQL
      </span>
    </div>
  );
}

/** Wide layout: a three-row grid inside two zones. */
function WideDiagram() {
  // Columns: app card | host connector | route cell | short connector | database.
  return (
    <div
      role="img"
      aria-label={SERVERLESS_PATHS_DIAGRAM_TEXT}
      className="relative hidden grid-cols-[minmax(0,196fr)_minmax(152px,184fr)_minmax(0,320fr)_44px_minmax(0,124fr)] grid-rows-[auto_repeat(3,80px)_16px] gap-y-4 @min-[860px]:grid"
    >
      {/* Zones sit behind the items in the same grid areas. */}
      <div
        aria-hidden
        className="col-start-1 row-span-full row-start-1 rounded-2xl border border-dashed border-(--diagram-dashed) bg-background"
      />
      <div
        aria-hidden
        className="col-span-3 col-start-3 row-span-full row-start-1 -ml-5 rounded-2xl border border-(--diagram-zone-edge) bg-(--diagram-zone)"
      />

      <div className="col-start-1 row-start-1 px-5 pt-5">
        <span className={LABEL}>Your app</span>
      </div>
      <div className="col-span-3 col-start-3 row-start-1 flex items-center justify-between pt-5 pr-4">
        <PrismaLabel />
        <RegionPill />
      </div>

      {ROUTES.map((route, i) => (
        <div key={route.key} className="contents">
          <div className="col-start-1 flex px-4" style={{ gridRowStart: i + 2 }}>
            <Box
              title={route.title}
              sub={route.sub}
              lead={<Dot color={route.color} />}
              className="flex-1"
            />
          </div>
          <div className="col-start-2 flex" style={{ gridRowStart: i + 2 }}>
            <div className="flex flex-1 items-center pr-6 pl-1">
              <Connector color={route.color} pill={route.host} ring />
            </div>
          </div>
          <div className="col-start-3 flex min-w-0 flex-col" style={{ gridRowStart: i + 2 }}>
            <RouteCell route={route} />
          </div>
          <div className="col-start-4 flex items-center px-2" style={{ gridRowStart: i + 2 }}>
            <div className="flex-1">
              <Connector color={route.color} />
            </div>
          </div>
        </div>
      ))}

      <div className="col-start-5 row-span-3 row-start-2 flex pr-4">
        <Database className="flex-1 flex-col gap-2" />
      </div>
    </div>
  );
}

/** Narrow layout: the two zones stacked; each route keeps its colour from app to cell. */
function NarrowDiagram() {
  return (
    <div
      role="img"
      aria-label={SERVERLESS_PATHS_DIAGRAM_TEXT}
      className="mx-auto flex max-w-xl flex-col gap-3 @min-[860px]:hidden"
    >
      <div className="rounded-2xl border border-dashed border-(--diagram-dashed) bg-background p-4">
        <span className={LABEL}>Your app</span>
        <div className="mt-3 grid gap-2.5">
          {ROUTES.map((route) => (
            <div key={route.key} className="flex items-center gap-3">
              <Box
                title={route.title}
                sub={route.sub}
                lead={<Dot color={route.color} />}
                className="flex-1"
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-center">
        <svg aria-hidden viewBox="0 0 10 22" className="h-5 w-2.5">
          <path d="M5 0 V17" stroke="var(--diagram-line)" strokeWidth="1.5" />
          <path d="M1.5 15 L5 21 L8.5 15 Z" fill="var(--diagram-faint)" />
        </svg>
      </div>
      <div className="rounded-2xl border border-(--diagram-zone-edge) bg-(--diagram-zone) p-4">
        <div className="flex items-center justify-between">
          <PrismaLabel />
          <RegionPill />
        </div>
        <div className="mt-3 grid gap-2.5">
          {ROUTES.map((route) => (
            <div key={route.key} className="grid gap-1.5">
              <div className="flex items-center gap-2">
                <Dot color={route.color} />
                <HostPill text={route.host} />
              </div>
              <RouteCell route={route} />
            </div>
          ))}
          <div className="flex justify-center py-1">
            <svg aria-hidden viewBox="0 0 10 22" className="h-5 w-2.5">
              <path d="M5 0 V17" stroke="var(--diagram-line)" strokeWidth="1.5" />
              <path d="M1.5 15 L5 21 L8.5 15 Z" fill="var(--diagram-faint)" />
            </svg>
          </div>
          <Database />
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, name, detail }: { color: string; name: string; detail: string }) {
  return (
    <span className="flex items-start gap-2.5">
      <svg aria-hidden width="24" height="10" viewBox="0 0 24 10" className="mt-[5px] flex-none">
        <path d="M5 5 H23" stroke="var(--diagram-line)" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="5" cy="5" r="4" fill="var(--card)" stroke={color} strokeWidth="2" />
      </svg>
      <span className="leading-5">
        <b className="font-semibold text-foreground">{name}</b>
        <span className="block text-(--diagram-muted)">{detail}</span>
      </span>
    </span>
  );
}

/** How serverless functions, edge runtimes and admin tools reach Prisma Postgres. */
export function ServerlessPathsDiagram() {
  return (
    <figure className={`${styles.palette} not-prose @container my-12 xl:-mr-[140px]`}>
      <WideDiagram />
      <NarrowDiagram />
      <figcaption className="mx-auto mt-6 grid max-w-xl gap-x-8 gap-y-3 border-t border-(--diagram-zone-edge) pt-5 text-[12.5px] @min-[860px]:max-w-none @min-[860px]:grid-cols-3">
        <LegendItem color={CYAN} name="Pooled" detail="App traffic, TCP 5432" />
        <LegendItem color={YELLOW} name="Serverless" detail="Edge runtimes, HTTPS, WebSocket" />
        <LegendItem color={RED} name="Direct" detail="Admin tools, TCP 5432" />
      </figcaption>
    </figure>
  );
}
