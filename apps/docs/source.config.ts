import remarkDirective from "remark-directive";
import { remarkDirectiveAdmonition, remarkMdxFiles } from "fumadocs-core/mdx-plugins";
import { remarkImage } from "fumadocs-core/mdx-plugins";
import { defineConfig, defineDocs, frontmatterSchema, metaSchema } from "fumadocs-mdx/config";
import lastModified from "fumadocs-mdx/plugins/last-modified";
import { z } from "zod";
import remarkConsoleUtm from "@/lib/remark-console-utm";
import remarkDarkImage from "@/lib/remark-dark-image";
import remarkLiteralColons from "@/lib/remark-literal-colons";
import { docsLastModified } from "@/lib/last-modified";
import { BADGE_TYPES } from "@/lib/badge-types";
import { convertNpmCommand } from "@/lib/convert-npm-command";
import { npmToVlt } from "@/lib/npm-to-vlt";
import { rehypeCodeOptions } from "@prisma-docs/ui/mdx/rehype-code-options";

export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    // Keep hundreds of compiled MDX modules out of Compute's startup heap.
    async: process.env.COMPOSER_BUILD === "1",
    schema: frontmatterSchema.extend({
      image: z.string().optional(),
      badge: z.enum(BADGE_TYPES).optional(),
      url: z.string(),
      metaTitle: z.string(),
      metaDescription: z.string(),
      // Docs-relative URL of the page this one consolidates into, e.g.
      // `/orm/v7/more/troubleshooting/nuxt`. Set only where two docs URLs are
      // materially the same document; pages are self-canonical otherwise.
      canonical: z.string().optional(),
      // When the page was first published, for its TechArticle structured data
      // (structured-data.tsx), e.g. `datePublished: 2024-03-01`. Quoted or not,
      // the value parses as a string and becomes a Date here. An empty, numeric
      // or unparseable value fails the build (without `z.string()` first, an
      // empty or numeric one would become a 1970 date); a page that sets none
      // gets no `datePublished`.
      datePublished: z.string().pipe(z.coerce.date()).optional(),
      aiPrompt: z.string().optional(),
      noindex: z.boolean().optional(),
      // Visually hides the docs sidebar on landing pages; the pages stay in
      // navigation, search, sitemap, and llms.txt.
      hideSidebar: z.boolean().optional(),
      // A short name for the sidebar (and the page path and previous / next
      // links) when the title is too long to fit there on one line. The
      // page's own title, search entry and metadata keep the full title.
      sidebarTitle: z.string().optional(),
    }),
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema.extend({
      hiddenPages: z.array(z.string()).optional(),
    }),
  },
});

export default defineConfig({
  // Dates come from cache/last-modified.json, written before the build from
  // full git history (fetched when the build host has none); see
  // src/lib/last-modified.ts.
  plugins: [lastModified({ versionControl: docsLastModified })],
  mdxOptions: {
    // Class-based Shiki token colours instead of a style attribute per token.
    rehypeCodeOptions,
    remarkPlugins: [
      remarkDirective,
      remarkLiteralColons,
      [
        remarkDirectiveAdmonition,
        {
          types: {
            note: "info",
            tip: "info",
            info: "info",
            warn: "warning",
            warning: "warning",
            danger: "error",
            success: "success",
            ppg: "ppg",
            error: "error",
          },
        },
      ],
      [remarkImage, { useImport: false }],
      remarkDarkImage,
      remarkMdxFiles,
      remarkConsoleUtm,
    ],
    remarkCodeTabOptions: {
      parseMdx: true,
    },
    remarkNpmOptions: {
      persist: {
        id: "package-manager",
      },
      // npm first, so it is the default tab: the docs recommend Node.js and
      // the npm that ships with it, and the .md output uses npm commands.
      packageManagers: [
        { command: (cmd: string) => convertNpmCommand(cmd, "npm"), name: "npm" },
        { command: (cmd: string) => convertNpmCommand(cmd, "pnpm"), name: "pnpm" },
        { command: (cmd: string) => convertNpmCommand(cmd, "yarn"), name: "yarn" },
        {
          command: (cmd: string) => {
            const converted = convertNpmCommand(cmd, "bun");
            if (!converted) return undefined;
            return converted
              .replace(/^bun x (prisma(?:@\S+)? init\b)/gm, "bunx --bun $1")
              .replace(/^((?:[A-Za-z_]\w*=\S* +)*)bun x /gm, "$1bunx ");
          },
          name: "bun",
        },
        { command: npmToVlt, name: "vlt" },
      ],
    },
  },
});
