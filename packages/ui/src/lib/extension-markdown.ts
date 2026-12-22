import remarkParse from "remark-parse";
import { unified } from "unified";

/**
 * Parses an extension's description, which is Markdown like a short README.
 * The site renders the tree itself and only the parts it allows (see the
 * site's ExtensionMarkdown), so raw HTML and images in a description are
 * never rendered.
 *
 * The node type is the subset of mdast the renderer reads, so callers don't
 * need mdast's own types.
 */
export type MarkdownNode = {
  type: string;
  children?: MarkdownNode[];
  value?: string;
  url?: string;
  /** A link reference's or definition's normalized label. */
  identifier?: string;
  depth?: number;
  ordered?: boolean | null;
  start?: number | null;
  spread?: boolean | null;
};

const parser = unified().use(remarkParse);

export function parseExtensionMarkdown(text: string): MarkdownNode {
  return parser.parse(text) as unknown as MarkdownNode;
}
