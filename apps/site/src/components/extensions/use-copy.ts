"use client";

import { useEffect, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/**
 * Copy text to the clipboard and report how it went: "copied" for a moment
 * after a copy, or "failed" when the browser refuses (permission denied, or a
 * page not served over https), which stays until the next attempt so the
 * caller can tell the visitor to select the text instead.
 */
export function useCopy(value: string, timeout = 2000) {
  const [state, setState] = useState<CopyState>("idle");
  // Counts attempts, so a caller can react to a second failure in a row,
  // which leaves state unchanged.
  const [attempt, setAttempt] = useState(0);
  // Counts successful copies, so the "copied" moment restarts from each one.
  const [copies, setCopies] = useState(0);

  useEffect(() => {
    if (state !== "copied") return;
    // Restarts when a copy succeeds, so a second copy gets its full moment too.
    const timer = window.setTimeout(() => setState("idle"), timeout);
    return () => window.clearTimeout(timer);
  }, [state, copies, timeout]);

  const copy = async () => {
    setAttempt((count) => count + 1);
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      setState("copied");
      setCopies((count) => count + 1);
    } catch {
      setState("failed");
    }
  };

  return { state, attempt, copy };
}
