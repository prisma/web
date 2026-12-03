import type { LanguageRegistration, ShikiTransformer } from "shiki";
import { colorizeTerminalOutput } from "@prisma-docs/ui/mdx/terminal-colors";

type Element = Parameters<NonNullable<ShikiTransformer["code"]>>[0];
type ElementContent = Element["children"][number];

/** The fence language for `prisma` CLI output. */
export const TERMINAL_LANGUAGE = "terminal";

/**
 * `terminal` as a grammar with no rules, so Shiki renders it as plain text.
 * Registered through `langs` rather than `langAlias`: fumadocs builds a new
 * highlighter on every compile when `langAlias` is set, and the docs dev server
 * then failed pages with "Language `bash` not found".
 */
export const terminalLanguage: LanguageRegistration = {
  name: TERMINAL_LANGUAGE,
  scopeName: "text.prisma-terminal",
  patterns: [],
  repository: {},
};

function isLine(node: ElementContent): node is Element {
  if (node.type !== "element") return false;
  const className = node.properties.className ?? node.properties.class;
  return (Array.isArray(className) ? className : String(className ?? "").split(" ")).includes(
    "line",
  );
}

/**
 * Colours ```` ```terminal ```` blocks as the `prisma` CLI does: each run of a
 * line becomes a `terminal-<tone>` span (`styles/terminal-colors.css`), or
 * plain text in the block's own colour. Runs before `transformerBoxDrawing`,
 * whose cells then sit inside the coloured spans. If Shiki's lines no longer
 * match the source's (a notation transformer removed one), the block is left
 * uncoloured rather than coloured a line out of step.
 */
export function transformerTerminalColors(): ShikiTransformer {
  return {
    name: "prisma:terminal-colors",
    code(node) {
      if (this.options.lang !== TERMINAL_LANGUAGE) return;
      const styled = colorizeTerminalOutput(this.source);
      const lines = node.children.filter(isLine);
      if (lines.length !== styled.length) return;
      lines.forEach((line, index) => {
        line.children = (styled[index] ?? []).map((run): ElementContent =>
          run.tone === undefined
            ? { type: "text", value: run.text }
            : {
                type: "element",
                tagName: "span",
                properties: { className: [`terminal-${run.tone}`] },
                children: [{ type: "text", value: run.text }],
              },
        );
      });
    },
  };
}
