import type { ComponentProps, ReactNode } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";
import { Edit, Text } from "lucide-react";
import { T } from "@fuma-translate/react";
import {
  type BreadcrumbProps,
  type FooterProps,
  PageBreadcrumb,
  PageFooter,
  PageTOCPopover,
  PageTOCPopoverContent,
  PageTOCPopoverTrigger,
  SidebarEnabledSync,
} from "./client";
import type { AnchorProviderProps, TOCItemType } from "fumadocs-core/toc";
import * as TocDefault from "../../../toc/default";
import * as TocClerk from "../../../toc/clerk";
import { TOCProvider, TOCScrollArea } from "../../../toc";
import { TrackedTOCWrapper } from "../../../toc/tracked-wrapper";

interface BreadcrumbOptions extends BreadcrumbProps {
  enabled: boolean;
  component: ReactNode;
}

interface FooterOptions extends FooterProps {
  enabled: boolean;
  component: ReactNode;
}

export interface DocsPageProps {
  toc?: TOCItemType[];
  tableOfContent?: Partial<TableOfContentOptions>;
  tableOfContentPopover?: Partial<TableOfContentPopoverOptions>;

  /**
   * Extend the page to fill all available space
   *
   * @defaultValue false
   */
  full?: boolean;

  /**
   * Replace or disable breadcrumb
   */
  breadcrumb?: Partial<BreadcrumbOptions>;

  /**
   * Page actions, shown at the right end of the breadcrumb row (the page's
   * top-right corner), so the title keeps the full width beneath them.
   */
  actions?: ReactNode;

  /**
   * Footer navigation, located under the page body.
   *
   * You can specify `footer.children` to add extra components under the footer.
   */
  footer?: Partial<FooterOptions>;

  children?: ReactNode;

  /**
   * Apply class names to the `#nd-page` container.
   */
  className?: string;

  /**
   * Control the docs layout sidebar from this page. When `sidebar={{ enabled: false }}`,
   * the sidebar column and navbar toggles are hidden for this page only.
   */
  sidebar?: { enabled?: boolean };
}

type TableOfContentOptions = Pick<AnchorProviderProps, "single"> & {
  /**
   * Custom content in TOC container, before the main TOC
   */
  header?: ReactNode;

  /**
   * Custom content in TOC container, after the main TOC
   */
  footer?: ReactNode;

  enabled: boolean;
  component: ReactNode;

  /**
   * @defaultValue 'normal'
   */
  style?: "normal" | "clerk";
};

type TableOfContentPopoverOptions = Omit<TableOfContentOptions, "single">;

export function DocsPage({
  breadcrumb: { enabled: breadcrumbEnabled = true, component: breadcrumb, ...breadcrumbProps } = {},
  footer: { enabled: footerEnabled, component: footerReplace, ...footerProps } = {},
  full = false,
  actions,
  tableOfContentPopover: {
    enabled: tocPopoverEnabled,
    component: tocPopover,
    ...tocPopoverOptions
  } = {},
  tableOfContent: { enabled: tocEnabled, component: tocReplace, ...tocOptions } = {},
  toc = [],
  children,
  className,
  sidebar: sidebarOpt,
}: DocsPageProps) {
  // disable TOC on full mode, you can still enable it with `enabled` option.
  tocEnabled ??=
    !full && (toc.length > 0 || tocOptions.footer !== undefined || tocOptions.header !== undefined);

  tocPopoverEnabled ??=
    toc.length > 0 ||
    tocPopoverOptions.header !== undefined ||
    tocPopoverOptions.footer !== undefined;

  let wrapper = (children: ReactNode) => children;

  if (tocEnabled || tocPopoverEnabled) {
    wrapper = (children) => (
      <TOCProvider single={tocOptions.single} toc={toc}>
        {children}
      </TOCProvider>
    );
  }

  return wrapper(
    <>
      {sidebarOpt !== undefined && <SidebarEnabledSync enabled={sidebarOpt.enabled !== false} />}
      {tocPopoverEnabled &&
        (tocPopover ?? (
          <PageTOCPopover>
            <PageTOCPopoverTrigger />
            <PageTOCPopoverContent>
              {tocPopoverOptions.header}
              <TOCScrollArea>
                {tocPopoverOptions.style === "clerk" ? (
                  <TocClerk.TOCItems />
                ) : (
                  <TocDefault.TOCItems />
                )}
              </TOCScrollArea>
              {tocPopoverOptions.footer}
            </PageTOCPopoverContent>
          </PageTOCPopover>
        ))}
      {/* role="main": the page's main landmark (the layout has no <main>),
          and the skip link's target, focusable by script only. */}
      <article
        id="nd-page"
        role="main"
        tabIndex={-1}
        data-full={full}
        className={cn(
          // Every child is centred in the page column at the reading width.
          "flex flex-col [grid-area:main] px-4 py-6 gap-4 outline-none md:px-6 md:pt-8 xl:px-8 xl:pt-14 *:mx-auto *:w-full *:max-w-225",
          full && "*:max-w-321.25",
          className,
        )}
      >
        {actions ? (
          <div className="flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {breadcrumbEnabled ? (breadcrumb ?? <PageBreadcrumb {...breadcrumbProps} />) : <span />}
            {actions}
          </div>
        ) : (
          breadcrumbEnabled && (breadcrumb ?? <PageBreadcrumb {...breadcrumbProps} />)
        )}
        {children}
        {footerEnabled !== false && (footerReplace ?? <PageFooter {...footerProps} />)}
      </article>
      {tocEnabled &&
        (tocReplace ?? (
          <div
            id="nd-toc"
            className="sticky top-(--fd-docs-row-3) [grid-area:toc] h-[calc(var(--fd-docs-height)-var(--fd-docs-row-3))] flex flex-col w-(--fd-toc-width) pt-12 pe-4 pb-2 xl:layout:[--fd-toc-width:268px] max-xl:hidden"
          >
            {tocOptions.header}
            <h3
              id="toc-title"
              className="inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground"
            >
              <Text className="size-4" />
              <T text="On this page" note="table of contents" />
            </h3>
            <TOCScrollArea>
              {/* Use TrackedTOCWrapper to track section views on quickstart pages */}
              <TrackedTOCWrapper tocStyle={tocOptions.style === "clerk" ? "clerk" : "default"} />
            </TOCScrollArea>
            {tocOptions.footer}
          </div>
        ))}
    </>,
  );
}

export function EditOnGitHub(props: ComponentProps<"a">) {
  return (
    <a
      target="_blank"
      rel="noreferrer noopener"
      {...props}
      // A quiet text link in the page's closing line, beside the date: muted
      // at rest, ink on hover. The page actions under the title stay pills.
      className={cn(
        "not-prose inline-flex items-center gap-1.5 rounded-sm text-sm text-fd-muted-foreground transition-colors duration-[120ms] ease-out outline-none hover:text-fd-foreground hover:duration-0 focus-visible:ring-2 focus-visible:ring-fd-foreground/60 motion-reduce:transition-none",
        props.className,
      )}
    >
      {props.children ?? (
        <>
          <Edit className="size-3.5" aria-hidden="true" />
          <T text="Edit this page on GitHub" note="edit page" />
        </>
      )}
    </a>
  );
}

/**
 * Add typography styles
 */
export function DocsBody({ children, className, ...props }: ComponentProps<"div">) {
  return (
    <div {...props} className={cn("prose flex-1", className)}>
      {children}
    </div>
  );
}

export function DocsDescription({ children, className, ...props }: ComponentProps<"p">) {
  // Don't render if no description provided
  if (children === undefined) return null;

  return (
    // The page's one-line summary, styled as an intro line rather than a
    // faded paragraph: a step above the 17px body, in the body's warm ink at
    // 72% (not the cool neutral grey), with balanced line breaks.
    <p
      {...props}
      className={cn(
        "mb-2 max-w-[42.5em] text-pretty text-[1.1875rem] leading-[1.55] text-fd-foreground/72",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function DocsTitle({ children, className, ...props }: ComponentProps<"h1">) {
  return (
    // `font-medium` rather than `font-semibold`: the unlayered global heading
    // rule pins every h1..h6 to Sora 500, so the class now states what renders.
    // CF headline scale — pages open big, with balanced wrapping.
    <h1 {...props} className={cn("text-4xl/[1.15] font-medium text-balance", className)}>
      {children}
    </h1>
  );
}

export { PageLastUpdate, PageBreadcrumb } from "./client";
