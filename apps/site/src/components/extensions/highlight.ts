import { createHighlighterCoreSync, type ThemeRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import prisma from "shiki/langs/prisma.mjs";
import typescript from "shiki/langs/typescript.mjs";

/**
 * Eclipse's Code block palette (eclipse.prisma.io/docs/components/code), light
 * side: pink keywords, purple functions and properties, blue literals, green
 * types, and secondary grey for comments and punctuation. Eclipse highlights
 * with refractor; the site already ships shiki, so the same colours are set
 * as a shiki theme here.
 */
const MUTED = "#646567";
const ECLIPSE_LIGHT: ThemeRegistration = {
  name: "eclipse-light",
  type: "light",
  colors: { "editor.background": "transparent", "editor.foreground": "#3a3b3c" },
  settings: [
    { settings: { foreground: "#3a3b3c" } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: MUTED, fontStyle: "italic" },
    },
    {
      scope: [
        "keyword",
        "storage",
        "storage.type",
        "storage.modifier",
        "keyword.control",
        "keyword.operator.new",
        "keyword.operator.expression",
      ],
      settings: { foreground: "#bb2059" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: MUTED },
    },
    {
      scope: ["string", "constant.numeric", "constant.language", "constant.other"],
      settings: { foreground: "#145ac3" },
    },
    { scope: ["entity.name.function", "support.function"], settings: { foreground: "#6d28bc" } },
    {
      scope: [
        "variable.other.property",
        "variable.other.object.property",
        "meta.object-literal.key",
        "support.type.property-name",
        "variable.other.constant.property",
      ],
      settings: { foreground: "#8141bc" },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "support.type",
        "support.class",
        "entity.other.inherited-class",
      ],
      settings: { foreground: "#14674c" },
    },
  ],
};

// Built once per server process, when the module loads. Import this module
// from server components only: a client component that imported
// highlightLines would put shiki and these grammars in the browser bundle.
// InstallTabs, a client component, takes its tokens as props and imports
// only the CodeToken type, which is erased.
const highlighter = createHighlighterCoreSync({
  themes: [ECLIPSE_LIGHT],
  langs: [typescript, prisma, bash],
  engine: createJavaScriptRegexEngine(),
});

export type CodeLanguage = "typescript" | "prisma" | "bash";
export type CodeToken = { content: string; color?: string; italic: boolean };

/** The language for a snippet, from its file name. */
export function languageFor(file: string): CodeLanguage {
  if (file.endsWith(".prisma")) return "prisma";
  if (file.endsWith(".sh") || file === "Terminal") return "bash";
  return "typescript";
}

/**
 * Tokens per line, for a server component to render as spans. Returning
 * tokens (not HTML) keeps the markup ours and lets React escape the text.
 */
export function highlightLines(code: string, language: CodeLanguage): CodeToken[][] {
  return highlighter
    .codeToTokensBase(code, {
      lang: language,
      theme: ECLIPSE_LIGHT.name,
      // Shiki stops colouring a line after 500 ms by default. A busy build
      // can hit that on the first line, while the grammar compiles, and the
      // page then ships that line uncoloured. Snippets are short and come
      // from our own data, so there is nothing to guard against.
      tokenizeTimeLimit: 0,
    })
    .map((line) =>
      line.map((token) => ({
        content: token.content,
        color: token.color,
        // Shiki's FontStyle.Italic is bit 1.
        italic: ((token.fontStyle ?? 0) & 1) === 1,
      })),
    );
}
