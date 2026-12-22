"use client";

import { useEffect, useRef, useState } from "react";
import { LANGUAGE_SWITCH } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { Code, Panel, type CodeKind } from "./code";

type Language = "app" | "database";

const LANGUAGES: Language[] = ["app", "database"];
const DEMO: { language: Language; at: number }[] = [
  { language: "database", at: 1800 },
  { language: "app", at: 4600 },
];

export type SwitchBlock = {
  label: string;
  kind: CodeKind;
  app: string;
  database: string;
};

/**
 * Shows code in the app's language, and flips it to the SQL that Prisma runs.
 * With `demo`, it flips there and back once, the first time it's on screen,
 * unless the visitor has used it already or has turned off motion.
 */
export function LanguageSwitch({
  blocks,
  demo = false,
  height,
  size = "large",
}: {
  blocks: SwitchBlock[];
  demo?: boolean;
  /** Fixes the height of each block, so flipping never moves the page. */
  height: string;
  size?: "large" | "hero";
}) {
  const [language, setLanguage] = useState<Language>("app");
  const root = useRef<HTMLDivElement>(null);
  const used = useRef(false);

  useEffect(() => {
    const element = root.current;
    if (!demo || !element) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let played = false;
    const stop = observeAnimationActivity(element, (active) => {
      if (active && !played && !used.current) {
        played = true;
        timers = DEMO.map(({ language: next, at }) =>
          setTimeout(() => {
            if (!used.current) setLanguage(next);
          }, at),
        );
      } else if (!active && timers.length > 0) {
        timers.forEach(clearTimeout);
        timers = [];
        if (!used.current) setLanguage("app");
      }
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, [demo]);

  const choose = (next: Language) => {
    used.current = true;
    setLanguage(next);
  };

  return (
    <div ref={root} className="min-w-0">
      <div
        role="group"
        aria-label="Show the code in"
        className="relative mb-4 grid w-full max-w-[17rem] grid-cols-2 rounded-full border border-black/[0.08] bg-white p-1 text-sm font-semibold"
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#121212] transition-transform duration-300 ease-out motion-reduce:transition-none",
            language === "database" && "translate-x-full",
          )}
        />
        {LANGUAGES.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={language === id}
            onClick={() => choose(id)}
            className={cn(
              "relative z-10 min-h-9 cursor-pointer rounded-full px-2 py-1.5 leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d]",
              language === id ? "text-white" : "text-[#646567] hover:text-[#121212]",
            )}
          >
            {LANGUAGE_SWITCH[id]}
          </button>
        ))}
      </div>
      <Panel className="overflow-hidden">
        <div>
          {blocks.map((block, index) => (
            <div
              key={block.label}
              className={cn("relative", index > 0 && "border-t border-black/[0.06]")}
            >
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-white to-transparent",
                  language === "app" && "hidden",
                )}
              />
              {LANGUAGES.map((id) => (
                <div
                  key={id}
                  inert={language !== id}
                  className={cn(
                    "min-w-0 overflow-y-auto [scrollbar-width:none]",
                    height,
                    language !== id && "hidden",
                  )}
                >
                  <Code
                    bare
                    className={id === "app" ? "p-4 sm:p-5" : "p-4 pb-14 sm:p-5 sm:pb-14"}
                    size={id === "app" ? size : "small"}
                    code={block[id]}
                    kind={id === "app" ? block.kind : "sql"}
                    label={`${block.label}, in ${LANGUAGE_SWITCH[id].toLowerCase()}`}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
