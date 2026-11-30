"use client";

import { createContext, use, useEffect, useMemo, useRef, type ReactNode } from "react";
import { usePathname } from "fumadocs-core/framework";
import { TreeContextProvider } from "@fumadocs/base-ui/contexts/tree";
import type * as PageTree from "fumadocs-core/page-tree";
import { isActive, normalize } from "@/lib/urls";

/** A section's own URL: its index page, or else its first page. */
function sectionUrl(folder: PageTree.Folder): string | undefined {
  if (folder.index) return folder.index.url;
  for (const child of folder.children) {
    if (child.type === "page" && !child.external) return child.url;
    if (child.type === "folder") {
      const url = sectionUrl(child);
      if (url) return url;
    }
  }
  return undefined;
}

/** Whether a section's menu lists `url`, as its own page or a link. */
function listsUrl(folder: PageTree.Folder, url: string): boolean {
  if (folder.index && normalize(folder.index.url) === url) return true;
  return folder.children.some(
    (child) =>
      (child.type === "page" && normalize(child.url) === url) ||
      (child.type === "folder" && listsUrl(child, url)),
  );
}

/** The section the page is shown in: its own URL, e.g. `/orm`. */
const ShownSectionContext = createContext<string | null>(null);

/**
 * The URL of the section the sidebar has open for this page, or `null` on the
 * docs home and pages under no section. Read by useCurrentSection so the
 * sidebar, the header crumb and the page breadcrumb always name one section.
 */
export function useShownSectionUrl(): string | null {
  return use(ShownSectionContext);
}

/**
 * The page tree provider, choosing which section a page is shown in.
 *
 * Some section menus list pages that live in another section (ORM lists the
 * Guides upgrade guide, Getting Started lists ORM's Release status). The
 * framework would place such a page in the first section whose menu lists
 * it, so clicking it could swap the open section and jump the sidebar.
 * The rule here, in order:
 *
 * 1. Stay put: if the section the reader was just in lists the page, it stays
 *    open. Clicking "Upgrade to Prisma 8" in ORM keeps ORM open.
 * 2. Otherwise the section that owns the URL by its path: `/guides/...` is
 *    Guides. This covers direct visits, search and in-page links.
 * 3. Otherwise the framework's own search (pages under no section's path,
 *    such as `/prisma-compute/deploy`, which Getting Started lists).
 *
 * The chosen section is searched first (by moving it to the front of the
 * tree), so the tree path, the page breadcrumb and the sidebar all follow it.
 */
export function OwnedTreeProvider({
  tree,
  children,
}: {
  tree: PageTree.Root;
  children: ReactNode;
}) {
  const pathname = usePathname();
  // The section the previous page was shown in.
  const previousRef = useRef<PageTree.Folder | undefined>(undefined);

  const { ordered, shown } = useMemo(() => {
    const url = normalize(pathname);
    const sections = tree.children.filter(
      (node): node is PageTree.Folder => node.type === "folder" && node.root === true,
    );

    const previous = previousRef.current;
    let chosen: PageTree.Folder | undefined =
      previous && sections.includes(previous) && listsUrl(previous, url) ? previous : undefined;

    if (!chosen) {
      let ownerLength = -1;
      for (const section of sections) {
        const own = sectionUrl(section);
        if (!own || !isActive(own, pathname, true)) continue;
        if (own.length > ownerLength) {
          chosen = section;
          ownerLength = own.length;
        }
      }
    }

    // The framework's own pick when neither rule applies: the first section
    // whose menu lists the page.
    const shownSection = chosen ?? sections.find((section) => listsUrl(section, url));

    const ordered =
      !chosen || tree.children[0] === chosen
        ? tree
        : {
            ...tree,
            // The provider memoises on `$id`, so each ordering needs its own.
            $id: `${tree.$id ?? "root"}:${chosen.$id ?? sectionUrl(chosen)}`,
            children: [chosen, ...tree.children.filter((node) => node !== chosen)],
          };

    return { ordered, shown: shownSection };
  }, [tree, pathname]);

  // Remembered after the page renders, for the next navigation's rule 1.
  useEffect(() => {
    previousRef.current = shown;
  }, [shown]);

  const shownUrl = pathname === "/" || !shown ? null : (sectionUrl(shown) ?? null);

  return (
    <TreeContextProvider tree={ordered}>
      <ShownSectionContext value={shownUrl}>{children}</ShownSectionContext>
    </TreeContextProvider>
  );
}
