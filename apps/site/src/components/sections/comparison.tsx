import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import {
  COMPARISON_INTRO,
  COMPARISON_POINTS,
  PRISMA_TRANSCRIPT,
  VENDOR_TRANSCRIPT,
  type TerminalLine,
  type Transcript,
} from "./comparison-content";

// The site's --font-mono is Inter; real terminal transcripts need a true
// monospace so the resource tree and continuations line up. Geist Mono is
// registered in app/layout.tsx as --font-terminal.
const MONO = "font-[family-name:var(--font-terminal)]";

// The brand primaries, as one thin line over Prisma's half: the section's only
// colour besides the cyan prompt.
const SPECTRUM_LINE =
  "linear-gradient(85deg, var(--color-prism-cyan-400), var(--color-prism-yellow-400) 50%, var(--color-prism-red-500))";

function Line({ line, lit, spaced }: { line: TerminalLine; lit: boolean; spaced: boolean }) {
  if (line.kind === "command") {
    return (
      <span className="block whitespace-pre">
        <span
          aria-hidden
          className={
            lit
              ? "text-prism-cyan-600 dark:text-prism-cyan-400"
              : "text-foreground/40 dark:text-foreground/60"
          }
        >
          ${" "}
        </span>
        {line.head}
        {line.tail ? (
          <>
            {/* Where the column is narrow (phones, and 1024-1279px with the
                halves side by side) the command wraps with a shell line
                continuation instead of scrolling sideways. */}
            <span className="sm:hidden lg:inline xl:hidden">
              <span aria-hidden className="text-foreground/40 dark:text-foreground/60">
                {" \\"}
              </span>
              {"\n    "}
            </span>
            <span className="hidden sm:inline lg:hidden xl:inline"> </span>
            {line.tail}
          </>
        ) : null}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "block overflow-hidden text-ellipsis whitespace-pre",
        spaced && "mt-2",
        line.accent
          ? "text-prism-cyan-800 dark:text-prism-cyan-400"
          : lit && !line.tree
            ? "text-primary"
            : "text-muted-foreground",
      )}
    >
      {line.tree ? (
        <span aria-hidden className="text-foreground/40 dark:text-foreground/60">
          {line.tree}{" "}
        </span>
      ) : null}
      {line.text}
    </span>
  );
}

function Half({ transcript, lit }: { transcript: Transcript; lit: boolean }) {
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col gap-6 px-5 py-7 sm:gap-7 sm:px-8 sm:py-9 xl:px-11 xl:py-10",
        lit
          ? "bg-card shadow-[0_1px_2px_rgba(21,21,21,0.04),0_16px_32px_-20px_rgba(21,21,21,0.18)]"
          : "border-b border-contrast/[0.06] lg:border-b-0 lg:border-r",
      )}
    >
      {lit ? (
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-0.5"
          style={{ background: SPECTRUM_LINE }}
        />
      ) : null}
      <div className="flex items-baseline justify-between gap-4">
        <h3
          className={cn(
            "font-sans text-[0.9375rem]",
            lit ? "font-semibold text-primary" : "font-medium text-muted-foreground",
          )}
        >
          {transcript.name}
        </h3>
        <span className={cn(MONO, "text-[0.8125rem]", "text-muted-foreground")}>
          {transcript.meta}
        </span>
      </div>
      <div
        className={cn(
          MONO,
          "min-w-0 text-xs leading-[1.9] sm:text-sm",
          lit ? "text-primary" : "text-muted-foreground",
        )}
      >
        {transcript.lines.map((line, i) => (
          <Line
            key={i}
            line={line}
            lit={lit}
            spaced={lit && line.kind === "output" && transcript.lines[i - 1]?.kind === "command"}
          />
        ))}
      </div>
      <p
        className={cn(
          "mt-auto max-w-[40ch] text-pretty text-[0.9375rem] leading-relaxed",
          lit ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {transcript.caption}
      </p>
    </div>
  );
}

// The same preview of a feature branch, deployed two ways: the vendor
// transcript muted on the Paper console, Prisma's raised on white beside it.
// Copy and transcripts live in comparison-content.ts, shared with the
// homepage's Markdown rendition.
export function Comparison() {
  return (
    <section className="bg-background px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-site">
        <Reveal>
          {/* Literal, not COMPARISON_HEADING, so markdown-parity.test.ts can
              check the Markdown rendition carries it. */}
          <h2 className="max-w-[22ch] text-balance text-[clamp(2.125rem,3.5vw,3rem)] leading-[1.1]">
            Two vendors to wire, or one command to run
          </h2>
          <p className="mt-5 max-w-[60ch] text-pretty text-lg leading-relaxed text-muted-foreground">
            {COMPARISON_INTRO}
          </p>
        </Reveal>

        <Reveal
          delay={0.1}
          className="mt-14 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[1.25rem] border border-contrast/[0.06] bg-paper lg:grid-cols-2"
        >
          <Half transcript={VENDOR_TRANSCRIPT} lit={false} />
          <Half transcript={PRISMA_TRANSCRIPT} lit />
        </Reveal>

        <ul className="mt-10 grid gap-5 md:grid-cols-3 md:gap-12">
          {COMPARISON_POINTS.map(({ lead, rest }) => (
            <li
              key={lead}
              className="text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground"
            >
              <strong className="font-semibold text-foreground">{lead}</strong> {rest}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
