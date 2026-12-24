import { deflateSync, strToU8 } from "fflate";
import { Fragment, type ReactNode, createElement, isValidElement } from "react";
import {
  PACKED_TAGS,
  type PackedNode,
  type PackedProps,
  type PackedTag,
} from "@/lib/packed-article";

/**
 * Pages whose article is sent compressed in the page data.
 *
 * Next.js sends a page twice: as HTML, and as the data React hydrates from. On
 * the error reference, more than 500 entries of plain prose, the second copy
 * alone was over 1 MB and took the page past 2 MB, where search crawlers may stop
 * reading. For these pages the prose crosses to the client as one compressed string,
 * which `components/packed-article.tsx` turns back into the same elements on the
 * server and in the browser. The HTML stays complete and identical.
 */
const PACKED_ARTICLE_PAGES = new Set(["/orm/reference/error-reference"]);

export function hasPackedArticle(url: string): boolean {
  return PACKED_ARTICLE_PAGES.has(url);
}

/** A run shorter than this is cheaper to send as elements. */
const MIN_RUN_CHARACTERS = 4_000;

type Props = Record<string, unknown> & { children?: ReactNode };

function asList(children: ReactNode): ReactNode[] {
  if (children === undefined || children === null) return [];
  return Array.isArray(children) ? children : [children];
}

/**
 * Splits an MDX article into runs of prose, each compressed into one string, and
 * everything else (code blocks, tables, callouts), left exactly as it was.
 *
 * `article` is what the compiled MDX component returns, and `components` the map
 * it was called with: its entries identify the elements MDX rendered through them.
 */
export function packArticle(
  article: ReactNode,
  components: Record<string, unknown>,
  renderPacked: (data: string) => ReactNode,
): ReactNode {
  if (!isValidElement<Props>(article) || article.type !== Fragment) return article;

  const tags = new Map<unknown, PackedTag>();
  for (const tag of PACKED_TAGS) tags.set(components[tag] ?? tag, tag);

  const result: ReactNode[] = [];
  let run: { node: ReactNode; packed: PackedNode }[] = [];
  const flush = () => {
    const json = JSON.stringify(run.map(({ packed }) => packed));
    if (json.length < MIN_RUN_CHARACTERS) result.push(...run.map(({ node }) => node));
    else result.push(renderPacked(compress(json)));
    run = [];
  };

  for (const node of asList(article.props.children)) {
    const packed = packNode(node, tags);
    if (packed === null) {
      flush();
      result.push(node);
    } else {
      run.push({ node, packed });
    }
  }
  flush();

  // Separate arguments, like the original children, so they need no keys.
  return createElement(Fragment, null, ...result);
}

/** The node in the packed format, or null when the format cannot express it. */
function packNode(node: ReactNode, tags: Map<unknown, PackedTag>): PackedNode | null {
  if (typeof node === "string") return node;
  if (!isValidElement<Props>(node) || node.key !== null) return null;
  const tag = tags.get(node.type);
  if (!tag) return null;

  const { children, ...rest } = node.props;
  const props: PackedProps = {};
  for (const [name, value] of Object.entries(rest)) {
    if (value === undefined) continue;
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      return null;
    }
    props[name] = value;
  }
  // Links to a content file (`./other.mdx`, `other.mdx`) are resolved on the server.
  if (tag === "a" && !/^(?:https?:\/\/|\/|#)/.test(String(props.href))) return null;

  const packed: PackedNode = [tag, props];
  for (const child of asList(children)) {
    const packedChild = packNode(child, tags);
    if (packedChild === null) return null;
    packed.push(packedChild);
  }
  return packed;
}

function compress(json: string): string {
  return Buffer.from(deflateSync(strToU8(json), { level: 9 })).toString("base64");
}
