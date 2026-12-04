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

function textOf(node: ElementContent): string {
  if (node.type === "text") return node.value;
  return "children" in node ? node.children.map(textOf).join("") : "";
}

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
 * whose cells then sit inside the coloured spans, and after Shiki's notation
 * transformers, so it colours each line's text as they left it. With no grammar
 * rules each line is one token, and those transformers only act on a token that
 * starts with a comment marker: a `[!code …]` comment after output text stays
 * literal, while a line that starts with `#`, `//` or `--` loses its `[!code …]`
 * and applies it to the next line, exactly as in a `text` block.
 */
export function transformerPrismaOutputColors(): ShikiTransformer {
  return {
    name: "prisma:prisma-output-colors",
    code(node) {
      if (this.options.lang !== PRISMA_OUTPUT_LANGUAGE) return;
      const lines = node.children.filter(isLine);
      const styled = colorizePrismaOutput(lines.map(textOf).join("\n"));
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
