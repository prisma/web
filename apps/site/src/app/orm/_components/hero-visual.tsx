"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { LANGUAGE_SWITCH, ormHeroCode } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { CodeLine, type CodeKind } from "./code";

const MODEL_AT = 300;
const TABLES_AT = 900;
const QUERY_AT = 2300;
const SELECT_AT = 2900;
const WRITTEN_LINE_MS = 200;
const SQL_LINE_MS = 40;

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** One prism colour for each kind of SQL: tables, the links between them, and the query. */
const KEYWORD = {
  tables: "text-prism-cyan-300",
  links: "text-prism-yellow-300",
  query: "text-prism-red-300",
};

type SqlLine = { text: string; keyword: string; at: number };

const tables = ormHeroCode.model.database.split("\n");
const firstLink = tables.findIndex((line) => line.startsWith("ALTER"));
const select = ormHeroCode.query.database.split("\n");

const SQL: SqlLine[] = [
  ...tables.map((text, index) => ({
    text,
    keyword: index < firstLink ? KEYWORD.tables : KEYWORD.links,
    at: TABLES_AT + index * SQL_LINE_MS,
  })),
  { text: "", keyword: "", at: SELECT_AT },
  ...select.map((text, index) => ({
    text,
    keyword: KEYWORD.query,
    at: SELECT_AT + index * SQL_LINE_MS,
  })),
];

function Written({ code, kind, at }: { code: string; kind: CodeKind; at: number }) {
  return code.split("\n").map((line, index) => (
    <span
      key={line}
      className="block min-h-[1.55em] motion-safe:animate-[orm-write_320ms_steps(16)_backwards]"
      style={delay(at + index * WRITTEN_LINE_MS)}
    >
      <CodeLine line={line} kind={kind} />
    </span>
  ));
}

/** The few lines you write, in front of all the SQL that Prisma makes of them. */
export function HeroVisual() {
  const root = useRef<HTMLDivElement>(null);
  const sql = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    const panel = sql.current;
    if (!element || !panel) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let played = false;
    const leaveToVisitor = () => {
      played = true;
      clearTimeout(timer);
    };
    const stop = observeAnimationActivity(element, (active) => {
      clearTimeout(timer);
      if (!active || played) return;
      timer = setTimeout(() => {
        played = true;
        const query = panel.querySelector<HTMLElement>("[data-query]");
        if (query) panel.scrollTo({ top: query.offsetTop - 84, behavior: "smooth" });
      }, SELECT_AT);
    });
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    for (const event of events) panel.addEventListener(event, leaveToVisitor, { passive: true });
    return () => {
      stop();
      clearTimeout(timer);
      for (const event of events) panel.removeEventListener(event, leaveToVisitor);
    };
  }, []);

  return (
    <div ref={root} className="relative flex flex-col sm:block sm:h-[36rem] sm:pb-10">
      <div className="relative order-2 -mt-6 flex h-[24rem] flex-col overflow-hidden rounded-2xl bg-[#121212] sm:mr-[6%] sm:mt-0 sm:h-full">
        <p className="px-5 pb-3 pt-11 text-sm font-semibold text-white sm:px-8 sm:pb-4 sm:pt-6">
          {LANGUAGE_SWITCH.database}
        </p>
        <div
          ref={sql}
          tabIndex={0}
          role="group"
          aria-label="The SQL that Prisma runs"
          className="relative min-h-0 flex-1 overflow-auto px-5 pb-12 [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-prism-cyan-400 sm:px-8 sm:pb-20"
        >
          <pre className="text-[0.75rem] leading-[1.6] text-[#c9cacb] sm:text-[0.8125rem]">
            <code className="studio-mono">
              {SQL.map(({ text, keyword, at }, index) => (
                <span
                  // The lines are fixed, and some repeat.
                  // eslint-disable-next-line react/no-array-index-key
                  key={index}
                  data-query={index === tables.length + 1 ? "" : undefined}
                  className="block min-h-[1.6em] motion-safe:animate-[orm-pour_260ms_ease-out_backwards]"
                  style={delay(at)}
                >
                  <CodeLine line={text} kind="sql" keyword={keyword} />
                </span>
              ))}
            </code>
          </pre>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#121212] to-transparent"
        />
      </div>
      <div
        className={cn(
          "relative z-20 order-1 mr-6 rounded-2xl bg-white p-5",
          "shadow-[0_32px_64px_-16px_rgba(0,0,0,0.45)]",
          "sm:absolute sm:bottom-0 sm:right-0 sm:mr-0 sm:w-[25.5rem] sm:px-6 sm:py-6",
        )}
      >
        <p className="text-sm font-semibold text-prism-cyan-700">{LANGUAGE_SWITCH.app}</p>
        <pre
          tabIndex={0}
          role="group"
          aria-label="A model and a query"
          className="mt-3 overflow-x-auto text-[0.875rem] leading-[1.55] text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#007f8d] sm:text-[1.0625rem]"
        >
          <code className="studio-mono">
            <Written code={ormHeroCode.model.app} kind="prisma" at={MODEL_AT} />
            <span className="block h-5" />
            <Written code={ormHeroCode.query.app} kind="ts" at={QUERY_AT} />
          </code>
        </pre>
      </div>
    </div>
  );
}
