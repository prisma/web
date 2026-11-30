"use client";
import { Fragment, useState, type ReactNode } from "react";
import Link from "fumadocs-core/link";
import { usePathname } from "fumadocs-core/framework";
import { cn } from "@prisma-docs/ui/lib/cn";
import { useCurrentSection, useSectionTabs } from "../use-current-section";
import { sidebarSectionGroups } from "../../../lib/sidebar-sections";
import { getVersionedNavPathname } from "../../../lib/version";
import { useSidebar } from "../sidebar/base";
import { itemVariants, SidebarPageTree, SidebarSeparator } from "./sidebar";
import type { SidebarPageTreeComponents } from "../sidebar/page-tree";

/**
 * The sidebar's navigation: one persistent list of every docs section, in its
 * groups (Start, Build, Deploy, Manage, Reference). The section the reader is
 * in opens in place under its own row, with its version switcher (`banner`)
 * and page tree; every other section stays a single row. Clicking a section
 * never replaces the list, so the reader always sees where they are among the
 * other sections and where a click will take them.
 *
 * The docs home (`/`) is also the Getting Started section's first page. There
 * nothing opens: the home is the map. Any other Getting Started page opens that
 * section like any other. Rendered inside the shared SidebarViewport, so the
 * desktop aside and the mobile drawer match.
 */
export function SidebarNav({
  components,
  banner,
}: {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: ReactNode;
}) {
  const pathname = usePathname();
  const { prefetch } = useSidebar();
  const tabsByUrl = useSectionTabs();
  // The one section the page belongs to (by URL path first, see
  // useCurrentSection), so a page another section's menu links to does not
  // open that section too.
  const current = useCurrentSection();
  // The reader can fold the open section by clicking its row again. Kept per
  // section, so moving to another section opens it as usual.
  const [folded, setFolded] = useState<string | null>(null);
  // Opening any page unfolds again, so the page you are on is never hidden.
  const [foldedOn, setFoldedOn] = useState(pathname);
  if (foldedOn !== pathname) {
    setFoldedOn(pathname);
    setFolded(null);
  }

  return (
    <div className="flex flex-col">
      {sidebarSectionGroups.map((group, i) => (
        <Fragment key={group.heading ?? i}>
          {group.heading && <SidebarSeparator>{group.heading}</SidebarSeparator>}
          {group.sections.map(({ url, title, icon }) => {
            const tab = tabsByUrl.get(url);
            // A `title` entry is a plain page link, not a root section.
            if (!tab && title) {
              return (
                <Link
                  key={url}
                  href={url}
                  prefetch={prefetch}
                  data-active={pathname === url}
                  aria-current={pathname === url ? "page" : undefined}
                  className={itemVariants({ variant: "link" })}
                >
                  {icon}
                  {title}
                </Link>
              );
            }
            if (!tab) {
              if (process.env.NODE_ENV !== "production") {
                console.warn(`sidebar-sections: no root section found for "${url}"`);
              }
              return null;
            }

            // The pages a plain Start link points at stay on that link, so the
            // Getting Started tree does not open around them as well.
            const isPlainLinkPage = sidebarSectionGroups.some((g) =>
              g.sections.some((s) => s.title && s.url === pathname),
            );
            const isCurrent = current?.url === tab.url && pathname !== "/" && !isPlainLinkPage;
            const open = isCurrent && folded !== tab.url;

            return (
              <Fragment key={url}>
                <Link
                  // Keep the reader's version context: /orm routes to /orm/v7
                  // when they are on a v7 page.
                  href={getVersionedNavPathname(tab.url, pathname)}
                  prefetch={prefetch}
                  data-section-open={open || undefined}
                  data-section-current={isCurrent || undefined}
                  aria-expanded={isCurrent ? open : undefined}
                  onClick={(event) => {
                    // The section you are in: its row folds and unfolds its
                    // pages instead of reloading its first page.
                    // A modified or non-primary click still opens the link
                    // (in a new tab or window), as links do.
                    if (
                      !isCurrent ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    ) {
                      return;
                    }
                    event.preventDefault();
                    setFolded(open ? tab.url : null);
                  }}
                  className={cn(
                    itemVariants({ variant: "link" }),
                    // The current section reads as the heading of its pages:
                    // full ink at medium weight, without the current page's
                    // fill, whether open or folded.
                    "data-section-current:font-medium data-section-current:text-(--nav-foreground)",
                  )}
                >
                  {tab.icon}
                  {tab.title}
                </Link>
                {open && (
                  // Indented on a hairline under the row's icon, so its pages
                  // read as the row's children and their labels line up with
                  // the section's own.
                  <div className="ms-[18px] mt-[3px] mb-2 flex flex-col border-s border-(--nav-guide) ps-[5px]">
                    {banner && <div className="py-1.5 ps-1">{banner}</div>}
                    <SidebarPageTree {...components} />
                  </div>
                )}
              </Fragment>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}
