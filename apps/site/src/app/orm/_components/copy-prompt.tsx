"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/* fixed-colour-begin: a button on the black ending */
const COPIED_MS = 4000;

/** Copies a prompt for the visitor to paste to their agent. */
export function CopyPrompt({
  label,
  copied: done,
  text,
}: {
  label: string;
  copied: string;
  text: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copy}
      title={text}
      className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      <Icon aria-hidden className="size-4" />
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  );
}
/* fixed-colour-end */
