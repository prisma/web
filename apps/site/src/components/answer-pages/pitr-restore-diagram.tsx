import { PITR_RESTORE_DIAGRAM_TEXT } from "@/lib/pitr-restore-diagram-text";
import { Logo, POSTGRES_LOGO, PRISMA_LOGO } from "./connection-pooling-diagram";

// How a point-in-time restore works, in the same language as the connection
// pooling and serverless guides' diagrams: HTML and CSS panels that size to
// their text, a white card per database, small caps labels and mono pills.
//
//   Your database   the original, with its history as a track: solid where
//                   you can restore, hatched for the most recent 10 minutes,
//                   and a cyan marker at the time you choose
//   New database    what the restore creates, joined to the marker by the
//                   same cyan line, labelled with the Console's button text
//
// The track is not to scale; the caption gives each plan's window. Facts follow
// docs/postgres/database/point-in-time-recovery.mdx.

const CYAN = "#01D7E4";
const LABEL = "text-[10.5px] font-semibold tracking-[0.1em] text-[#121212] uppercase";
const NOTE = "text-[11px] leading-4 text-[#6B6B6B]";
const PILL =
  "rounded-full border border-[#E4E4E4] bg-white px-2.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-[#6B6B6B]";
const PANEL = "rounded-2xl border border-[#EDEDED] bg-[#FAFAFA] p-5 @min-[560px]:p-6";

/** Where the time you choose sits on the track, and where the hatched end starts. */
const PICK = "62%";
const CUTOFF = "88%";

function PanelHeader({ label, pill, short }: { label: string; pill: string; short?: string }) {
  return (
    <div className="flex h-5 items-center justify-between gap-3">
      <span className={`inline-flex items-center gap-2 whitespace-nowrap ${LABEL}`}>
        <Logo logo={PRISMA_LOGO} className="size-3.5" />
        {label}
      </span>
      {short ? (
        <>
          <span className={`hidden @min-[440px]:inline ${PILL}`}>{pill}</span>
          <span className={`@min-[440px]:hidden ${PILL}`}>{short}</span>
        </>
      ) : (
        <span className={PILL}>{pill}</span>
      )}
    </div>
  );
}

function DatabaseCard({ title, note, accent }: { title: string; note: string; accent?: boolean }) {
  return (
    <div
      className="flex items-center gap-3.5 rounded-xl border bg-white px-4 py-3.5"
      style={{ borderColor: accent ? CYAN : "#E4E4E4" }}
    >
      <Logo logo={POSTGRES_LOGO} className="h-7 w-[27px]" />
      <div className="min-w-0 leading-tight">
        <div className="text-[13px] font-semibold tracking-[-0.01em] text-[#121212]">{title}</div>
        <div className="mt-1 text-[11.5px] text-[#6B6B6B]">{note}</div>
      </div>
    </div>
  );
}

/** The original's history: restorable up to the cutoff, hatched after it. */
function Track() {
  return (
    <div className="mt-7">
      <div className="relative h-14">
        {/* the marker: a label, a stem, and a ring on the track */}
        <div className="absolute top-0 -translate-x-1/2" style={{ left: PICK }}>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-[#121212]"
            style={{ borderColor: CYAN }}
          >
            <span className="size-1.5 rounded-full" style={{ background: CYAN }} />
            Time you choose
          </span>
        </div>
        {/* the most recent 10 minutes, which can't be chosen yet */}
        <span className={`absolute right-0 bottom-2 ${NOTE}`}>Last 10 min</span>
        <div
          className="absolute top-[22px] bottom-0 w-[1.5px] -translate-x-1/2"
          style={{ left: PICK, background: CYAN }}
        />
      </div>
      <div className="relative h-2">
        <div
          className="absolute inset-y-0 left-0 rounded-l-full bg-[#DADADA]"
          style={{ width: CUTOFF }}
        />
        <div
          className="absolute inset-y-0 right-0 rounded-r-full border border-dashed border-[#CFCFCF] bg-[repeating-linear-gradient(135deg,#E4E4E4_0_2px,transparent_2px_5px)]"
          style={{ left: `calc(${CUTOFF} + 2px)` }}
        />
        {/* the restore leaves the panel straight down from the marker */}
        <div
          className="absolute top-1/2 h-[51px] w-[1.5px] -translate-x-1/2 @min-[560px]:h-[55px]"
          style={{ left: PICK, background: CYAN }}
        />
        <div
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white"
          style={{ left: PICK, borderColor: CYAN }}
        />
      </div>
      <div className={`relative mt-2.5 flex justify-between ${NOTE}`}>
        <span>Oldest time you can choose</span>
        <span>Now</span>
      </div>
    </div>
  );
}

/** The restore: the marker's line carried down between the two panels. */
function Restore() {
  return (
    <div className="relative h-16 border-x border-transparent px-5 @min-[560px]:px-6" aria-hidden>
      <div className="relative h-full">
        <div
          className="absolute inset-y-0 mb-[7px] w-[1.5px] -translate-x-1/2"
          style={{ left: PICK, background: CYAN }}
        />
        <svg
          viewBox="0 0 10 7"
          className="absolute bottom-0 h-[7px] w-2.5 -translate-x-1/2"
          style={{ left: PICK }}
        >
          <path
            d="M1 1 L5 6 L9 1"
            fill="none"
            stroke={CYAN}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="absolute top-1/2 -translate-y-1/2 rounded-full border border-[#E4E4E4] bg-white px-2.5 py-1 font-[family-name:var(--font-code)] text-[10.5px] leading-none whitespace-nowrap text-[#121212]"
          style={{ right: `calc(100% - ${PICK} + 14px)` }}
        >
          Restore to new database
        </span>
      </div>
    </div>
  );
}

/** The restore into a new database, for the point-in-time recovery page. */
export function PitrRestoreDiagram() {
  return (
    <figure className="not-prose @container my-12">
      <div role="img" aria-label={PITR_RESTORE_DIAGRAM_TEXT} className="mx-auto max-w-2xl">
        <div className={PANEL} aria-hidden>
          <PanelHeader label="Your database" pill="Unchanged" />
          <div className="mt-4">
            <DatabaseCard title="Original database" note="Keeps serving your app" />
          </div>
          <Track />
        </div>
        <Restore />
        <div className={PANEL} aria-hidden>
          <PanelHeader
            label="New database"
            pill="Same project, branch and region"
            short="Same region"
          />
          <div className="mt-4">
            <DatabaseCard
              title="Restored database"
              note="Data as it was at the time you chose"
              accent
            />
          </div>
        </div>
      </div>
      <figcaption className="mx-auto mt-6 max-w-2xl border-t border-[#EDEDED] pt-5 text-[12.5px] leading-5 text-[#6B6B6B]">
        <b className="font-semibold text-foreground">The original keeps running.</b> A point-in-time
        restore copies the database as it was at the time you choose into a new database, with its
        own connection strings. Not to scale: the window is 12 hours on Free, 24 hours on Starter, 7
        days on Pro and 30 days on Business and Enterprise.
      </figcaption>
    </figure>
  );
}
