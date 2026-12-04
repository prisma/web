"use client";

import { trackCTA } from "@prisma-docs/ui/lib/analytics";
import posthog from "posthog-js";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./hero-home-b.module.css";

/**
 * A Console-bound CTA in the version B hero. Records the click the same way
 * `PrismButton` does (GTM `cta_click` with consent, PostHog `site:cta_clicked`
 * always), with its own `cta_location` so the two cards can be told apart.
 * The Console link picks up `exp_` and UTM params from `UtmPersistence`.
 */
export function HeroCta({
  href,
  label,
  ctaLocation,
  ariaLabel,
  children,
}: {
  href: string;
  label: string;
  ctaLocation: string;
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <a
      className={styles.cta}
      href={href}
      aria-label={ariaLabel}
      onClick={() =>
        trackCTA({
          cta_text: label,
          cta_location: ctaLocation,
          cta_destination: href,
          section: "website",
        })
      }
    >
      {children}
    </a>
  );
}

const COPIED_MS = 1600;

/**
 * The "or run" command pill. Copying is the other way in, so it is counted
 * as `site:command_copied` next to the CTA clicks: on every click, with
 * `copied: false` when the browser refused the clipboard, since the visitor
 * meant to copy it either way.
 */
export function CommandCopy({ command, ctaLocation }: { command: string; ctaLocation: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      ok = false;
    }
    posthog.capture("site:command_copied", {
      command,
      copied: ok,
      cta_location: ctaLocation,
      page_path: window.location.pathname,
    });
    if (!ok) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <span className={styles.command}>
      <span className={styles.prompt} aria-hidden>
        $
      </span>
      <code className={styles.commandText}>{command}</code>
      <button
        type="button"
        className={styles.copy}
        onClick={copy}
        aria-label={copied ? `Copied ${command}` : `Copy ${command}`}
      >
        {copied ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#009aaa"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15V5a2 2 0 0 1 2-2h10" />
          </svg>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </span>
  );
}
