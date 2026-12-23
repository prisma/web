import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

export function subscribeToReducedMotion(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export const prefersReducedMotion = () => window.matchMedia(QUERY).matches;

/**
 * Whether the visitor asked for less motion. False on the server and during hydration.
 *
 * Use this one, not framer-motion's: that one is already true in the first browser render, which
 * then differs from the server's HTML. React keeps the server's styles, so content that was about
 * to fade in stays invisible, or it reports error 418 and draws the page again.
 *
 * It answers only after hydration. Content that the server sends hidden also needs CSS to show it:
 * `motion-reduce:opacity-100! motion-reduce:transform-none!`, as in `Reveal`.
 */
export function useReducedMotion() {
  return useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => false);
}
