"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { trackCTA } from "../lib/analytics";

/** Session flag: set when the visit landed with `utm_source=chatgpt.com`. */
export const CHATGPT_BAR_STORAGE_KEY = "prisma_chatgpt_start_bar";
export const CHATGPT_START_PATH = "/lp/start";

type BarState = "show" | "dismissed";

/**
 * Whether the bar shows on this page. It shows for the rest of the visit once
 * a page loaded with `utm_source=chatgpt.com` (the tag ChatGPT puts on the
 * links in its answers), until the visitor closes it. Never on the homepage,
 * on the start page itself or on the other campaign landing pages.
 */
export function shouldShowChatgptBar(
  pathname: string,
  search: string,
  stored: string | null,
): { show: boolean; store?: BarState } {
  const fromChatgpt = new URLSearchParams(search).get("utm_source") === "chatgpt.com";
  const state: BarState | undefined =
    stored === "dismissed" ? "dismissed" : fromChatgpt || stored === "show" ? "show" : undefined;
  const excluded = pathname === "/" || pathname === "/lp" || pathname.startsWith("/lp/");
  return {
    show: state === "show" && !excluded,
    store: state === "show" && stored !== "show" ? "show" : undefined,
  };
}

/**
 * A one-line bar for visitors who came from a ChatGPT answer, pointing to
 * the short start page: one command, a free claim, sign up. The page they
 * landed on stays as it is. Rendered by the site, docs and blog layouts.
 *
 * `placement="bottom"` pins it to the bottom of the viewport, for layouts
 * whose fixed header would otherwise cover a bar at the top (the blog).
 *
 * Colors use the Eclipse tokens with their light values as fallbacks: the
 * site does not load the Eclipse stylesheet.
 */
export function ChatgptStartBar({ placement = "top" }: { placement?: "top" | "bottom" } = {}) {
  const [visible, setVisible] = useState(false);
  // Re-decide on client-side navigation: the layouts keep this component
  // mounted, so a soft move onto the homepage or /lp/* must hide it.
  const pathname = usePathname();

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.sessionStorage.getItem(CHATGPT_BAR_STORAGE_KEY);
    } catch {
      // No session storage: decide from this page's URL alone.
    }
    // The full path, not the app's: docs and blog serve under a base path.
    const decision = shouldShowChatgptBar(window.location.pathname, window.location.search, stored);
    if (decision.store) {
      try {
        window.sessionStorage.setItem(CHATGPT_BAR_STORAGE_KEY, decision.store);
      } catch {
        // Ignore: the bar still shows on this page.
      }
    }
    setVisible(decision.show);
  }, [pathname]);

  if (!visible) return null;

  const close = () => {
    try {
      window.sessionStorage.setItem(CHATGPT_BAR_STORAGE_KEY, "dismissed");
    } catch {
      // Ignore: closing still hides it on this page.
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Get a database"
      className={`${
        placement === "bottom" ? "fixed inset-x-0 bottom-0 border-t" : "relative border-b"
      } z-50 flex items-center justify-center gap-3 border-[color:var(--color-stroke-neutral,#e5e5e4)] bg-[color:var(--color-background-ppg,#eeffff)] px-10 py-2 text-center text-sm text-[color:var(--color-foreground-neutral,#151515)]`}
    >
      <p>
        Need a Postgres database now? Run <code className="font-mono">npx create-db</code>: no
        account, no card.{" "}
        <a
          href={CHATGPT_START_PATH}
          className="font-semibold underline underline-offset-2"
          onClick={() =>
            trackCTA({
              cta_text: "Start here",
              cta_location: "chatgpt_start_bar",
              cta_destination: CHATGPT_START_PATH,
            })
          }
        >
          Start here
        </a>
      </p>
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute right-3 top-1/2 -translate-y-1/2 px-2 text-base leading-none opacity-80 hover:opacity-100"
      >
        ×
      </button>
    </div>
  );
}
