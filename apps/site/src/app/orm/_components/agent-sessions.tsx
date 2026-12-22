"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Check, GitBranch, X } from "lucide-react";
import { ormAgents } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";

/** The steps of the session in front: the prompt, the error, the fix, the result. */
const ERROR = 1;
const FIXED = 2;
const DONE = 3;
const AT_MS = [1100, 3200, 4800];

const REVEAL = "transition-[opacity,transform] duration-500 motion-reduce:transition-none";
const shown = (on: boolean) => cn(REVEAL, on ? "opacity-100" : "translate-y-2 opacity-0");

function Header({
  branch,
  done,
  className,
}: {
  branch: string;
  done: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 border-b border-black/[0.07] px-5 py-3.5",
        className,
      )}
    >
      <span className="studio-mono flex min-w-0 items-center gap-2 text-sm text-[#3a3b3c]">
        <GitBranch aria-hidden className="size-4 shrink-0" />
        <span className="truncate">{branch}</span>
      </span>
      <span
        className={cn(
          "flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8125rem] sm:px-3 sm:text-sm font-semibold transition-colors duration-500",
          done ? "bg-[#dcf7e6] text-[#0b6b34]" : "bg-[#f4f5f7] text-[#646567]",
        )}
      >
        {done ? <Check aria-hidden className="size-4" /> : null}
        {done ? ormAgents.done : "Working"}
      </span>
    </div>
  );
}

function Prompt({ children }: { children: string }) {
  return (
    <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-[#eceef1] px-4 py-2.5 text-base text-[#121212]">
      {children}
    </p>
  );
}

const SESSION = "rounded-2xl bg-white shadow-[0_32px_64px_-24px_rgba(18,18,18,0.45)]";

/** Three agents at work. The one in front makes a mistake, and fixes it by itself. */
export function AgentSessions() {
  const [step, setStep] = useState(DONE);
  const root = useRef<HTMLDivElement>(null);
  const { session, others } = ormAgents;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let played = false;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const stop = observeAnimationActivity(element, (active) => {
      timers.forEach(clearTimeout);
      if (!active || played) {
        setStep(DONE);
        return;
      }
      played = true;
      setStep(0);
      timers = AT_MS.map((at, index) => setTimeout(() => setStep(index + 1), at));
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div
      ref={root}
      role="img"
      aria-label={ormAgents.picture}
      className="relative overflow-hidden rounded-2xl bg-[url(/illustrations/orm/landscape.webp)] bg-cover bg-[position:50%_40%] p-4 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] sm:p-10 lg:p-14"
    >
      <div className="relative flex flex-col gap-4 lg:block lg:min-h-[31rem]">
        {others.map(({ branch, prompt }, index) => (
          <div
            key={branch}
            className={cn(
              SESSION,
              "max-lg:order-last lg:absolute lg:right-0 lg:w-[46%]",
              index === 0 ? "lg:top-2" : "lg:bottom-2",
            )}
          >
            <Header
              branch={branch}
              done={step >= (index === 0 ? FIXED : DONE)}
              className="lg:pl-32"
            />
            <div className="p-5 lg:pl-32">
              <Prompt>{prompt}</Prompt>
              <div aria-hidden className="mt-5 space-y-2.5 max-lg:hidden">
                <span className="block h-2.5 w-4/5 rounded-full bg-[#eceef1]" />
                <span className="block h-2.5 w-3/5 rounded-full bg-[#eceef1]" />
              </div>
            </div>
          </div>
        ))}
        <div className={cn(SESSION, "relative z-10 lg:w-[62%]")}>
          <Header branch={session.branch} done={step >= DONE} />
          <div className="space-y-5 p-5 sm:p-7">
            <Prompt>{session.prompt}</Prompt>
            <div className={cn("rounded-xl bg-[#121212] p-4 sm:p-5", shown(step >= ERROR))}>
              <p className="flex items-start gap-2.5 text-lg font-semibold leading-snug text-white sm:text-xl">
                <X aria-hidden className="mt-1 size-5 shrink-0 text-prism-red-400" />
                {session.error.message}
              </p>
              <p className="studio-mono mt-3 flex flex-wrap gap-x-4 gap-y-1 pl-[1.875rem] text-[0.8125rem] text-[#c9cacb]">
                <span>{session.error.where}</span>
                <span>{session.error.code}</span>
              </p>
            </div>
            <p
              className={cn(
                "flex items-start gap-2.5 text-base text-[#121212] sm:text-lg",
                shown(step >= FIXED),
              )}
            >
              <Bot aria-hidden className="mt-0.5 size-5 shrink-0 text-prism-cyan-700" />
              {session.reply}
            </p>
            <ul className={cn("space-y-2 rounded-xl bg-[#121212] p-4 sm:p-5", shown(step >= DONE))}>
              {session.result.map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-base text-white">
                  <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-[#4ade80]" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
