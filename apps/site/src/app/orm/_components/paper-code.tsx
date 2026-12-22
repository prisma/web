import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CodeLine } from "./code";

export const CODE = "text-[0.75rem] leading-[1.7] sm:text-[0.9375rem]";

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
  const field = line.match(/^(\s+\w+\s+)(\w+)(\[\]|\?)?(.*)$/);
  if (!field) return <span className={QUIET}>{line}</span>;
  const [, name, type, suffix = "", attributes] = field;
  return (
    <>
      {name}
      <span className={SCALARS.has(type) ? VALUE : RELATION}>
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

export function PaperCode({
  code,
  kind,
  added = false,
}: {
  code: string;
  kind: "prisma" | "ts";
  /** Marks every line as new, as a diff does. */
  added?: boolean;
}) {
  const Line = kind === "prisma" ? ModelLine : QueryLine;
  return (
    <pre
      className={cn(
        CODE,
        "text-[#121212]",
        added && "-mx-3 rounded-lg bg-[#e6f9ed] px-3 py-1.5",
        "max-sm:[mask-image:linear-gradient(to_right,#000_80%,transparent)]",
      )}
    >
      <code className="studio-mono">
        <Lines code={code}>
          {(line) => (
            <>
              {added ? <span className="select-none text-[#0b6b34]">+ </span> : null}
              <Line line={line} />
            </>
          )}
        </Lines>
      </code>
    </pre>
  );
}

/** SQL that never stops scrolling. It slides in from the turned corner's side. */
export function TickingSql({ code }: { code: string }) {
  return (
    <div className="h-full translate-x-[var(--shift,56%)] [mask-image:linear-gradient(transparent,#000_1rem,#000_calc(100%_-_2.25rem),transparent_calc(100%_-_0.5rem))]">
      <pre
        className={cn(CODE, "text-[#c9cacb] motion-safe:animate-[orm-tick_linear_infinite]")}
        style={{ animationDuration: `${code.split("\n").length * 1.2}s` }}
      >
        {[0, 1].map((copy) => (
          <code key={copy} aria-hidden={copy === 1} className="studio-mono block pb-[1.7em]">
            <Lines code={code}>
              {(line) => <CodeLine line={line} kind="sql" keyword="text-prism-cyan-300" />}
            </Lines>
          </code>
        ))}
      </pre>
    </div>
  );
}
