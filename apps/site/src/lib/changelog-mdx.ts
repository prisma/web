import { getTableOfContents } from "fumadocs-core/content/toc";
import { rehypeCode, remarkGfm, remarkHeading } from "fumadocs-core/mdx-plugins";
import { codeColourReplacements } from "./code-colours";
import type { MDXRemoteProps } from "next-mdx-remote/rsc";

/**
 * How a changelog entry's Markdown becomes HTML. next-mdx-remote starts from
 * bare CommonMark, so everything past that is added here, with the plugins the
 * docs app uses:
 *
 * - remarkGfm, or a table renders as a paragraph of pipes.
 * - remarkHeading, which gives every heading the id the contents list links to.
 * - rehypeCode, for syntax highlighting. It falls back to plain text for
 *   fences such as ```npm, whose language shiki does not know.
 */
export const changelogMdxOptions: NonNullable<MDXRemoteProps["options"]>["mdxOptions"] = {
  remarkPlugins: [remarkGfm, remarkHeading],
  rehypePlugins: [
    [
      rehypeCode,
      {
        icon: false,
        tab: false,
        fallbackLanguage: "plaintext",
        colorReplacements: codeColourReplacements,
      },
    ],
  ],
};

/**
 * The entry's top-level sections, for the contents list. Subsections stay out,
 * so the list is short enough to read before the entry. It uses remarkHeading
 * too, so its links match the ids on the page.
 */
export function getChangelogSections(content: string): { title: string; url: string }[] {
  return getTableOfContents(content)
    .filter((item) => item.depth === 2)
    .map((item) => ({ title: String(item.title), url: item.url }));
}
