import remarkDirective from "remark-directive";
import { remarkDirectiveAdmonition, remarkMdxFiles } from "fumadocs-core/mdx-plugins";
import { remarkImage } from "fumadocs-core/mdx-plugins";
import { defineConfig, defineDocs, frontmatterSchema, metaSchema } from "fumadocs-mdx/config";
import lastModified from "fumadocs-mdx/plugins/last-modified";
import { z } from "zod";
import convert from "npm-to-yarn";
import remarkConsoleUtm from "@/lib/remark-console-utm";
import remarkDarkImage from "@/lib/remark-dark-image";
import { docsLastModified } from "@/lib/last-modified";
import { BADGE_TYPES } from "@/lib/badge-types";
import { rehypeCodeOptions } from "@prisma-docs/ui/mdx/rehype-code-options";

// npm-to-yarn has no vlt target. vlt takes npm's flags, but `vlx` and
// `vlt create` read any flag before `--` as their own, so one is added
// before the first flag of the package's command when npm had none.
function toVlt(cmd: string): string {
  const lines = cmd.split("\n").map((line) =>
    line
      .replace(
        /^npx((?: -p \S+)+) /,
        (_, pkgs: string) => `vlx${pkgs.replace(/ -p /g, " --package=")} `,
      )
      .replace(/^npx /, "vlx ")
      .replace(/(^|&& )npm (?:install|i|add)(?=\s|$)/g, "$1vlt install")
      .replace(/^npm (?:uninstall|remove|rm|un)(?=\s|$)/, "vlt uninstall")
      .replace(/^npm init(?: -y)?$/, "vlt init")
      .replace(/^npm (?:init|create) /, "vlt create ")
      .replace(/^npm start(?=\s|$)/, "vlt run start")
      .replace(/^npm (run|pkg) /, "vlt $1 "),
  );

  // Rejoin lines continued with a trailing `\` into one command each.
  const commands: string[] = [];
  for (const line of lines) {
    const last = commands.length - 1;
    if (last >= 0 && commands[last].endsWith("\\")) commands[last] += `\n${line}`;
    else commands.push(line);
  }

  return commands
    .map((command) => {
      const head = command.match(/^(?:vlx(?: --package=\S+)*|vlt create) /)?.[0];
      if (!head || /\s--(?=\s|$)/.test(command)) return command;
      const flag = command.slice(head.length).search(/(?:^|\s)-/);
      if (flag === -1) return command;
      const at = head.length + flag + (command[head.length + flag] === "-" ? 0 : 1);
      // Keep a flag that starts a continued line where it is.
      const before = command.slice(0, at).match(/\\\n\s*$/);
      const insertAt = before ? at - before[0].length : at;
      return `${command.slice(0, insertAt)}-- ${command.slice(insertAt)}`;
    })
    .join("\n");
}

// npm-to-yarn only converts the last line of multi-line strings,
// so we split, convert each line, and rejoin.
function convertLine(cmd: string, pm: "npm" | "pnpm" | "yarn" | "bun"): string {
  return cmd
    .split("\n")
    .map((line) => {
      // `pnpm dlx` and `yarn dlx` always download a package, but `tsc` and an
      // unpinned `prisma` are binaries from locally installed packages.
      if ((pm === "pnpm" || pm === "yarn") && /^npx (tsc|prisma)(?=\s|$)/.test(line)) {
        return line.replace(/^npx/, pm);
      }

      // npm-to-yarn strips @latest from `npm create X@latest` and handles the
      // npm-specific `--` separator inconsistently across PMs. Handle this
      // pattern directly instead of fighting the library's output.
      const m = line.match(/^npm create ([^\s]+@latest)((?:\s+--\s*.*)?)$/);
      if (m) {
        const pkg = m[1];
        const flags = m[2].replace(/^\s+--\s*/, " ").trim();
        const f = flags ? ` ${flags}` : "";
        switch (pm) {
          case "npm":
            return line;
          case "pnpm":
            return `pnpm create ${pkg}${f}`;
          case "yarn":
            return `yarn create ${pkg}${f}`;
          case "bun":
            return `bun create ${pkg}${f}`;
        }
      }
      return convert(line.replace(/^npm init -y$/, "npm init"), pm);
    })
    .join("\n");
}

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
        { command: (cmd: string) => convertLine(cmd, "npm"), name: "npm" },
        { command: (cmd: string) => convertLine(cmd, "pnpm"), name: "pnpm" },
        { command: (cmd: string) => convertLine(cmd, "yarn"), name: "yarn" },
        {
          command: (cmd: string) => {
            const converted = convertLine(cmd, "bun");
            if (!converted) return undefined;
            return converted
              .replace(/^bun x (prisma(?:@\S+)? init\b)/gm, "bunx --bun $1")
              .replace(/^bun x /gm, "bunx ");
          },
          name: "bun",
        },
        { command: (cmd: string) => toVlt(cmd), name: "vlt" },
      ],
    },
  },
});
