import type { Root } from "mdast";
import { visit } from "unist-util-visit";

interface TextDirective {
  type: string;
  name: string;
  children: unknown[];
  attributes?: Record<string, unknown> | null;
  value?: string;
}

/**
 * Keeps a colon followed by a word as text, as in `GET /users/:id` or `M:N`.
 *
 * `remark-directive` reads `:id` as an inline directive. The docs define none, so
 * it was rendered as an empty `<div>`: the word was missing from the page, and a
 * `<div>` inside a paragraph is invalid HTML that made React render the page again.
 *
 * The node stays a directive, so the Markdown copy of the page still prints `:id`.
 * Its `value` is what the HTML conversion prints for a node it does not know.
 */
export default function remarkLiteralColons() {
  return (tree: Root) => {
    visit(tree, (node) => {
      const directive = node as unknown as TextDirective;
      if (directive.type !== "textDirective") return;
      if (directive.children.length > 0 || Object.keys(directive.attributes ?? {}).length > 0) {
        return;
      }
      directive.value = `:${directive.name}`;
    });
  };
}
