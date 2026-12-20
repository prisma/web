"use client";

import { useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/**
 * Copy text to the clipboard and report how it went: "copied" for a moment
 * after a copy, or "failed" when the browser refuses (permission denied, or a
 * page not served over https), which stays until the next attempt so the
 * caller can tell the visitor to select the text instead.
 */
export function useCopy(value: string, timeout = 2000) {
  const [state, setState] = useState<CopyState>("idle");
  // Counts failed copies, so a caller can react to a second failure in a row,
  // which leaves state unchanged.
  const [failures, setFailures] = useState(0);
  // Counts successful copies, so the "copied" moment restarts from each one.
  const [copies, setCopies] = useState(0);
  // The latest attempt: an earlier write that settles late is ignored.
  const latest = useRef(0);

  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), timeout);
    return () => window.clearTimeout(timer);
  }, [state, copies, timeout]);

  const copy = async () => {
    const id = ++latest.current;
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      if (id !== latest.current) return;
      setState("copied");
      setCopies((count) => count + 1);
    } catch {
      if (id !== latest.current) return;
      setState("failed");
      setFailures((count) => count + 1);
    }
  };

  return { state, failures, copy };
}
