import defaultMdxComponents from "fumadocs-ui/mdx";
import { Youtube } from "@prisma-docs/ui/components/youtube";
import { APIPage } from "@/components/api-page";
import { CodeBlock } from "@/components/code-block";
import { ConceptAnimation } from "@/components/concept-animation";
import { DatabaseCodeTabs } from "@/components/database-code-tabs";
import { DeployButtonGenerator } from "@/components/deploy-button-generator";
import {
  AgentPrompt,
  CommandRow,
  CommandRows,
  DeployCallout,
  DocsIndex,
  IconGrid,
  IconLink,
  IndexLink,
  ModalRow,
  SectionRow,
  SetupPath,
  SetupPrompt,
  SetupTabs,
  WorkflowGrid,
  WorkflowHero,
  WorkflowLink,
  WorkflowStage,
} from "@/components/getting-started";
import { BucketIcon } from "@/components/icons/bucket";
import { Heading } from "@/components/heading";
import { PackedCode, PackedInline } from "@/components/packed-markup";
import { Steps } from "@/components/steps";
import { onlyCodeElement, packInline, packLines } from "@/lib/packed-markup";
import { withDocsBasePath } from "@/lib/urls";
import { cn } from "@prisma-docs/ui/lib/cn";

import { type ComponentProps, type ReactNode, cloneElement, createElement } from "react";
import type { MDXComponents } from "mdx/types";
import { ImageZoom } from "fumadocs-ui/components/image-zoom";
import * as icons from "lucide-react";
import {
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  CodeBlockTab,
  Pre,
  Tab,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Accordion,
  Accordions,
  Table,
  TableFooter,
  TableCaption,
  Input,
  Alert,
  Button,
} from "@prisma/eclipse";

function withDocsBasePathForImageSrc(src: unknown): unknown {
  if (typeof src !== "string") return src;
  if (!src.startsWith("/")) return src;
  if (src.startsWith("/_next/")) return src;
  return withDocsBasePath(src);
}

/**
 * Small technology logo for use inside Card icons and link grids.
 * Renders a plain img (no zoom) at a consistent size. Pass `darkSrc` for a
 * dedicated dark-mode asset, or `invertDark` for monochrome logos that only
 * need inverting.
 */
function TechIcon({
  src,
  alt,
  darkSrc,
  invertDark,
}: {
  src: string;
  alt: string;
  darkSrc?: string;
  invertDark?: boolean;
}) {
  const base = "size-6 max-w-6 object-contain";
  if (darkSrc) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withDocsBasePath(src)} alt={alt} className={`${base} dark:hidden`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={withDocsBasePath(darkSrc)}
          alt={alt}
          className={`${base} hidden dark:block`}
          aria-hidden="true"
        />
      </>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={withDocsBasePath(src)}
      alt={alt}
      className={`${base}${invertDark ? " dark:invert" : ""}`}
    />
  );
}

/** A code block's children, with its lines sent as one string (lib/packed-markup.ts). */
function packCodeBlock(children: ReactNode): ReactNode {
  const code = onlyCodeElement(children);
  const lines = code && packLines(code.props.children);
  return lines ? cloneElement(code, undefined, <PackedCode {...lines} />) : children;
}

/**
 * An element of inline content, with its text and inline code sent as strings
 * (lib/packed-markup.ts). The runs are passed as separate arguments, like the
 * original children, so they need no keys.
 */
function packedElement<P extends { children?: ReactNode }>(tag: "p" | "li" | "td", props: P) {
  const { children, ...rest } = props;
  const runs = packInline(children);
  if (!runs) return createElement(tag, rest, children);
  return createElement(
    tag,
    rest,
    ...runs.map((run) => ("packed" in run ? <PackedInline text={run.packed} /> : run.node)),
  );
}

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  const pageContext = (components as any)?._pageContext;

  return {
    ...(icons as unknown as MDXComponents),
    ...defaultMdxComponents,
    // Fumadocs tabs for manual usage (with items prop)
    Tab,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    ...components,
    // Eclipse CodeBlock tab components - globally available for code blocks
    Button,
    CodeBlockTabs: DatabaseCodeTabs,
    CodeBlockTabsList,
    CodeBlockTabsTrigger,
    CodeBlockTab,
    Accordion,
    Accordions,
    APIPage,
    AgentPrompt,
    // Same custom bucket the sidebar's Storage entry uses (lucide has none).
    Bucket: BucketIcon,
    CommandRow,
    CommandRows,
    DeployCallout,
    DocsIndex,
    IndexLink,
    ConceptAnimation,
    DeployButtonGenerator,
    IconGrid,
    IconLink,
    ModalRow,
    SectionRow,
    SetupPath,
    SetupPrompt,
    SetupTabs,
    Steps,
    TechIcon,
    WorkflowGrid,
    WorkflowHero,
    WorkflowLink,
    WorkflowStage,
    Youtube,
    img: ({ "data-dark-src": darkSrc, ...props }: any) => {
      const image = (
        <ImageZoom {...(props as any)} src={withDocsBasePathForImageSrc((props as any).src)} />
      );
      if (typeof darkSrc !== "string") return image;
      // A `-dark` twin of the screenshot exists (remark-dark-image.ts): show
      // each file in its own theme. The copy for the other theme is
      // display: none, which also keeps it out of the accessibility tree, so
      // the alt text is read once in either theme.
      return (
        <>
          <span className="contents dark:hidden">{image}</span>
          <span className="hidden dark:contents">
            <ImageZoom {...(props as any)} src={withDocsBasePathForImageSrc(darkSrc)} />
          </span>
        </>
      );
    },
    input: (props: any) => <Input {...props} />,
    h1: (props) => <Heading as="h1" {...props} />,
    h2: (props) => <Heading as="h2" {...props} />,
    h3: (props) => <Heading as="h3" {...props} />,
    h4: (props) => <Heading as="h4" {...props} />,
    h5: (props) => <Heading as="h5" {...props} />,
    h6: (props) => <Heading as="h6" {...props} />,
    // The highlighter gives every block its language icon as an SVG string, and
    // CodeBlock shows it only next to a title. CodeBlock is a client component,
    // so an icon nobody sees would still be sent with the page, once per block.
    pre: ({ ref: _ref, icon, ...props }: ComponentProps<"pre"> & { icon?: ReactNode }) => (
      <CodeBlock {...(props as ComponentProps<"figure">)} icon={props.title ? icon : undefined}>
        <Pre>{packCodeBlock(props.children)}</Pre>
      </CodeBlock>
    ),
    p: ({ ref: _ref, ...props }) => packedElement("p", props),
    li: ({ ref: _ref, ...props }) => packedElement("li", props),
    // Rows and cells are plain elements styled by the `.docs-table` rules in
    // global.css: Eclipse's cells repeat up to 200 bytes of utility classes each.
    table: ({ ref: _ref, className, ...props }) => (
      <Table className={cn("docs-table", className)} {...props} />
    ),
    tfoot: ({ ref: _ref, ...props }) => <TableFooter {...props} />,
    th: ({ ref: _ref, className, ...props }) => (
      <th className={cn("type-text-sm-strong", className)} {...props} />
    ),
    td: ({ ref: _ref, ...props }) => packedElement("td", props),
    caption: ({ ref: _ref, ...props }) => <TableCaption {...props} />,
    // Override Fumadocs Callout components with Eclipse Alert for alerts (:::ppg, :::error, :::success, :::warning)
    CalloutTitle: ({ children }: any) => (
      <div data-callout-title className="mb-3 font-semibold">
        {children}
      </div>
    ),
    CalloutDescription: ({ children }: any) => <>{children}</>,
    CalloutContainer: ({ type, children, icon, className, ...props }: any) => {
      const variantMap: Record<string, "ppg" | "note" | "error" | "success" | "warning"> = {
        ppg: "ppg",
        error: "error",
        success: "success",
        warning: "warning",
        info: "note",
        note: "note",
        tip: "success",
        danger: "error",
      };

      return (
        // role="note": a callout is an aside, not a live alert; Eclipse's
        // Alert defaults to role="alert", which screen readers announce
        // as urgent the moment the page loads.
        <Alert
          role="note"
          variant={variantMap[type] || "ppg"}
          icon={icon}
          // Roomier vertical rhythm: admonition prose was rendering cramped
          // against the compact type-text-sm default.
          className={cn(
            "gap-x-3.5 px-5 py-4 [&_li]:my-1.5 [&_ol]:my-3 [&_p]:my-3 [&_p]:leading-7 [&_ul]:my-3",
            className,
          )}
          {...props}
        >
          {children}
        </Alert>
      );
    },
  };
}
