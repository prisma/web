"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { MONO } from "@/components/extensions/mono";
import { ormStart } from "@/components/product/content/orm";
import { cn } from "@/lib/utils";

const COPIED_MS = 2500;
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prism-cyan-500";

/** The start command. One button copies it, and one copies a prompt for an agent. */
export function StartBox() {
  const [copied, setCopied] = useState<"command" | "prompt">();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (what: "command" | "prompt", text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    clearTimeout(timer.current);
    setCopied(what);
    timer.current = setTimeout(() => setCopied(undefined), COPIED_MS);
  };

  const { command, prompt } = ormStart;
  const CommandIcon = copied === "command" ? Check : Copy;
  return (
    <div className="flex w-full items-center gap-1.5 max-[24rem]:flex-wrap rounded-xl bg-primary p-2 pl-4 text-primary-foreground sm:w-fit sm:max-w-full shadow-[0_18px_36px_-18px_rgba(18,18,18,0.55)]">
      <code className={cn(MONO, "mr-auto whitespace-nowrap pr-2 text-[0.9375rem] max-sm:text-sm")}>
        <span aria-hidden className="mr-2.5 select-none opacity-50 max-sm:hidden lg:max-xl:hidden">
          $
        </span>
        {command}
      </code>
      <button
        type="button"
        onClick={() => copy("command", command)}
        aria-label={`Copy ${command}`}
        className={`flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-primary-foreground/15 ${FOCUS}`}
      >
        <CommandIcon aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => copy("prompt", prompt.text)}
        title={prompt.text}
        aria-label={copied === "prompt" ? undefined : `${prompt.short} for your agent`}
        className={`h-10 min-w-[7.25rem] shrink-0 max-[24rem]:-ml-2 max-[24rem]:w-[calc(100%+0.5rem)] cursor-pointer rounded-lg bg-primary-foreground/15 px-3 text-sm font-semibold transition-colors hover:bg-primary-foreground/25 ${FOCUS}`}
      >
        {copied === "prompt" ? "Copied" : prompt.short}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied === "prompt" ? prompt.copied : copied ? "Copied" : ""}
      </span>
    </div>
  );
}
