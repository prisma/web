"use client";
import Link from "fumadocs-core/link";
import { usePathname } from "fumadocs-core/framework";
import { getVersionedNavPathname } from "../../lib/version";
import { useCurrentSection } from "./use-current-section";

/**
 * The trailing segment of the navbar's `Prisma / docs` lockup: the top-level
 * section the reader is currently inside, e.g. `Prisma / docs / composer`.
 *
 * Renders nothing on the docs home, which lists every section, and on pages
 * outside every configured section, such as 404.
 *
 * Shown at every width — the Prisma lockup drops out below `lg` rather than
 * this segment. `truncate` is the last resort only: on a phone the longest
 * section names ("Local Development") cannot fit beside the Ask AI and sidebar
 * controls, and clipping the name beats pushing those controls off-screen.
 */
export function NavBreadcrumb() {
  const pathname = usePathname();
  const section = useCurrentSection();

  if (!section) return null;
  // The docs home is the map of every section, not one of them.
  if (pathname === "/") return null;

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {/* The same light, faint slash as between the lockup and "docs". */}
      <span className="font-light text-fd-foreground/30" aria-hidden="true">
        /
      </span>
      {/* Version-aware, so the crumb keeps a v7 reader on v7. Set exactly
          like the "docs" wordmark (layout.shared.tsx): the same face, size,
          weight and ink, and lowercase like it, so `docs / orm` reads as one
          lockup. Lowercase is CSS only: the link's text stays "ORM". */}
      <Link
        href={getVersionedNavPathname(section.url, pathname)}
        className="block translate-y-px truncate font-mono text-lg font-medium lowercase text-black dark:text-white"
      >
        {section.title}
      </Link>
    </span>
  );
}
