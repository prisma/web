import type { CSSProperties } from "react";
import { PITR_RESTORE_DIAGRAM_TEXT } from "@/lib/pitr-restore-diagram-text";
import { Logo, POSTGRES_LOGO, PRISMA_LOGO } from "./connection-pooling-diagram";
import styles from "./diagram.module.css";

// How a point-in-time restore works, drawn as a branch that follows time from
// left to right, in the same language as the connection pooling diagram: one
// panel, white cards, small caps labels and pills.
//
//   top row      the original database's history, from the oldest time you
//                can choose to now (the last 10 minutes dashed), ending in
//                the original database, which keeps running
//   bottom row   the restore: it branches off at the time you choose and
//                ends in the new database
//
// Lines are plain bordered boxes, so the elbow keeps its radius at any width.
// Not to scale; the caption gives each plan's window. Facts follow
// docs/postgres/database/point-in-time-recovery.mdx.

const CYAN = "#01D7E4";
const LINE = "var(--diagram-line)";
const LABEL = "text-[10.5px] font-semibold tracking-[0.1em] text-(--diagram-ink) uppercase";
const NOTE = "text-[11px] leading-4 text-(--diagram-muted)";
const PILL =
  "rounded-full border bg-card px-2.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap";

/** Where the time you choose falls on the history, and where the last 10 minutes start. */
const FORK = "46%";
const CUTOFF = "84%";

/** Rows are fixed so the elbow can join their centres: row height and the gap between rows. */
const ROW = "[--row:88px] [--gap:28px] @min-[560px]:[--row:72px] @min-[560px]:[--gap:36px]";

function Chevron({ color, style }: { color: string; style: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 7 10"
      className="absolute h-2.5 w-[7px] -translate-y-1/2"
      style={style}
      aria-hidden
    >
      <path
        d="M1 1 L6 5 L1 9"
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DatabaseCard({ title, note, accent }: { title: string; note: string; accent?: boolean }) {
  return (
    <div
      className="flex h-(--row) items-center gap-3 rounded-xl border bg-card px-3.5 @min-[560px]:px-4"
      style={{ borderColor: accent ? CYAN : "var(--diagram-edge)" }}
    >
      <Logo logo={POSTGRES_LOGO} className="hidden h-6 w-[23px] @min-[560px]:block" />
      <div className="min-w-0 leading-tight">
        <div className="text-[12.5px] font-semibold tracking-[-0.01em] text-(--diagram-ink) @min-[560px]:text-[13px]">
          {title}
        </div>
        <div className="mt-1 text-[11px] leading-[14px] text-(--diagram-muted)">{note}</div>
      </div>
    </div>
  );
}

/** The original's history: solid up to the last 10 minutes, dashed after. */
function History() {
  return (
    <div className="relative h-(--row)">
      <span
        className="absolute top-1/2 left-0 size-2 -translate-y-1/2 rounded-full"
        style={{ background: LINE }}
      />
      <div
        className="absolute top-1/2 left-1 h-[1.5px] -translate-y-1/2"
        style={{ right: `calc(100% - ${CUTOFF})`, background: LINE }}
      />
      <div
        className="absolute top-1/2 right-[9px] -translate-y-1/2 border-t-[1.5px] border-dashed"
        style={{ left: CUTOFF, borderColor: LINE }}
      />
      <Chevron color={LINE} style={{ right: 2, top: "50%" }} />
      <span
        className={`absolute right-[9px] bottom-[calc(50%+8px)] hidden @min-[560px]:block ${NOTE}`}
      >
        Last 10 min
      </span>

      {/* the restore: down from the time you choose, then along to the new database */}
      <div
        className="absolute top-1/2 right-[9px] h-[calc(var(--row)+var(--gap))] rounded-bl-[14px] border-b-[1.5px] border-l-[1.5px]"
        style={{ left: FORK, borderColor: CYAN }}
      />
      <Chevron color={CYAN} style={{ right: 2, top: "calc(50% + var(--row) + var(--gap))" }} />

      <span
        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-card"
        style={{ left: FORK, borderColor: CYAN }}
      />
      <span
        className={`absolute bottom-[calc(50%+12px)] inline-flex -translate-x-1/2 items-center gap-1.5 text-(--diagram-ink) ${PILL}`}
        style={{ left: FORK, borderColor: CYAN }}
      >
        <span className="size-1.5 rounded-full" style={{ background: CYAN }} />
        Time you choose
      </span>
    </div>
  );
}

/** The restore's own row: its label sits on the branch, halfway to the new database. */
function Branch() {
  return (
    <div className="relative h-(--row)">
      <span
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-(--diagram-edge) bg-card px-2.5 py-1 font-[family-name:var(--font-code)] text-[10.5px] leading-none whitespace-nowrap text-(--diagram-ink)"
        style={{ left: `calc((${FORK} + 100%) / 2)` }}
      >
        <span className="hidden @min-[560px]:inline">Restore to new database</span>
        <span className="@min-[560px]:hidden">Restore</span>
      </span>
    </div>
  );
}

/** Time, running left to right under both rows. */
function Axis() {
  return (
    <div className="relative -mt-2">
      <div className="relative h-2.5">
        <div
          className="absolute top-1/2 right-[9px] left-0 h-px -translate-y-1/2"
          style={{ background: "var(--diagram-edge)" }}
        />
        <Chevron color="var(--diagram-axis)" style={{ right: 2, top: "50%" }} />
      </div>
      <div className={`mt-2 flex justify-between gap-3 ${NOTE}`}>
        <span>
          <span className="hidden @min-[560px]:inline">Oldest time you can choose</span>
          <span className="@min-[560px]:hidden">Oldest</span>
        </span>
        <span>Now</span>
      </div>
    </div>
  );
}

/** The restore into a new database, for the point-in-time recovery page. */
export function PitrRestoreDiagram() {
  return (
    <figure className={`${styles.palette} not-prose @container my-12`}>
      <div
        role="img"
        aria-label={PITR_RESTORE_DIAGRAM_TEXT}
        className="rounded-2xl border border-(--diagram-zone-edge) bg-(--diagram-zone) p-4 @min-[560px]:p-6"
      >
        <div className="flex h-5 items-center justify-between gap-3" aria-hidden>
          <span className={`inline-flex items-center gap-2 whitespace-nowrap ${LABEL}`}>
            <Logo logo={PRISMA_LOGO} className="size-3.5" />
            Prisma Postgres
          </span>
          <span className={`border-(--diagram-edge) text-(--diagram-muted) ${PILL}`}>
            <span className="hidden @min-[440px]:inline">Same project, branch and region</span>
            <span className="@min-[440px]:hidden">Same region</span>
          </span>
        </div>

        <div
          className={`mt-10 grid grid-cols-[minmax(0,1fr)_minmax(0,148px)] gap-y-(--gap) @min-[560px]:grid-cols-[minmax(0,1fr)_212px] ${ROW}`}
          aria-hidden
        >
          <History />
          <DatabaseCard title="Original database" note="Keeps serving your app" />
          <Branch />
          <DatabaseCard title="New database" note="Data as it was at the time you chose" accent />
          <Axis />
        </div>
      </div>
      <figcaption className="mt-6 border-t border-(--diagram-zone-edge) pt-5 text-[12.5px] leading-5 text-(--diagram-muted)">
        <b className="font-semibold text-foreground">The original keeps running.</b> A point-in-time
        restore copies the database as it was at the time you choose into a new database, with its
        own connection strings. The most recent 10 minutes can't be chosen. Not to scale: the window
        is 12 hours on Free, 24 hours on Starter, 7 days on Pro and 30 days on Business and
        Enterprise.
      </figcaption>
    </figure>
  );
}
