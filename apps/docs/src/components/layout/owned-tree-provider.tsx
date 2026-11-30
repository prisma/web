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

/** The docs' root sections, in sidebar order. */
export function rootSections(tree: PageTree.Root): PageTree.Folder[] {
  return tree.children.filter(
    (node): node is PageTree.Folder => node.type === "folder" && node.root === true,
  );
}

/**
 * Which section a page is shown in, by the rule described on
 * OwnedTreeProvider. `chosen` is the section picked by rule 1 or 2 (and moved
 * to the front of the tree); `shown` adds rule 3, the framework's own pick.
 */
export function pickSection(
  sections: PageTree.Folder[],
  pathname: string,
  previous: PageTree.Folder | undefined,
): { chosen: PageTree.Folder | undefined; shown: PageTree.Folder | undefined } {
  const url = normalize(pathname);

  // 1. Stay put: the section the reader was just in, if its menu lists the page.
  let chosen: PageTree.Folder | undefined =
    previous && sections.includes(previous) && listsUrl(previous, url) ? previous : undefined;

  // 2. The section that owns the URL by its path: the longest matching prefix.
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

  // 3. The framework's own pick: the first section whose menu lists the page.
  const shown = chosen ?? sections.find((section) => listsUrl(section, url));
  return { chosen, shown };
}

/** The tree with `chosen` moved to the front, so the framework searches it first. */
export function orderTree(tree: PageTree.Root, chosen: PageTree.Folder | undefined): PageTree.Root {
  if (!chosen || tree.children[0] === chosen) return tree;
  return {
    ...tree,
    // The provider memoises on `$id`, so each ordering needs its own.
    $id: `${tree.$id ?? "root"}:${chosen.$id ?? sectionUrl(chosen)}`,
    children: [chosen, ...tree.children.filter((node) => node !== chosen)],
  };
}

/** The URL the header crumb names: none on the docs home or outside any section. */
export function shownSectionUrl(
  pathname: string,
  shown: PageTree.Folder | undefined,
): string | null {
  return pathname === "/" || !shown ? null : (sectionUrl(shown) ?? null);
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
    const { chosen, shown } = pickSection(rootSections(tree), pathname, previousRef.current);
    return { ordered: orderTree(tree, chosen), shown };
  }, [tree, pathname]);

  // Remembered after the page renders, for the next navigation's rule 1.
  useEffect(() => {
    previousRef.current = shown;
  }, [shown]);

  const shownUrl = shownSectionUrl(pathname, shown);

  return (
    <TreeContextProvider tree={ordered}>
      <ShownSectionContext value={shownUrl}>{children}</ShownSectionContext>
    </TreeContextProvider>
  );
}
