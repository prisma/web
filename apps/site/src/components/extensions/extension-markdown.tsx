import { Fragment, type ReactNode } from "react";
import { parseExtensionMarkdown, type MarkdownNode } from "@prisma-docs/ui/lib/extension-markdown";
import { cn } from "@/lib/utils";
import { MONO } from "./mono";

/**
 * An extension's description, written in Markdown like a short README, as its
 * page shows it. Shared by the extension page and the submit form's page
 * preview, so the preview matches the listing.
 *
 * Only plain building blocks are rendered: paragraphs, lists, quotes, code,
 * emphasis and links. Headings are set as small subheadings under the page's
 * own "What it does" heading. Raw HTML, images and link definitions are left
 * out, and only http(s) and mailto links become links.
 */
export function ExtensionMarkdown({ text, className }: { text: string; className?: string }) {
  const root = parseExtensionMarkdown(text);
  return (
    <div className={cn("flex flex-col gap-3 leading-relaxed text-foreground", className)}>
      {renderChildren(root, false, collectDefinitions(root))}
    </div>
  );
}

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

/** Link definitions (`[docs]: https://…`) by their identifier, for reference-style links. */
type Definitions = Map<string, string>;

function collectDefinitions(node: MarkdownNode, found: Definitions = new Map()): Definitions {
  if (node.type === "definition" && node.identifier && node.url && !found.has(node.identifier)) {
    found.set(node.identifier, node.url);
  }
  for (const child of node.children ?? []) collectDefinitions(child, found);
  return found;
}

function renderChildren(node: MarkdownNode, tight: boolean, defs: Definitions): ReactNode {
  return (node.children ?? []).map((child, index) => (
    <Fragment key={index}>{renderNode(child, tight, defs)}</Fragment>
  ));
}

function renderLink(url: string | undefined, children: ReactNode): ReactNode {
  return url && SAFE_URL.test(url) ? (
    <a
      href={url}
      className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
      rel="nofollow noopener noreferrer"
    >
      {children}
    </a>
  ) : (
    children
  );
}

function renderNode(node: MarkdownNode, tight: boolean, defs: Definitions): ReactNode {
  const children = (inTight = false) => renderChildren(node, inTight, defs);
  switch (node.type) {
    case "text":
      return node.value;
    case "paragraph":
      // A tight list's items hold one paragraph each; render it as the item's text.
      return tight ? children() : <p>{children()}</p>;
    case "heading":
      return (node.depth ?? 1) <= 2 ? (
        <h3 className="pt-1 font-semibold text-foreground">{children()}</h3>
      ) : (
        <h4 className="pt-1 text-[0.9375em] font-semibold text-foreground">{children()}</h4>
      );
    case "list": {
      // Loose if the list or any of its items has a blank line between parts.
      const loose = Boolean(node.spread) || (node.children ?? []).some((item) => item.spread);
      const items = renderChildren(node, !loose, defs);
      return node.ordered ? (
        <ol start={node.start ?? undefined} className="flex list-decimal flex-col gap-1 pl-5">
          {items}
        </ol>
      ) : (
        <ul className="flex list-disc flex-col gap-1 pl-5">{items}</ul>
      );
    }
    case "listItem":
      // The item keeps its own display, so its bullet or number shows; a loose
      // item's paragraphs are spaced by an inner wrapper.
      return tight ? (
        <li>{children(true)}</li>
      ) : (
        <li>
          <div className="flex flex-col gap-2">{children()}</div>
        </li>
      );
    case "blockquote":
      return (
        <blockquote className="flex flex-col gap-2 border-l-2 border-border pl-3 text-muted-foreground">
          {children()}
        </blockquote>
      );
    case "code":
      return (
        <pre
          className={cn(
            "overflow-x-auto rounded-lg border border-border bg-surface px-3 py-2.5 text-[0.8125rem] leading-relaxed",
            MONO,
          )}
        >
          <code>{node.value}</code>
        </pre>
      );
    case "inlineCode":
      return (
        <code className={cn("rounded bg-contrast/[0.06] px-1 text-[0.9em]", MONO)}>
          {node.value}
        </code>
      );
    case "emphasis":
      return <em>{children()}</em>;
    case "strong":
      return <strong className="font-semibold">{children()}</strong>;
    case "delete":
      return <del>{children()}</del>;
    case "break":
      return <br />;
    case "thematicBreak":
      return <hr className="border-border" />;
    case "link":
      return renderLink(node.url, children());
    case "linkReference":
      return renderLink(node.identifier ? defs.get(node.identifier) : undefined, children());
    // Raw HTML, images, definitions and anything else are left out.
    default:
      return null;
  }
}
