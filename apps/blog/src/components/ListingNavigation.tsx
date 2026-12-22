"use client";

import { useRouter } from "next/navigation";
import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useTransition,
} from "react";

import { BLOG_PREFIX } from "@/lib/url";

/** /blog, /blog/page/N, /blog/tag/X and /blog/tag/X/page/N. */
const LISTING_PATH = /^\/blog(?:\/tag\/[^/]+)?(?:\/page\/\d+)?\/?$/;

/**
 * What a click leaves for the listing it opens. Each listing is its own route,
 * so the page that was clicked is gone by the time the next one mounts.
 */
let arriving: { chipScroll: number; focus: "topic" | "posts" } | null = null;

/** The router path (without the basePath) for a link to another listing, if it is one. */
function listingTarget(target: EventTarget): string | null {
  const anchor = target instanceof Element ? target.closest("a") : null;
  if (!anchor || anchor.target || anchor.origin !== window.location.origin) return null;
  if (!LISTING_PATH.test(anchor.pathname)) return null;
  return (anchor.pathname.slice(BLOG_PREFIX.length) || "/") + anchor.search;
}

/**
 * Opens topics and pages in place, as the /changelog filter does, instead of
 * reloading the document. It listens on the wrapper so the links stay the plain
 * server-rendered `<a href>`s that crawlers and readers without JavaScript use,
 * Eclipse's pagination included.
 */
export function ListingNavigation({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [isPending, startTransition] = useTransition();

  // Before the new listing paints: keep the reader's place, but never leave
  // them part-way down a list they have not seen the start of.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const chips = root.querySelector<HTMLElement>("[data-topic-chips]");
    const chip = chips?.querySelector<HTMLElement>("[aria-current]");
    if (chips && chip) {
      chips.scrollLeft =
        arriving?.chipScroll ?? chip.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2;
    }
    if (!arriving) return;
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: "instant" });
    // The link that had focus is gone with the old page, so focus would fall to
    // the top of the document.
    const targets = arriving.focus === "topic" ? "[data-topics] a[aria-current]" : "[data-posts]";
    [...root.querySelectorAll<HTMLElement>(targets)]
      .find((element) => element.offsetParent)
      ?.focus({ preventScroll: true });
    arriving = null;
  }, []);

  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    // Modified clicks keep the browser's own behaviour (a new tab or window).
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const path = listingTarget(event.target);
    if (!path) return;
    event.preventDefault();
    const link = (event.target as Element).closest("a");
    if (link?.pathname === window.location.pathname) return;
    arriving = {
      chipScroll: ref.current?.querySelector("[data-topic-chips]")?.scrollLeft ?? 0,
      focus: link?.closest("[data-topics]") ? "topic" : "posts",
    };
    startTransition(() => router.push(path, { scroll: false }));
  };

  const prefetch = (event: PointerEvent) => {
    const path = listingTarget(event.target);
    if (path) router.prefetch(path);
  };

  return (
    // The links inside are the controls; this only handles their clicks.
    <div
      ref={ref}
      onClick={onClick}
      onPointerOver={prefetch}
      aria-busy={isPending || undefined}
      className={className}
    >
      {children}
    </div>
  );
}
