import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CodeLine } from "./code";
import type { LinkId } from "./contract-links";
import { SelfScroller } from "./self-scroller";

export const CODE = "text-[0.75rem] leading-[1.7] sm:text-[0.9375rem]";

const DENSE = "xl:text-[0.8125rem] min-[86rem]:text-[0.875rem]";

const QUIET = "text-[#6b6c6e]";
const NAME = "font-bold text-[#121212]";
const RELATION = "font-bold text-prism-red-600";
const VALUE = "font-medium text-prism-cyan-700";

const SCALARS = new Set(["Int", "String", "DateTime", "Boolean"]);

/** One line of a contract. Relationships stand out, and attributes stay quiet. */
export function ModelLine({ line }: { line: string }) {
  const model = line.match(/^model (\w+)(.*)$/);
  if (model) {
    return (
      <>
        <span className={QUIET}>model</span> <span className={NAME}>{model[1]}</span>
        <span className={QUIET}>{model[2]}</span>
      </>
    );
  }
  const field = line.match(/^(\s+\w+\s+)(\w+(?:\.\w+\(\w*\))?)(\[\]|\?)?(.*)$/);
  if (!field) return <span className={QUIET}>{line}</span>;
  const [, name, type, suffix = "", attributes] = field;
  return (
    <>
      {name}
      <span className={SCALARS.has(type) || type.includes(".") ? VALUE : RELATION}>
        {type}
        {suffix}
      </span>
      <span className={QUIET}>{attributes}</span>
    </>
  );
}

const QUERY_TOKENS = /(\bawait\b|\b[A-Z]\w+\b|'\w+')/;

function queryTone(part: string, index: number, parts: string[]) {
  if (part === "await") return QUIET;
  if (/^[A-Z]\w+$/.test(part)) return NAME;
  if (!/^'\w+'$/.test(part)) return undefined;
  return parts[index - 1]?.endsWith(".include(") ? RELATION : VALUE;
}

export function QueryLine({ line }: { line: string }) {
  return line.split(QUERY_TOKENS).map((part, index, parts) => (
    // eslint-disable-next-line react/no-array-index-key
    <span key={index} className={queryTone(part, index, parts)}>
      {part}
    </span>
  ));
}

export function Lines({ code, children }: { code: string; children: (line: string) => ReactNode }) {
  return code.split("\n").map((line, index) => (
    // eslint-disable-next-line react/no-array-index-key
    <span key={index} className="block min-h-[1.7em]">
      {children(line)}
    </span>
  ));
}

/** A line that a ribbon starts from or arrives at. Its colour runs to the sheet's edge. */
export type LineMark = { line: number; from?: keyof typeof MARK; to?: keyof typeof MARK };

const MARK: Record<Exclude<LinkId, "added">, string> = {
  author: "xl:bg-[#fcedc2]",
  comments: "xl:bg-[#b3f4f9]",
};

export function PaperCode({
  code,
  kind,
  added = false,
  addedLine,
  dense = false,
  marks = [],
}: {
  code: string;
  kind: "prisma" | "ts";
  /** Marks every line as new, as a diff does. */
  added?: boolean;
  /** Marks one line as new. */
  addedLine?: number;
  dense?: boolean;
  /** Needs a sheet with 2rem of padding, so that the colour reaches its edges. */
  marks?: LineMark[];
}) {
  const Line = kind === "prisma" ? ModelLine : QueryLine;
  return (
    <pre
      data-to={added ? "added" : undefined}
      className={cn(
        CODE,
        dense && DENSE,
        "text-[#121212]",
        added && "-mx-6 bg-[#e3f8ea] px-6 py-2 sm:-mx-8 sm:px-8",
        "max-sm:[mask-image:linear-gradient(to_right,#000_80%,transparent)]",
      )}
    >
      <code className="studio-mono">
        {code.split("\n").map((line, index) => {
          const mark = marks.find((candidate) => candidate.line === index);
          const id = mark?.from ?? mark?.to;
          return (
            <span
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              data-from={mark?.from}
              data-to={mark?.to}
              className={cn(
                "block min-h-[1.7em]",
                id && cn("xl:-mx-8 xl:px-8", MARK[id]),
                index === addedLine && "-mx-6 bg-[#e3f8ea] px-6",
              )}
            >
              {added ? <span className="select-none text-[#0b6b34]">+ </span> : null}
              <Line line={line} />
            </span>
          );
        })}
      </code>
    </pre>
  );
}

/** The lines of SQL, first to last, that a line of the contract leads to. */
export type SqlPart = { id: keyof typeof MARK; first: number; last: number };

const SQL_MARK: Record<SqlPart["id"], string> = {
  author: "xl:bg-[#eaa700]/30",
  comments: "xl:bg-[#00bbcb]/30",
};

/** SQL that scrolls by itself until the visitor scrolls it. It slides in from the turned corner's side. */
export function TickingSql({
  code,
  parts = [],
  dense = false,
  className,
}: {
  code: string;
  parts?: SqlPart[];
  dense?: boolean;
  className?: string;
}) {
  const lines = code.split("\n");
  const draw = (from: number, to: number) => (
    <Lines code={lines.slice(from, to).join("\n")}>
      {(line) => <CodeLine line={line} kind="sql" keyword="text-prism-cyan-300" />}
    </Lines>
  );
  const ends = [0, ...parts.map(({ last }) => last + 1)];
  return (
    <SelfScroller
      label="The SQL that Prisma runs"
      className="h-full [mask-image:linear-gradient(transparent,#000_1rem,#000_calc(100%_-_2.25rem),transparent_calc(100%_-_0.5rem))]"
    >
      <pre className={cn(CODE, dense && DENSE, "w-max min-w-full text-[#c9cacb]")}>
        {[0, 1].map((copy) => (
          <code key={copy} aria-hidden={copy === 1} className="studio-mono block pb-[1.7em]">
            {parts.map(({ id, first, last }, index) => (
              <span key={id} className="block">
                {first > ends[index] ? (
                  <span className={cn("block translate-x-[var(--shift,56%)]", className)}>
                    {draw(ends[index], first)}
                  </span>
                ) : null}
                <span data-sql={id} className={cn("block", SQL_MARK[id])}>
                  <span className={cn("block translate-x-[var(--shift,56%)]", className)}>
                    {draw(first, last + 1)}
                  </span>
                </span>
              </span>
            ))}
            <span className={cn("block translate-x-[var(--shift,56%)]", className)}>
              {draw(ends[ends.length - 1], lines.length)}
            </span>
          </code>
        ))}
      </pre>
    </SelfScroller>
  );
}
