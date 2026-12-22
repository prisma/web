export type Finding = { line: number; literal: string; use: string };

const PREFIX =
  "bg|text|border(?:-[trblxyse])?|from|via|to|ring|divide|decoration|fill|stroke|outline|placeholder|caret|accent";
const CLASS = new RegExp(
  `(?<![\\w-])(${PREFIX})-(?:(white|black)|(?:neutral|gray|zinc|slate|stone)-\\d+)(?:/(?:\\[[\\d.]+\\]|\\d+))?(?![\\w-])`,
  "g",
);
const VALUE =
  /#[0-9a-f]{3,8}\b|rgba?\([\s_]*\d+[\s,_]+\d+[\s,_]+\d+[^)]*\)|oklch\([\s_]*[\d.]+%?[\s_]+0(?:\.0+)?%?[\s_]+[^)]*\)|hsla?\([^,\s_)]+[\s,_]+0(?:\.0+)?%[^)]*\)/gi;
const WORD = "(?<![\\w.#-])(white|black)(?![\\w-])";
const COLOUR_PROPERTY =
  "(?:color|fill|stroke|background|border|outline|caret|accent|stop|flood)[\\w-]*";
// The start of a choice: `dark ? "red" : `, `props.color ?? `
const CHOICE = "(?:[^,;{}]*? \\?{1,2} [^,;{}]*?)?";
const WORDS = [
  // <path fill="white">, style={{ color: "black" }}, background: `linear-gradient(white, ...)`
  new RegExp(
    `(?<![\\w-])${COLOUR_PROPERTY}\\s*[=:]\\s*\\{?${CHOICE}\\s*["'\`][^"'\`]*?${WORD}`,
    "gi",
  ),
  new RegExp(`color-mix\\([^"'\`]*?${WORD}`, "gi"),
];
const CSS_WORD = new RegExp(`:[^;{}]*?${WORD}(?=[^{]*$|[^{]*[;}])`, "gi");
const SHADOW = /(?:drop-)?shadow-\[(?:[^[\]]|\[[^\]]*\])*\]|drop-shadow\([^)]*\)+/g;
const INVERTS = /(?<![\w:-])bg-(?:foreground|primary|contrast)(?![\w-])(?!\/)/;
export const MARKER = "theme-literal";

function isGrey(value: string) {
  let channels: number[];
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    const digits = hex.length < 6 ? [...hex].map((c) => c + c) : (hex.match(/../g) ?? []);
    channels = digits.slice(0, 3).map((pair) => Number.parseInt(pair, 16));
  } else if (!/^rgb/i.test(value)) {
    return true; // The pattern only matches oklch and hsl without any colour.
  } else {
    channels = (value.match(/\d+/g) ?? []).slice(0, 3).map(Number);
  }
  return Math.max(...channels) - Math.min(...channels) <= 6;
}

/** A shadow with no blur is a line. Black, it disappears on a dark page. */
function lineShadows(text: string) {
  return (text.match(SHADOW) ?? [])
    .filter((shadow) => shadow.startsWith("shadow-["))
    .flatMap((shadow) => shadow.slice("shadow-[".length, -1).split(/,(?![^(]*\))/))
    .filter((layer) => {
      const [, , blur = "0"] = layer
        .replace(/[a-z-]+\(.*\)/i, "")
        .split("_")
        .filter((part) => /^-?[\d.]+[a-z]*$/.test(part));
      const colour = layer.match(VALUE)?.[0];
      const grey = colour ? isGrey(colour) : /_(?:white|black)$/.test(layer);
      return Number.parseFloat(blur) === 0 && grey;
    });
}

function useForClass(property: string, literal: string) {
  if (literal.includes("black/")) {
    const token = `${property}-contrast with the same opacity`;
    return property === "bg"
      ? `${token} for a tint; keep black for a scrim or a shadow, and mark it`
      : token;
  }
  if (property === "text") {
    return literal.includes("white")
      ? "text-background or text-primary-foreground on a surface that inverts, text-terminal-foreground on bg-terminal"
      : "text-foreground, text-muted-foreground or text-contrast";
  }
  if (/^(from|via|to)$/.test(property)) {
    return `${property}-background, or ${property}-card inside a card`;
  }
  if (property === "bg") {
    return literal.includes("black")
      ? "bg-primary with text-primary-foreground for a button, bg-terminal for a terminal"
      : "bg-background for a section or page, bg-surface for a band, bg-card for a raised panel, bg-popover for a menu";
  }
  return `${property}-border, or ${property}-contrast with an opacity`;
}

const USE_FOR_VALUE =
  "a token (foreground, muted-foreground, border, muted, surface, card), or keep the value and add a dark: one";

const USE_FOR_LINE =
  "color-mix(in_srgb,var(--primary)_8%,transparent) with the same opacity, because a shadow with no blur is a line";

/** Comments become spaces, so what is left keeps its line numbers. */
function withoutComments(source: string) {
  return source.replace(/\/\*[\s\S]*?\*\/|(?<![:"'`\w])\/\/.*$/gm, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );
}

/**
 * Lines a `theme-literal` comment covers: its own and the first line of code
 * after it, or everything between `theme-literal-begin` and `theme-literal-end`.
 */
function markedLines(source: string, code: string[]) {
  const marked = new Set<number>();
  let block = false;
  source.split("\n").forEach((text, index) => {
    if (text.includes(`${MARKER}-begin`)) block = true;
    if (block) marked.add(index);
    if (text.includes(`${MARKER}-end`)) block = false;
    if (block || !text.includes(MARKER)) return;
    marked.add(index);
    if (code[index].replace(/[{}\s]/g, "")) return;
    let next = index + 1;
    while (next < code.length && !code[next].replace(/[{}\s]/g, "")) next++;
    marked.add(next);
  });
  return marked;
}

/** CSS lines that set colours for one theme on purpose: `.dark` rules, custom properties, shadows and masks. */
function exemptCssLines(code: string) {
  const exempt = new Set<number>();
  let line = 0;
  let dark = 0;
  let depth = 0;
  let statement = "";
  let first = 0;
  for (const char of code) {
    if (char === "\n") line++;
    if (!statement.trim()) first = line;
    if (char === "{") {
      depth++;
      if (!dark && /\.dark\b/.test(statement)) dark = depth;
      statement = "";
    } else if (char === "}" || char === ";") {
      if (dark || /^\s*(?:--|box-shadow|(?:-webkit-)?mask|filter|scrollbar)/.test(statement)) {
        for (let l = first; l <= line; l++) exempt.add(l);
      }
      statement = "";
      if (char === "}") {
        if (dark === depth) dark = 0;
        depth--;
      }
    } else {
      statement += char;
    }
  }
  return exempt;
}

/** Hard-coded white, black and grey in one file that no dark value or marker accounts for. */
export function findHardCodedColours(path: string, source: string): Finding[] {
  const clean = withoutComments(source);
  const code = clean.split("\n");
  const marked = markedLines(source, code);
  const exempt = path.endsWith(".css") ? exemptCssLines(clean) : new Set<number>();
  const findings: Finding[] = [];

  code.forEach((raw, index) => {
    if (marked.has(index) || exempt.has(index)) return;
    const text = raw.replace(SHADOW, "");
    const hasDark = (property: string) =>
      new RegExp(`dark:(?:[\\w-]+:)*${property.replace(/-[trblxyse]$/, "")}-`).test(text);

    for (const match of text.matchAll(CLASS)) {
      const [literal, property] = match;
      const inDark = /dark:(?:[\w-]+:)*$/.test(text.slice(0, match.index));
      if (inDark || hasDark(property)) continue;
      findings.push({ line: index + 1, literal, use: useForClass(property, literal) });
    }
    if (!/dark:(?:[\w-]+:)*shadow-/.test(raw)) {
      for (const literal of lineShadows(raw)) {
        findings.push({ line: index + 1, literal, use: USE_FOR_LINE });
      }
    }
    if (!/mask/i.test(text)) {
      const patterns = path.endsWith(".css") ? [CSS_WORD] : WORDS;
      const starts = new Set<number>();
      const named = text.replace(/url\([^)]*\)/g, "");
      for (const match of patterns.flatMap((pattern) => [...named.matchAll(pattern)])) {
        const at = match.index + match[0].length - match[1].length;
        if (starts.has(at)) continue;
        starts.add(at);
        findings.push({ line: index + 1, literal: match[1], use: USE_FOR_VALUE });
      }
    }
    for (const match of text.matchAll(VALUE)) {
      const [literal] = match;
      const before = text.slice(0, match.index);
      if (!isGrey(literal) || /mask/i.test(text)) continue;
      if (/[,/][\s_]*0[\s_]*\)$/.test(literal)) continue;
      // `#000` against `transparent` is an alpha mask, not a colour.
      if (/^#000(?:000)?$/.test(literal) && /gradient\([^"`]*transparent/.test(text)) continue;
      const property = /([a-z]+)-\[[^\]]*$/.exec(before)?.[1];
      if (property && (hasDark(property) || /dark:(?:[\w-]+:)*[a-z]+-\[[^\]]*$/.test(before))) {
        continue;
      }
      findings.push({ line: index + 1, literal, use: USE_FOR_VALUE });
    }
  });
  return findings;
}

/** `text-white` in the same class string as a background that turns light in dark. */
export function findUnreadablePairs(source: string): Finding[] {
  return withoutComments(source)
    .split("\n")
    .flatMap((text, index) =>
      (text.match(/"[^"]*"|`[^`]*`|'[^']*'/g) ?? [])
        .filter(
          (string) =>
            INVERTS.test(string) &&
            /(?<![\w:-])text-white(?![\w-])/.test(string) &&
            !string.includes("dark:text-"),
        )
        .map(() => ({
          line: index + 1,
          literal: "text-white",
          use: "text-background on bg-foreground or bg-contrast, text-primary-foreground on bg-primary",
        })),
    );
}
