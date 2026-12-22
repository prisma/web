"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { ormDatabase } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { Panel } from "./code";

type Step = "before" | "planned" | "updated";

const PLANNED_AFTER_MS = 900;
const UPDATED_AFTER_MS = 2400;

/**
 * The database after the change. Once, on screen, it plays how it got there:
 * the plan, then the new table. Without motion, it shows the result.
 */
export function DatabaseTables() {
  const [step, setStep] = useState<Step>("updated");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let played = false;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const stop = observeAnimationActivity(element, (active) => {
      timers.forEach(clearTimeout);
      if (!active || played) {
        setStep("updated");
        return;
      }
      played = true;
      setStep("before");
      timers = [
        setTimeout(() => setStep("planned"), PLANNED_AFTER_MS),
        setTimeout(() => setStep("updated"), UPDATED_AFTER_MS),
      ];
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div ref={root} className="grid">
      <Panel className="flex flex-col p-5 sm:p-6">
        <p
          className={cn(
            "flex items-start gap-2 text-base font-semibold text-foreground transition-opacity duration-500 motion-reduce:transition-none",
            step === "before" && "opacity-0",
          )}
        >
          <Check aria-hidden className="mt-1 size-4 shrink-0 text-prism-cyan-700" />
          {ormDatabase.plan}
        </p>
        <ul aria-label="Tables in your database" className="mt-5 grid flex-1 grid-cols-2 gap-3">
          {ormDatabase.tables.map(({ name, columns, added }) => (
            <li
              key={name}
              className={cn(
                "rounded-lg border p-3 transition-[opacity,transform] duration-500 motion-reduce:transition-none sm:p-4",
                added ? "border-prism-cyan-500 bg-[#eeffff]" : "border-black/[0.1] bg-white",
                added && step !== "updated" && "translate-y-2 opacity-0",
              )}
            >
              <span className="text-base font-semibold text-foreground">
                {name}
                {added ? <span className="sr-only">, added</span> : null}
              </span>
              <ul className="studio-mono mt-2 text-[0.8125rem] leading-6 text-[#646567]">
                {columns.map((column) => (
                  <li key={column}>{column}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
