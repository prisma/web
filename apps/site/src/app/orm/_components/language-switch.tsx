"use client";

import { useState } from "react";
import { LANGUAGE_SWITCH } from "@/components/product/content/orm";
import { cn } from "@/lib/utils";
import { Code, Panel, type CodeKind } from "./code";

type Language = "app" | "database";

const LANGUAGES: Language[] = ["app", "database"];

export type SwitchBlock = {
  label: string;
  kind: CodeKind;
  app: string;
  database: string;
};

/** Switches between the language of your app and the language of your database. */
export function SwitchControl({
  language,
  onChange,
}: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Show the code in"
      className="relative mb-4 grid w-full max-w-[27rem] grid-cols-2 rounded-full border border-black/[0.08] bg-white p-1 text-[0.8125rem] font-semibold sm:text-sm"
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
          onClick={() => onChange(id)}
          className={cn(
            "relative z-10 min-h-9 cursor-pointer rounded-full px-1 py-1.5 sm:px-2 leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d]",
            language === id ? "text-white" : "text-[#646567] hover:text-[#121212]",
          )}
        >
          {LANGUAGE_SWITCH[id]}
        </button>
      ))}
    </div>
  );
}

/** Shows code in your app's language, and switches it to the SQL it stands for. */
export function LanguageSwitch({
  blocks,
  height,
}: {
  blocks: SwitchBlock[];
  /** Fixes the height of each block, so flipping never moves the page. */
  height: string;
}) {
  const [language, setLanguage] = useState<Language>("app");

  return (
    <div className="min-w-0">
      <SwitchControl language={language} onChange={setLanguage} />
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
                    size={id === "app" ? "large" : "small"}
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
