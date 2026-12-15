import type { ComponentProps } from "react";
import { source } from "@/lib/source";
import { authLinks, baseOptions, links } from "@/lib/layout.shared";
import type { LinkItemType } from "@/components/layout/link-item";
import { DocsLayout } from "@/components/layout/notebook";
import { StatusIndicator } from "@/components/status-indicator";
import { cn } from "@prisma-docs/ui/lib/cn";
import { getPageBadges } from "@/lib/page-badges";
import { BadgeProvider, SidebarBadgeItem } from "@/components/sidebar-badge-provider";
import { getOrmVersions } from "@/lib/version";
import { getClientPageTree } from "@/lib/client-page-tree";
import { VersionSwitcher } from "@/components/version-switcher";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { nav, ...base } = baseOptions();

  const navbarLinks: LinkItemType[] = [...links, ...authLinks];

  const badges = Object.fromEntries(getPageBadges());
  // Version list and available pathnames are derived here, on the server, and
  // cross the boundary as two small arrays. Only the trimmed tree goes over.
  const ormVersions = getOrmVersions(source.pageTree);
  const pageUrls = source.getPages().map((page) => page.url);

  return (
    <BadgeProvider badges={badges}>
      <DocsLayout
        {...base}
        links={navbarLinks}
        nav={{ ...nav }}
        sidebar={{
          collapsible: false,
          banner: (
            <div className="flex flex-col gap-1.5">
              <VersionSwitcher versions={ormVersions} availablePathnames={pageUrls} />
            </div>
          ),
          components: { Item: SidebarBadgeItem },
          // One row at the foot of the sidebar: system status on the left,
          // then the community links and the theme toggle the layout passes in.
          footer: ({ className, children, ...props }: ComponentProps<"div">) => (
            <div
              className={cn("flex flex-row items-center gap-1 px-3 pb-4 pt-2", className)}
              {...props}
            >
              <div className="min-w-0 flex-1">
                <StatusIndicator />
              </div>
              <div className="flex shrink-0 items-center">{children}</div>
            </div>
          ),
        }}
        tree={getClientPageTree(source.pageTree)}
      >
        {children}
      </DocsLayout>
    </BadgeProvider>
  );
}
