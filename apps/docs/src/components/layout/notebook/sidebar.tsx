"use client";
import * as Base from "../sidebar/base";
import { cn } from "@prisma-docs/ui/lib/cn";
import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import { cva } from "class-variance-authority";
import { useTreeContext, useTreePath } from "@fumadocs/base-ui/contexts/tree";
import type * as PageTree from "fumadocs-core/page-tree";
import { usePathname } from "fumadocs-core/framework";
import { createLinkItemRenderer } from "../sidebar/link-item";
import { PaperGround } from "@/components/chrome/paper-ground";
import { mergeRefs } from "../../../lib/merge-refs";
import { getVersionedSidebarTree } from "../../../lib/versioned-sidebar-tree";

export const itemVariants = cva(
  // The Prisma Console's sidebar row: 30px tall (4px by 10px padding and a 1px
  // transparent border around a 20px line), 6px corners, a 14px icon 10px from the label; colours, font and the
  // 3px between rows live in global.css ("Sidebar — Eclipse navigation").
  "relative flex flex-row items-center gap-2.5 rounded-[6px] border border-transparent px-2.5 py-1 text-start text-fd-foreground wrap-anywhere [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Hover spectrum text (fading) + active spectrum ring come from
        // `.sidebar-prism-item` (global.css), the sidebar port of the site's
        // CTA button states. No transition utilities here — they'd override
        // the class's own colour fade.
        link: "sidebar-prism-item",
        button: "sidebar-prism-item",
      },
    },
  },
);

function getItemOffset(depth: number) {
  return `calc(${2.5 + 3 * depth} * var(--spacing))`;
}

// Group labels sit 2px left of the row labels, as in the Console.
function getSeparatorOffset(depth: number) {
  return `calc(${2 + 3 * depth} * var(--spacing))`;
}

/**
 * Indentation for an interactive row at `depth`. Nested rows swap part of the
 * padding for a start margin so the row's edge — and the active spectrum ring
 * `.sidebar-prism-item` paints on it — clears the guide line that
 * SidebarFolderContent draws at inset-s-2.5. The text position is unchanged.
 */
function getItemIndent(depth: number): CSSProperties {
  if (depth < 1) return { paddingInlineStart: getItemOffset(depth) };
  return {
    marginInlineStart: "calc(3.5 * var(--spacing))",
    paddingInlineStart: `calc(${2.5 + 3 * depth - 3.5} * var(--spacing))`,
  };
}

export const {
  SidebarProvider: Sidebar,
  SidebarFolder,
  SidebarCollapseTrigger,
  SidebarViewport,
  SidebarTrigger,
} = Base;

export function SidebarContent({
  ref: refProp,
  className,
  children,
  ...props
}: ComponentProps<"nav">) {
  const ref = useRef<HTMLElement>(null);

  return (
    <Base.SidebarContent>
      {({ collapsed, hovered, ref: asideRef, ...rest }) => (
        <div
          data-sidebar-placeholder=""
          className={cn(
            "sticky z-20 [grid-area:sidebar] pointer-events-none *:pointer-events-auto md:layout:[--fd-sidebar-width:268px] max-md:hidden",
            "top-(--fd-docs-row-2) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-2))]",
          )}
        >
          {collapsed && <div className="absolute inset-s-0 inset-y-0 w-4" {...rest} />}
          {/* A labelled nav, not an <aside>: the sidebar is the docs'
              navigation, so screen readers can jump to it as a landmark. */}
          <nav
            aria-label="Docs"
            id="nd-sidebar"
            ref={mergeRefs(ref, refProp, asideRef)}
            data-collapsed={collapsed}
            data-hovered={collapsed && hovered}
            className={cn(
              // isolate: the paper grain (-z-10) stays above the shell ground.
              "absolute isolate flex flex-col w-full inset-s-0 inset-y-0 items-end text-sm duration-250 *:w-(--fd-sidebar-width)",
              collapsed && [
                "inset-y-2 rounded-square-high bg-fd-card transition-transform border w-(--fd-sidebar-width)",
                hovered
                  ? "shadow-lg translate-x-2 rtl:-translate-x-2"
                  : "-translate-x-(--fd-sidebar-width) rtl:translate-x-full",
              ],
              ref.current &&
                (ref.current.getAttribute("data-collapsed") === "true") !== collapsed &&
                "transition-[width,inset-block,translate,background-color]",
              className,
            )}
            {...props}
            {...rest}
          >
            {/* The brand's paper texture on the sidebar's ground, light mode
                only, as before the card layout. */}
            <PaperGround />
            {children}
          </nav>
        </div>
      )}
    </Base.SidebarContent>
  );
}

export function SidebarDrawer({
  children,
  className,
  ...props
}: ComponentProps<typeof Base.SidebarDrawerContent>) {
  return (
    <>
      <Base.SidebarDrawerOverlay className="fixed z-40 inset-0 backdrop-blur-xs data-[state=open]:animate-fd-fade-in data-[state=closed]:animate-fd-fade-out" />
      {/* Starts under the banner, like the header: the banner stacks above this
          layout (`isolation: isolate`), so a full-height drawer had its close
          button covered by the banner's own. */}
      <Base.SidebarDrawerContent
        className={cn(
          "fixed text-[0.9375rem] flex flex-col shadow-lg border-s inset-e-0 top-(--fd-docs-row-1) bottom-0 w-[85%] max-w-[380px] z-40 bg-fd-background data-[state=open]:animate-fd-sidebar-in data-[state=closed]:animate-fd-sidebar-out",
          className,
        )}
        {...props}
      >
        {children}
      </Base.SidebarDrawerContent>
    </>
  );
}

export function SidebarSeparator({ className, style, children, ...props }: ComponentProps<"p">) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarSeparator
      className={cn(
        // The Prisma Console's group label: DM Mono at 11.66px on a 16px line,
        // uppercase, normal tracking, in --muted-foreground, 2px left of the
        // row labels and 8px above the first row.
        "mb-2 font-(family-name:--font-dm-mono) font-normal text-[11.66px] leading-4 uppercase text-(--eclipse-muted-foreground) [&_svg]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
      style={{
        paddingInlineStart: getSeparatorOffset(depth),
        ...style,
      }}
      {...props}
    >
      {children}
    </Base.SidebarSeparator>
  );
}

export function SidebarItem({
  className,
  style,
  children,
  ...props
}: ComponentProps<typeof Base.SidebarItem>) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarItem
      className={cn(itemVariants({ variant: "link" }), className)}
      style={{
        ...getItemIndent(depth),
        ...style,
      }}
      {...props}
    >
      {children}
    </Base.SidebarItem>
  );
}

export function SidebarFolderTrigger({
  className,
  style,
  ...props
}: ComponentProps<typeof Base.SidebarFolderTrigger>) {
  const { depth, collapsible } = Base.useFolder()!;

  return (
    <Base.SidebarFolderTrigger
      className={(s) =>
        cn(
          itemVariants({ variant: collapsible ? "button" : null }),
          "w-full",
          typeof className === "function" ? className(s) : className,
        )
      }
      style={{
        ...getItemIndent(depth - 1),
        ...style,
      }}
      {...props}
    >
      {props.children}
    </Base.SidebarFolderTrigger>
  );
}

export function SidebarFolderLink({
  className,
  style,
  ...props
}: ComponentProps<typeof Base.SidebarFolderLink>) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarFolderLink
      className={cn(itemVariants({ variant: "link" }), "w-full", className)}
      style={{
        ...getItemIndent(depth - 1),
        ...style,
      }}
      {...props}
    >
      {props.children}
    </Base.SidebarFolderLink>
  );
}

export function SidebarFolderContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Base.SidebarFolderContent>) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarFolderContent
      className={(s) =>
        cn(
          "relative",
          depth === 1 &&
            "before:content-[''] before:absolute before:w-px before:inset-y-1 before:bg-fd-border before:inset-s-2.5",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    >
      {children}
    </Base.SidebarFolderContent>
  );
}

function PageTreeFolder({ item, children }: { item: PageTree.Folder; children: ReactNode }) {
  const path = useTreePath();
  const active = path.some(
    (node) =>
      node === item || (node.type === "folder" && node.$id !== undefined && node.$id === item.$id),
  );

  return (
    <SidebarFolder collapsible={item.collapsible} active={active} defaultOpen={item.defaultOpen}>
      {item.index ? (
        <SidebarFolderLink href={item.index.url} external={item.index.external}>
          {item.icon}
          <ItemLabel name={item.name} />
        </SidebarFolderLink>
      ) : (
        <SidebarFolderTrigger>
          {item.icon}
          <ItemLabel name={item.name} />
        </SidebarFolderTrigger>
      )}
      <SidebarFolderContent>{children}</SidebarFolderContent>
    </SidebarFolder>
  );
}

/**
 * A sidebar label on one line: long names end in an ellipsis instead of
 * wrapping, with the full name on hover. Pages too long for the sidebar set
 * a short `sidebarTitle` (source.ts); this is the safety net for the rest
 * (generated REST endpoint pages, older version trees).
 */
function ItemLabel({ name }: { name: ReactNode }) {
  return (
    <span className="min-w-0 truncate" title={typeof name === "string" ? name : undefined}>
      {name}
    </span>
  );
}

export function SidebarPageTree(
  components: Partial<import("../sidebar/page-tree").SidebarPageTreeComponents>,
) {
  const { root } = useTreeContext();
  const pathname = usePathname();
  const { Separator, Item, Folder = PageTreeFolder } = components;

  return useMemo(() => {
    const tree = getVersionedSidebarTree(root as PageTree.Root, pathname);

    function renderSidebarList(nodes: PageTree.Node[]) {
      return nodes.map((item, i) => {
        if (item.type === "separator") {
          if (Separator) return <Separator key={i} item={item} />;
          return (
            <SidebarSeparator key={i}>
              {item.icon}
              {item.name}
            </SidebarSeparator>
          );
        }

        if (item.type === "folder") {
          return (
            <Folder key={item.$id ?? i} item={item}>
              {renderSidebarList(item.children)}
            </Folder>
          );
        }

        if (Item) return <Item key={item.url} item={item} />;
        return (
          <SidebarItem key={item.url} href={item.url} external={item.external} icon={item.icon}>
            <ItemLabel name={item.name} />
          </SidebarItem>
        );
      });
    }

    return <Fragment key={tree.$id}>{renderSidebarList(tree.children)}</Fragment>;
  }, [Folder, Item, Separator, pathname, root]);
}

export const SidebarLinkItem = createLinkItemRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
});
