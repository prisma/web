import { createHighlighterCoreSync, type ThemeRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import prisma from "shiki/langs/prisma.mjs";
import typescript from "shiki/langs/typescript.mjs";

type Palette = Record<
  "text" | "muted" | "keyword" | "literal" | "function" | "property" | "type",
  string
>;

/**
 * Eclipse's Code block palettes (eclipse.prisma.io/docs/components/code): pink
 * keywords, purple functions and properties, blue literals, green types, and
 * secondary grey for comments and punctuation. Eclipse highlights with
 * refractor; the site already ships shiki, so the same colours are set as
 * shiki themes here.
 */
// fixed-colour-begin: one palette for each theme
const LIGHT: Palette = {
  text: "#3a3b3c",
  muted: "#646567",
  keyword: "#bb2059",
  literal: "#145ac3",
  function: "#6d28bc",
  property: "#8141bc",
  type: "#14674c",
};
const DARK: Palette = {
  text: "#e4e4e3",
  muted: "#a5a5a6",
  keyword: "#ff84ac",
  literal: "#87c3ff",
  function: "#c49bff",
  property: "#cca3ff",
  type: "#73e7c2",
};
// fixed-colour-end

function eclipseTheme(type: "light" | "dark", palette: Palette): ThemeRegistration {
  return {
    name: `eclipse-${type}`,
    type,
    colors: { "editor.background": "transparent", "editor.foreground": palette.text },
    settings: [
      { settings: { foreground: palette.text } },
      {
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: palette.muted, fontStyle: "italic" },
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
        settings: { foreground: palette.keyword },
      },
      {
        scope: ["punctuation", "meta.brace", "keyword.operator"],
        settings: { foreground: palette.muted },
      },
      {
        scope: ["string", "constant.numeric", "constant.language", "constant.other"],
        settings: { foreground: palette.literal },
      },
      {
        scope: ["entity.name.function", "support.function"],
        settings: { foreground: palette.function },
      },
      {
        scope: [
          "variable.other.property",
          "variable.other.object.property",
          "meta.object-literal.key",
          "support.type.property-name",
          "variable.other.constant.property",
        ],
        settings: { foreground: palette.property },
      },
      {
        scope: [
          "entity.name.type",
          "entity.name.class",
          "support.type",
          "support.class",
          "entity.other.inherited-class",
        ],
        settings: { foreground: palette.type },
      },
    ],
  };
}

// Built once per server process, when the module loads. Import this module
// from server components only: a client component that imported
// highlightLines would put shiki and these grammars in the browser bundle.
// InstallTabs, a client component, takes its tokens as props and imports
// only the CodeToken type, which is erased.
const highlighter = createHighlighterCoreSync({
  themes: [eclipseTheme("light", LIGHT), eclipseTheme("dark", DARK)],
  langs: [typescript, prisma, bash],
  engine: createJavaScriptRegexEngine(),
});

export type CodeLanguage = "typescript" | "prisma" | "bash";
export type CodeToken = { content: string; light?: string; dark?: string; italic: boolean };

/** The language for a snippet, from its file name. */
export function languageFor(file: string): CodeLanguage {
  if (file.endsWith(".prisma")) return "prisma";
  if (file.endsWith(".sh") || file === ".env" || file === "Terminal") return "bash";
  return "typescript";
}

/**
 * Tokens per line, for a server component to render as spans. Returning
 * tokens (not HTML) keeps the markup ours and lets React escape the text.
 */
export function highlightLines(code: string, language: CodeLanguage): CodeToken[][] {
  return highlighter
    .codeToTokensWithThemes(code, {
      lang: language,
      themes: { light: "eclipse-light", dark: "eclipse-dark" },
      // Shiki stops colouring a line after 500 ms by default. A busy build
      // can hit that on the first line, while the grammar compiles, and the
      // page then ships that line uncoloured. Snippets are short and come
      // from our own data, so there is nothing to guard against.
      tokenizeTimeLimit: 0,
    })
    .map((line) =>
      line.map((token) => ({
        content: token.content,
        light: token.variants.light.color,
        dark: token.variants.dark.color,
        // Shiki's FontStyle.Italic is bit 1.
        italic: ((token.variants.light.fontStyle ?? 0) & 1) === 1,
      })),
    );
}
