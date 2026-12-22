"use client";

import { useEffect, useRef, useState } from "react";
import { ormModels } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { CodeLine, Panel } from "./code";

const LINES = ormModels.lines;
/** The order the lines are typed in: the change comes after the first draft. */
const ORDER = [
  ...LINES.map((_, index) => index).filter((index) => !LINES[index].added),
  ...LINES.map((_, index) => index).filter((index) => LINES[index].added),
];
const FIRST_DRAFT = ORDER.filter((index) => !LINES[index].added).length;
const LINE_MS = 850;
const CHANGE_PAUSE_MS = 1600;

/**
 * The models being typed, line by line, each with the plain sentence it stands
 * for. It plays once on screen. Without motion, everything is there at once.
 */
export function ModelsTyping() {
  const [typed, setTyped] = useState(ORDER.length);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let played = false;
    return observeAnimationActivity(element, (active) => {
      if (active && !played) {
        played = true;
        setTyped(0);
        setPlaying(true);
      } else if (!active) {
        setPlaying(false);
        setTyped(ORDER.length);
      }
    });
  }, []);

  useEffect(() => {
    if (!playing || typed >= ORDER.length) return;
    const wait = typed === FIRST_DRAFT ? CHANGE_PAUSE_MS : LINE_MS;
    const timer = setTimeout(() => setTyped((count) => count + 1), wait);
    return () => clearTimeout(timer);
  }, [playing, typed]);

  const visible = new Set(ORDER.slice(0, typed));
  const current = playing ? ORDER[typed - 1] : undefined;

  return (
    <div ref={root}>
      <Panel className="overflow-x-auto p-4 sm:p-8">
        <ol className="text-[0.9375rem] sm:text-[1.125rem]" aria-label="Two models">
          {LINES.map((line, index) => (
            <li
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              className={cn(
                "grid min-h-7 items-center gap-x-6 rounded-lg px-3 py-1 transition-[opacity,background-color] duration-300 motion-reduce:transition-none md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]",
                visible.has(index) ? "opacity-100" : "opacity-0",
                current === index && line.says && "bg-[#f4f5f7]",
                line.added && visible.has(index) && "bg-[#eeffff]",
              )}
            >
              <code className="studio-mono whitespace-pre">
                <CodeLine line={line.code} kind="prisma" />
              </code>
              {line.says ? (
                <span className="font-sans text-sm text-[#646567] max-md:pl-[2ch] sm:text-base">
                  {line.says}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
