import { type ComponentProps, type FC, type HTMLAttributes, type ReactNode } from "react";
import { type BaseLayoutProps, renderTitleNav, resolveLinkItems } from "../shared";
import {
  Sidebar,
  SidebarCollapseTrigger,
  SidebarContent,
  SidebarDrawer,
  SidebarTrigger,
  SidebarViewport,
} from "./sidebar";
import { OwnedTreeProvider } from "../owned-tree-provider";
import { cn } from "@prisma-docs/ui/lib/cn";
import { buttonVariants } from "../../ui/button";
import { Languages, Sidebar as SidebarIcon, X } from "lucide-react";
import { LanguageToggle } from "../language-toggle";
import { ThemeCycleToggle } from "../theme-toggle";
import type * as PageTree from "fumadocs-core/page-tree";
import {
  LayoutBody,
  LayoutContextProvider,
  LayoutHeader,
  NavbarLinkItem,
  NavbarContainer,
  SidebarEnabledFromPageProvider,
  SidebarEnabledGate,
} from "./client";
import { LargeSearchToggle, SearchToggle } from "../search-toggle";
import { isLinkItemVisibleOn } from "../link-item-visibility";
import { LinkItem, type ButtonItemType, type LinkItemType } from "../link-item";
import type { SidebarPageTreeComponents } from "../sidebar/page-tree";
import { SidebarNav } from "./sidebar-nav";
import { AIChatSidebar } from "@/components/ai-chat-sidebar";
import { AskAIButton } from "@/components/ask-ai-button";

/**
 * The eclipse `ink` button, spelled out in classes because the navbar's links go
 * through `LinkItem` (active state + UTM propagation) rather than a `<Button>`.
 * Values are the eclipse variant verbatim:
 * `packages/eclipse/src/components/button.tsx`.
 */
// Login / Sign up pills. Flat (no shadow, no hover grow): hover is a colour
// step only, landing instantly (`hover:duration-0`) and fading out over
// 120ms, the same crisp timing as `quiet-hover` on the rest of the header.
const inkPill =
  "inline-flex h-8 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-[120ms] ease-out hover:duration-0 motion-reduce:transition-none";

/** Pill hit area for the navbar's icon-sized controls. */
// `quiet-hover` (global.css) supplies the colour and hover tint; the ghost
// variant's cyan accent hover is cleared so the two don't stack.
const navIconPill = "quiet-hover rounded-full hover:bg-transparent";
// The sidebar footer's controls: 24px targets (the minimum) with the rows'
// 14px icons, so they sit level with the status text instead of outweighing
// it, and leave it room for one line.
const footerIcon = "size-6 [&_svg]:size-3.5";

export interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTree.Root;
  nav?: BaseLayoutProps["nav"];

  sidebar?: SidebarOptions;

  containerProps?: HTMLAttributes<HTMLDivElement>;
}

interface SidebarOptions
  extends
    ComponentProps<"nav">,
    Pick<ComponentProps<typeof Sidebar>, "defaultOpenLevel" | "prefetch"> {
  components?: Partial<SidebarPageTreeComponents>;

  banner?: ReactNode | FC<ComponentProps<"div">>;
  footer?: ReactNode | FC<ComponentProps<"div">>;

  /**
   * Support collapsing the sidebar on desktop mode
   *
   * @defaultValue true
   */
  collapsible?: boolean;

  /**
   * Show or hide the sidebar entirely. When false, the sidebar column is hidden
   * and no sidebar toggle is shown in the navbar.
   *
   * @defaultValue true
   */
  enabled?: boolean;
}

export function DocsLayout(props: DocsLayoutProps) {
  const {
    nav = {},
    sidebar: { defaultOpenLevel, prefetch, enabled: sidebarEnabled = true, ...sidebarProps } = {},
    i18n = false,
    themeSwitch = {},
    searchToggle = {},
    tree,
  } = props;

  const links = resolveLinkItems(props);

  function sidebar() {
    const { banner, footer, components, collapsible = true, ...rest } = sidebarProps;

    const iconLinks = links.filter(
      (item): item is Extract<LinkItemType, { type: "icon" }> =>
        item.type === "icon" && isLinkItemVisibleOn(item, "nav"),
    );
    const navButtons = links.filter(
      (item): item is ButtonItemType => item.type === "button" && isLinkItemVisibleOn(item, "nav"),
    );
    const BannerComponent = typeof banner === "function" ? banner : null;
    const bannerNode = BannerComponent ? <BannerComponent /> : (banner as ReactNode);
    const Footer =
      typeof footer === "function"
        ? footer
        : ({ className, ...props }: ComponentProps<"div">) => (
            <div
              className={cn(
                "flex flex-row items-center justify-end text-fd-muted-foreground px-3 pb-4 pt-2",
                className,
              )}
              {...props}
            >
              {props.children}
              {footer}
            </div>
          );
    // GitHub, Discord and the theme toggle sit at the foot of the sidebar,
    // beside the system status, rather than in the header.
    const footerControls = (
      <>
        {[...iconLinks].reverse().map((item, i) => (
          <LinkItem
            key={i}
            item={item}
            className={cn(
              buttonVariants({ size: "icon-sm", variant: "ghost" }),
              navIconPill,
              footerIcon,
            )}
            aria-label={item.label}
          >
            {item.icon}
          </LinkItem>
        ))}
        {i18n && (
          <LanguageToggle>
            <Languages className="size-4.5 text-fd-muted-foreground" />
          </LanguageToggle>
        )}
        {themeSwitch.enabled !== false && <ThemeCycleToggle className={footerIcon} />}
      </>
    );
    // Every section in one list; the current one opens in place with its
    // version switcher (`banner`) and page tree.
    const viewport = (
      <SidebarViewport>
        <SidebarNav components={components} banner={bannerNode} />
      </SidebarViewport>
    );

    return (
      <>
        <SidebarContent {...rest}>
          {/* Search leads the sidebar, with Ask AI as its own square button
              beside it (on phones both are icons in the header). */}
          {searchToggle.enabled !== false && (
            <div className="flex items-center gap-2 px-3 pt-4 pb-1">
              <div className="min-w-0 flex-1">
                {searchToggle.components?.lg ?? (
                  <LargeSearchToggle hideIfDisabled field={{ placeholder: "Search…" }} />
                )}
              </div>
              <AskAIButton />
            </div>
          )}
          {viewport}
          <Footer>{footerControls}</Footer>
        </SidebarContent>
        <SidebarDrawer {...rest}>
          <div className="flex flex-row p-4 pb-2">
            <SidebarTrigger
              className={cn(
                buttonVariants({
                  size: "icon-sm",
                  variant: "ghost",
                }),
                navIconPill,
                "ms-auto",
              )}
            >
              <X />
            </SidebarTrigger>
          </div>
          {navButtons.length > 0 && (
            <div className="flex flex-col gap-2 px-4 pb-3">
              {navButtons.map((item, i) => (
                <LinkItem
                  key={i}
                  item={item}
                  className={cn(
                    inkPill,
                    "w-full",
                    // Sign up is the one primary CTA; Login is the bordered,
                    // quieter pill (the eclipse `default` variant's fill).
                    item.secondary
                      ? "border border-stroke-neutral bg-background-default text-foreground-neutral hover:bg-background-neutral"
                      : "bg-background-neutral-reverse-strong text-foreground-neutral-reverse hover:bg-background-neutral-reverse-strong/85",
                  )}
                >
                  {item.text}
                </LinkItem>
              ))}
            </div>
          )}
          {viewport}
          <Footer className="border-t border-stroke-neutral pt-3">{footerControls}</Footer>
        </SidebarDrawer>
      </>
    );
  }

  return (
    <OwnedTreeProvider tree={tree as PageTree.Root}>
      <LayoutContextProvider navTransparentMode={nav.transparentMode}>
        <Sidebar defaultOpenLevel={defaultOpenLevel} prefetch={prefetch}>
          <SidebarEnabledFromPageProvider layoutEnabled={sidebarEnabled}>
            <LayoutBody {...props.containerProps}>
              <SidebarEnabledGate>{sidebarEnabled ? sidebar() : null}</SidebarEnabledGate>
              <DocsNavbar {...props} links={links} />
              {props.children}
            </LayoutBody>
          </SidebarEnabledFromPageProvider>
        </Sidebar>
      </LayoutContextProvider>
    </OwnedTreeProvider>
  );
}

function DocsNavbar({
  links,
  sidebar: { collapsible: sidebarCollapsible = true } = {},
  searchToggle = {},
  themeSwitch = {},
  nav = {},
  i18n,
}: DocsLayoutProps & {
  links: LinkItemType[];
}) {
  const customLinks = links.filter(
    (item) => item.type === "custom" && isLinkItemVisibleOn(item, "nav"),
  );
  const navButtons = links.filter(
    (item): item is ButtonItemType => item.type === "button" && isLinkItemVisibleOn(item, "nav"),
  );

  return (
    <LayoutHeader
      id="nd-subnav"
      className={cn(
        // z-30 keeps the strip above the sidebar placeholder (z-20): the two
        // briefly overlap when dismissing the banner re-anchors the sticky
        // offsets, and the sidebar rows must slide under the strip, not over
        // the logo. Solid at every scroll position: no translucency, blur or
        // morph. From md it shares the sidebar's ground and needs no edge,
        // because the page card below draws one; on phones it is the card
        // colour with a hairline.
        "sticky [grid-area:header] flex flex-col top-(--fd-docs-row-1) z-30 border-b border-stroke-neutral bg-(--shell-card) md:border-transparent md:bg-(--shell-ground)",
        // `--fd-header-height` stays authoritative — it feeds --fd-docs-row-2/3,
        // i.e. the sidebar and TOC sticky offsets. It is the strip's real height:
        // a 55px body row + the strip's 1px border-b = 56px, between the
        // Console's 44px top bar and the old 75px strip.
        "layout:[--fd-header-height:56px]",
      )}
    >
      <NavbarContainer>
        <div data-header-body="" className="flex px-4 gap-4 h-[55px] items-center">
          {/* `min-w-0` so the title can be squeezed rather than shoving the
              controls past the right edge on a phone. */}
          <div className="items-center flex min-w-0 flex-1">
            {renderTitleNav(nav, {
              href: nav?.url ?? "/",
              className: cn("inline-flex min-w-0 items-center gap-2.5 font-semibold"),
            })}
            {nav.children}
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2 md:flex-1">
            {/* Mounts the chat panel and its ⌘I shortcut; its own "Ask AI"
                buttons are off because the sidebar has one (AskAIButton). The
                panel is portalled to <body>. */}
            <AIChatSidebar showTrigger={false} />
            <div className="flex items-center gap-1 max-md:hidden">
              {customLinks.map((item, i) => (
                <NavbarLinkItem key={i} item={item} />
              ))}
              {/* {i18n && ( */}
              {/*   <LanguageToggle> */}
              {/*     <Languages className="size-4.5 text-fd-muted-foreground" /> */}
              {/*   </LanguageToggle> */}
              {/* )} */}
              <div className="flex items-center gap-1 max-md:hidden">
                {navButtons.map((item, i) => (
                  <LinkItem
                    key={`button-${i}`}
                    item={item}
                    className={cn(
                      inkPill,
                      // Sign up is the one filled shape on the right; Log in
                      // is plain text that underlines on hover.
                      item.secondary
                        ? "px-2.5 text-foreground-neutral hover:underline hover:underline-offset-4"
                        : "ms-1 bg-background-neutral-reverse-strong text-foreground-neutral-reverse hover:bg-background-neutral-reverse-strong/85",
                      item.navbarClassName,
                    )}
                  >
                    {item.text}
                  </LinkItem>
                ))}
              </div>

              <SidebarEnabledGate>
                {sidebarCollapsible && (
                  <SidebarCollapseTrigger
                    className={cn(
                      buttonVariants({
                        variant: "ghost",
                        size: "icon-sm",
                      }),
                      navIconPill,
                      "-me-1.5",
                    )}
                  >
                    <SidebarIcon />
                  </SidebarCollapseTrigger>
                )}
              </SidebarEnabledGate>
            </div>

            {/* Search, Ask AI and the theme live in the sidebar from md. A
                page with `hideSidebar` has none there, so its own <style>
                (page.tsx) shows this group instead. Hidden everywhere else. */}
            <div data-no-sidebar-controls="" className="hidden items-center gap-1">
              {searchToggle.enabled !== false && (
                <SearchToggle hideIfDisabled className={cn("p-2", navIconPill)} />
              )}
              <AskAIButton
                className={cn(
                  "size-auto border-0 bg-transparent p-2 text-fd-foreground",
                  navIconPill,
                )}
              />
              {themeSwitch.enabled !== false && (
                <ThemeCycleToggle className={cn("p-2", navIconPill)} />
              )}
            </div>

            <div className="flex items-center gap-1 md:hidden">
              {searchToggle.enabled !== false &&
                (searchToggle.components?.sm ?? (
                  <SearchToggle hideIfDisabled className={cn("p-2", navIconPill)} />
                ))}
              <AskAIButton
                className={cn(
                  "size-auto border-0 bg-transparent p-2 text-fd-foreground",
                  navIconPill,
                )}
              />
              <SidebarTrigger
                className={cn(
                  buttonVariants({
                    variant: "ghost",
                    size: "icon-sm",
                  }),
                  navIconPill,
                  "p-2 -me-1.5",
                )}
              >
                <SidebarIcon />
              </SidebarTrigger>
            </div>
          </div>
        </div>
      </NavbarContainer>
    </LayoutHeader>
  );
}
