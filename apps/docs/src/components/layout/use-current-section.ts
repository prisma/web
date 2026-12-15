"use client";
import { useMemo } from "react";
import { usePathname } from "fumadocs-core/framework";
import { useTreeContext } from "@fumadocs/base-ui/contexts/tree";
import type * as PageTree from "fumadocs-core/page-tree";
import { getSidebarTabs, isTabActive, type SidebarTab } from "./sidebar/tabs";
import { sidebarSectionGroups } from "../../lib/sidebar-sections";
import { isActive } from "../../lib/urls";
import { useShownSectionUrl } from "./owned-tree-provider";

/** Top-level sections from the page tree, keyed by their index URL. */
export function useSectionTabs(): Map<string, SidebarTab> {
  const { full } = useTreeContext();

  return useMemo(() => {
    const tabs = getSidebarTabs(full as PageTree.Root);
    return new Map(tabs.map((tab) => [tab.url, tab]));
  }, [full]);
}

/**
 * The current top-level section of `pathname`, resolved against the config:
 * first by URL path, then by which section's menu lists the page. Only
 * configured top-level sections are candidates, so nested roots (orm/v7,
 * cli/v7) still resolve to their parent section.
 *
 * Shared by the sidebar's section header and the navbar breadcrumb so both
 * name the same section for a given URL.
 */
export function useCurrentSection(): SidebarTab | null {
  const pathname = usePathname();
  const tabsByUrl = useSectionTabs();
  // The section the page is shown in (owned-tree-provider.tsx): the one the
  // reader was already in when it lists the page, else the URL's owner.
  const shownUrl = useShownSectionUrl();

  return useMemo(() => {
    const shown = shownUrl ? tabsByUrl.get(shownUrl) : undefined;
    if (shown && sidebarSectionGroups.some((g) => g.sections.some((s) => s.url === shown.url))) {
      return shown;
    }

    const sectionTabs = sidebarSectionGroups
      .flatMap((group) => group.sections)
      .map(({ url }) => ({ url, tab: tabsByUrl.get(url) }))
      .filter((entry): entry is { url: string; tab: SidebarTab } => entry.tab !== undefined);

    // The section that owns the URL by its path wins: `/orm/release-status`
    // is ORM's page even though Getting Started's menu links to it too. The
    // longest match keeps nested sections in their own section. `isActive`
    // never nested-matches the docs root, so `/` cannot swallow everything.
    let owner: SidebarTab | null = null;
    for (const { url, tab } of sectionTabs) {
      if (isActive(url, pathname, true) && (!owner || url.length > owner.url.length)) owner = tab;
    }
    if (owner) return owner;

    // Pages under no section's path (`/prisma-compute/deploy`, the Getting
    // Started pages) belong to the section whose menu lists them.
    for (const { tab } of sectionTabs) {
      if (isTabActive(tab, pathname)) return tab;
    }

    return null;
  }, [tabsByUrl, pathname, shownUrl]);
}
