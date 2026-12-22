"use client";

import { useLayoutEffect } from "react";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function setTheme(root: HTMLElement, theme: "light" | "dark") {
  root.classList.toggle("dark", theme === "dark");
  if (root.getAttribute("data-theme") !== theme) root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
}

/** The theme the reader chose, which posts use: a stored choice, else the system's. */
function readerTheme(): "light" | "dark" {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem("theme");
  } catch {
    // Storage blocked: follow the system.
  }
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

// Runs while the HTML is being parsed, right after Fumadocs' own theme script
// has put `dark` on the root, so a fresh load never paints dark first.
const EARLY =
  'var d=document.documentElement;d.classList.remove("dark");d.classList.add("light-only");d.setAttribute("data-theme","light");d.style.colorScheme="light"';

/**
 * Keeps a page in the light theme whatever the reader's setting, and hides the
 * footer's theme switch while it does. Render it first in the page.
 *
 * The listing pages are light only (client, 2026-12-21: dark mode "makes
 * colours impossible to navigate"): every post's cover art and the tag colours
 * are drawn for a light page. Posts keep the reader's theme.
 *
 * The inline script covers a fresh load. After that, the theme providers have
 * no forced mode and apply the reader's theme again as they hydrate, so an
 * observer puts light back; its callback runs before the browser paints.
 * Leaving for a page that follows the theme restores the reader's.
 */
export function LightOnly() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      if (root.classList.contains("dark") || root.getAttribute("data-theme") !== "light") {
        setTheme(root, "light");
      }
    };
    root.classList.add("light-only");
    setTheme(root, "light");
    const observer = new MutationObserver(apply);
    observer.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => {
      observer.disconnect();
      root.classList.remove("light-only");
      setTheme(root, readerTheme());
    };
  }, []);

  return (
    <script
      // React does not run scripts it renders in the browser, and warns about
      // them; the effect covers that case, so there it is an inert data block.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: EARLY }}
    />
  );
}
