import remarkDirective from "remark-directive";
import {
  remarkDirectiveAdmonition,
  remarkMdxFiles,
  remarkMdxMermaid,
} from "fumadocs-core/mdx-plugins";
import { remarkImage } from "fumadocs-core/mdx-plugins";
import { defineCollections, defineConfig, frontmatterSchema } from "fumadocs-mdx/config";
import { z } from "zod";
import convert from "npm-to-yarn";
import { rehypeCodeOptions } from "@prisma-docs/ui/mdx/rehype-code-options";

export const blogPosts = defineCollections({
  type: "doc",
  async: process.env.COMPOSER_BUILD === "1",
  dir: "content/blog",
  schema: frontmatterSchema.extend({
    authors: z.array(z.string()),
    authorSrc: z.string().optional(),
    // `date: 2026-07-24`, quoted or not, parses as a string and becomes a Date
    // here. Anything but a real YYYY-MM-DD date fails the build: coercing the
    // raw value would turn an empty or numeric one into a 1970 date and roll
    // 2026-02-30 over to March 2.
    date: z.iso.date().pipe(z.coerce.date()),
    updatedAt: z.iso.date().pipe(z.coerce.date()).optional(),
    heroImagePath: z.string().optional(),
    metaImagePath: z.string().optional(),
    series: z.string().optional(),
    seriesIndex: z.number().int().positive().optional(),
    // The post's place among the featured posts at the top of /blog: 1 to 4, from
    // left to right. Comparison posts are never featured.
    featured: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
    /**
     * A post that is not published yet. Its page and `.md` URL still render,
     * marked `noindex`, but the listings, tag and author pages, series, related
     * posts, RSS feed, sitemap and agent-facing text files leave it out.
     */
    draft: z.boolean().optional(),
    /**
     * "launch" gives a post the whole page: a full-screen title, and no rail or
     * reading column, so the post lays out its own sections. It is built for the
     * Prisma ORM 8 post (its opening shows an 8, and the ribbon's figures follow
     * that article), so another launch needs its own. The launch page leaves out
     * the breadcrumb, the excerpt, the series marker and "On this page".
     */
    layout: z.enum(["launch"]).optional(),
    prev: z.string().optional(),
    next: z.string().optional(),
    /**
     * Per-post override for the end-of-post conversion panel. The panel is
     * rendered for every post; a post that wants a campaign-specific label or
     * a tracked Console URL (UTMs) sets these instead of adding a second CTA
     * inside the article.
     */
    cta: z
      .object({
        title: z.string().trim().min(1).optional(),
        description: z.string().trim().min(1).optional(),
        text: z.string().trim().min(1).optional(),
        href: z.string().url().optional(),
      })
      .optional(),
    tags: z
      .array(
        z.enum([
          "prisma-postgres",
          "ai",
          "studio",
          "announcement",
          "platform",
          "orm",
          "education",
          "case-study",
        ]),
      )
      .optional(),
    metaDescription: z.string().optional(),
    metaTitle: z.string().optional(),
    excerpt: z.string().optional(),
    /**
     * Absolute URL of the original article, for posts cross-posted from
     * another site. Search engines are pointed at that copy instead of this
     * one, so the syndicated version here does not compete with the original.
     */
    canonicalUrl: z.string().url().optional(),
  }),
  postprocess: {
    includeProcessedMarkdown: true,
  },
});

export default defineConfig({
  mdxOptions: {
    // Class-based Shiki token colours instead of a style attribute per token.
    rehypeCodeOptions,
    remarkPlugins: [
      remarkDirective,
      remarkDirectiveAdmonition,
      [remarkImage, { useImport: false }],
      remarkMdxFiles,
      remarkMdxMermaid,
    ],
    remarkCodeTabOptions: { parseMdx: true },
    remarkNpmOptions: {
      persist: { id: "package-manager" },
      packageManagers: [
        {
          command: (cmd: string) => {
            const converted = convert(cmd.replace(/^npm init -y$/, "npm init"), "bun");
            if (!converted) return undefined;
            return converted
              .replace(/^bun x (prisma(?:@\S+)? init\b)/gm, "bunx --bun $1")
              .replace(/^bun x /gm, "bunx ");
          },
          name: "bun",
        },
        {
          command: (cmd: string) => convert(cmd.replace(/^npm init -y$/, "npm init"), "pnpm"),
          name: "pnpm",
        },
        {
          command: (cmd: string) => convert(cmd.replace(/^npm init -y$/, "npm init"), "yarn"),
          name: "yarn",
        },
        {
          command: (cmd: string) => convert(cmd.replace(/^npm init -y$/, "npm init"), "npm"),
          name: "npm",
        },
      ],
    },
  },
});
