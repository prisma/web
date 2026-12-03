import type { LanguageRegistration, ShikiTransformer } from "shiki";
import { colorizePrismaOutput } from "@prisma-docs/ui/mdx/prisma-output-colors";

type Element = Parameters<NonNullable<ShikiTransformer["code"]>>[0];
type ElementContent = Element["children"][number];

/** The fence language for `prisma` CLI output. */
export const PRISMA_OUTPUT_LANGUAGE = "prisma-output";

/**
 * `prisma-output` as a grammar with no rules, so Shiki renders it as plain text.
 * Registered through `langs` rather than `langAlias`: fumadocs builds a new
 * highlighter on every compile when `langAlias` is set, and the docs dev server
 * then failed pages with "Language `bash` not found".
 */
export const prismaOutputLanguage: LanguageRegistration = {
  name: PRISMA_OUTPUT_LANGUAGE,
  scopeName: "text.prisma-output",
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
 * Colours ```` ```prisma-output ```` blocks as the `prisma` CLI does: each run of a
 * line becomes a `cli-tone-<tone>` span (`styles/cli-tones.css`), or
 * plain text in the block's own colour. Runs before `transformerBoxDrawing`,
 * whose cells then sit inside the coloured spans. If Shiki's lines no longer
 * match the source's (a notation transformer removed one), the block is left
 * uncoloured rather than coloured a line out of step.
 */
export function transformerPrismaOutputColors(): ShikiTransformer {
  return {
    name: "prisma:prisma-output-colors",
    code(node) {
      if (this.options.lang !== PRISMA_OUTPUT_LANGUAGE) return;
      const styled = colorizePrismaOutput(this.source);
      const lines = node.children.filter(isLine);
      if (lines.length !== styled.length) return;
      lines.forEach((line, index) => {
        line.children = (styled[index] ?? []).map((run): ElementContent =>
          run.tone === undefined
            ? { type: "text", value: run.text }
            : {
                type: "element",
                tagName: "span",
                properties: { className: [`cli-tone-${run.tone}`] },
                children: [{ type: "text", value: run.text }],
              },
        );
      });
    },
  };
}
