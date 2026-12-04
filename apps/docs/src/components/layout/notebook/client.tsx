"use client";
import { cn } from "@prisma-docs/ui/lib/cn";
import {
  type ComponentProps,
  createContext,
  Fragment,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
  use,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSidebar } from "../sidebar/base";
import { ChevronDown } from "lucide-react";
import { usePathname } from "fumadocs-core/framework";
import { useIsScrollTop } from "@fumadocs/base-ui/utils/use-is-scroll-top";
import { LinkItem, type LinkItemType, type MenuItemType } from "../link-item";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";

export const LayoutContext = createContext<{
  isNavTransparent: boolean;
} | null>(null);

export const SidebarEnabledContext = createContext<boolean>(true);

export const SidebarEnabledSetterContext = createContext<(enabled: boolean) => void>(() => {});

/**
 * Renders children only when the sidebar is enabled (layout + page). Use in the navbar
 * so that sidebar toggles hide when a page sets DocsPage sidebar={{ enabled: false }}.
 */
export function SidebarEnabledGate({ children }: { children: ReactNode }) {
  const enabled = use(SidebarEnabledContext);
  if (!enabled) return null;
  return <>{children}</>;
}

/**
 * Client provider that merges layout sidebar.enabled with the page's choice (from DocsPage).
 * Layout wraps content in this; DocsPage syncs via the setter so the page can hide the sidebar.
 */
export function SidebarEnabledFromPageProvider({
  layoutEnabled,
  children,
}: {
  layoutEnabled: boolean;
  children: ReactNode;
}) {
  const [pageEnabled, setPageEnabled] = useState(true);
  const effective = layoutEnabled && pageEnabled;
  const setter = useMemo(() => (enabled: boolean) => setPageEnabled(enabled), []);
  return (
    <SidebarEnabledSetterContext.Provider value={setter}>
      <SidebarEnabledContext.Provider value={effective}>{children}</SidebarEnabledContext.Provider>
    </SidebarEnabledSetterContext.Provider>
  );
}

export interface LayoutInfo {}

export function LayoutContextProvider({
  navTransparentMode = "none",
  children,
}: {
  navTransparentMode?: "always" | "top" | "none";
  children: ReactNode;
}) {
  const isTop = useIsScrollTop({ enabled: navTransparentMode === "top" }) ?? true;
  const isNavTransparent = navTransparentMode === "top" ? isTop : navTransparentMode === "always";

  return (
    <LayoutContext
      value={useMemo(
        () => ({
          isNavTransparent,
        }),
        [isNavTransparent],
      )}
    >
      {children}
    </LayoutContext>
  );
}

/**
 * The header strip: pinned under the banner, solid, and the same shape at
 * every scroll position. It lives in the notebook grid (`[grid-area:header]`,
 * sticky at `--fd-docs-row-1`), and its height is what `--fd-header-height`
 * describes for the sidebar/TOC sticky math (`--fd-docs-row-2/3`).
 */
export function LayoutHeader(props: ComponentProps<"header">) {
  const { open } = useSidebar();
  const { isNavTransparent } = use(LayoutContext)!;

  return <header data-transparent={isNavTransparent && !open} {...props} />;
}

/**
 * The row container inside the strip: no margins or border of its own, so the
 * strip is the 55px body row plus its 1px border-b, the 56px
 * `--fd-header-height`.
 */
export function NavbarContainer({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto flex w-full flex-col", className)} {...props} />;
}

/**
 * The docs grid. Full width at every size, as in Polar's docs: the sidebar
 * sits against the left edge and "On this page" against the right, and the
 * page column takes the space between them, with the article centred in it
 * (page/index.tsx). Zooming in or out keeps that shape instead of shrinking a
 * centred box. The outer columns stay (at 0px) so the grid areas keep their
 * names.
 */
export function LayoutBody({ className, style, children, ...props }: ComponentProps<"div">) {
  const { collapsed } = useSidebar();
  const sidebarEnabled = use(SidebarEnabledContext);
  const sidebarCol = !sidebarEnabled || collapsed ? "0px" : "var(--fd-sidebar-width)";

  return (
    <div
      id="nd-notebook-layout"
      className={cn(
        "grid overflow-x-clip min-h-(--fd-docs-height) transition-[grid-template-columns] auto-cols-auto auto-rows-auto [--fd-docs-height:100dvh] [--fd-header-height:0px] [--fd-toc-popover-height:0px] [--fd-sidebar-width:0px] [--fd-toc-width:0px]",
        className,
      )}
      style={
        {
          gridTemplate: `". header header header ."
        "sidebar sidebar toc-popover toc-popover ."
        "sidebar sidebar main toc ." 1fr / 0px var(--fd-sidebar-col) minmax(0, 1fr) var(--fd-toc-width) 0px`,
          "--fd-docs-row-1": "var(--fd-banner-height, 0px)",
          "--fd-docs-row-2": "calc(var(--fd-docs-row-1) + var(--fd-header-height))",
          "--fd-docs-row-3": "calc(var(--fd-docs-row-2) + var(--fd-toc-popover-height))",
          "--fd-sidebar-col": sidebarCol,
          ...style,
        } as object
      }
      {...props}
    >
      {children}
      {/* The page card's edge and the ground around it (global.css). */}
      <div
        aria-hidden="true"
        className="docs-card-frame"
        data-sidebar-collapsed={!sidebarEnabled || collapsed}
      >
        <div className="docs-card-edge" />
        <div className="docs-card-cap" />
      </div>
    </div>
  );
}

export function NavbarLinkItem({
  item,
  className,
  ...props
}: { item: LinkItemType } & HTMLAttributes<HTMLElement>) {
  if (item.type === "custom") return item.children;

  if (item.type === "menu") {
    return <NavbarLinkItemMenu item={item} className={className} {...props} />;
  }

  return (
    <LinkItem
      item={item}
      className={cn(
        "text-sm text-fd-muted-foreground transition-colors duration-300 motion-reduce:transition-none hover:text-fd-foreground data-[active=true]:text-fd-primary",
        className,
      )}
      {...props}
    >
      {item.text}
    </LinkItem>
  );
}

function NavbarLinkItemMenu({
  item,
  hoverDelay = 50,
  className,
  ...props
}: { item: MenuItemType; hoverDelay?: number } & HTMLAttributes<HTMLElement>) {
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<number>(null);
  const freezeUntil = useRef<number>(null);

  const delaySetOpen = (value: boolean) => {
    window.clearTimeout(timeoutRef.current ?? undefined);
    timeoutRef.current = window.setTimeout(() => {
      setOpen(value);
    }, hoverDelay);
  };

  const handlePointerEnter = () => {
    if (freezeUntil.current && performance.now() < freezeUntil.current) return;
    delaySetOpen(true);
  };

  const handlePointerLeave = () => {
    delaySetOpen(false);
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") {
      freezeUntil.current = performance.now() + 500;
    }
  };

  const pathname = usePathname();
  const active =
    item.items.some(
      (child) => "url" in child && (child.url === pathname || pathname.startsWith(`${child.url}/`)),
    ) ||
    (typeof item.url === "string" &&
      (pathname === item.url || pathname.startsWith(`${item.url}/`)));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "inline-flex items-center gap-1 text-sm text-fd-muted-foreground transition-colors duration-300 motion-reduce:transition-none hover:text-fd-foreground data-[active=true]:text-fd-primary",
          active && "text-fd-primary",
          className,
        )}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        {...props}
      >
        {item.text}
        <ChevronDown className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="min-w-52 p-1"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        <div className="flex flex-col">
          {item.items.map((child, index) => (
            <Fragment
              key={`${"text" in child && typeof child.text === "string" ? child.text : "item"}-${index}`}
            >
              <NavbarLinkItem
                item={child}
                className="rounded-square px-3 py-2 hover:bg-fd-accent data-[active=true]:bg-fd-accent"
              />
            </Fragment>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
