export type Finding = { line: number; literal: string; use: string };

const PREFIX =
  "bg|text|border(?:-[trblxyse])?|from|via|to|(?:inset-)?ring(?:-offset)?|divide|decoration|fill|stroke|outline|placeholder|caret|accent";
const CLASS = new RegExp(
  `(?<![\\w-])(${PREFIX})-(?:(white|black)|(?:neutral|gray|zinc|slate|stone)-\\d+|[[(](?:var\\()?(?:--color-)?(?:white|black)\\)*\\]?)(?:/(?:\\[[\\d.]+\\]|\\d+))?(?![\\w-])`,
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
/** A CSS shadow layer with no blur: its third length is zero, or it has only two. */
const CSS_LINE =
  /(?:^|[:,\s])-?[\d.]+\w*\s+-?[\d.]+\w*\s+0(?:px)?(?![\d.])|[:,)]\s*(?:inset\s+)?-?[\d.]+\w*\s+-?[\d.]+\w*\s+[a-z#]/i;
/** What follows the property in a class that sets no colour: `text-sm`, `border-2`. */
const NO_COLOUR =
  /^(?:\[?[\d.]|[trblxyse](?:-\d|$)|(?:xs|sm|base|lg|none|cover|center|solid|dashed|dotted|double)$|blend-)/;
export const MARKER = "fixed-colour";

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
      ? "bg-primary with text-primary-foreground for a button, bg-terminal for a terminal, bg-contrast with text-background for a mark that stays pure black in light"
      : "bg-background for a section or page, bg-surface for a band, bg-card for a raised panel, bg-popover for a menu";
  }
  return `${property}-border, or ${property}-contrast with an opacity`;
}

const TOKENS = "a token (foreground, muted-foreground, border, muted, surface, card)";
const USE_FOR_VALUE = `${TOKENS}, or keep the value and add a dark: one`;
const USE_FOR_CSS = `var() with ${TOKENS}, or a custom property that a .dark rule in the same file sets again`;

/** A shadow with no blur is a line, so its colour has to follow the theme. */
function useForLine(literal: string) {
  const token = /black|\(\s*0\D+0\D+0\D|#000/.test(literal) ? "--contrast" : "--primary";
  return `color-mix(in_srgb,var(${token})_N%,transparent), where N is the opacity you have now`;
}

/** The class around a colour, as `hover:` and `bg`; null when it is not in a class. */
function classOf(text: string, index: number, literal: string) {
  const token = (/[^\s"'`]*$/.exec(text.slice(0, index))?.[0] ?? "") + literal;
  const [, variants = "", property] =
    /^((?:[^[\]]|\[[^\]]*\])*:)?([a-z-]+?)(?:-[trblxyse])?-(?:[[(]|white|black|\w+-\d)/.exec(
      token,
    ) ?? [];
  return property ? { variants, property } : null;
}

/** Whether the colour is itself for dark, or its string sets the same property and state for dark. */
function hasDarkPartner(text: string, index: number, literal: string) {
  const found = classOf(text, index, literal);
  if (!found) return false;
  if (found.variants.includes("dark:")) return true;
  const string = `${/[^"'`]*$/.exec(text.slice(0, index))?.[0]}${/^[^"'`]*/.exec(text.slice(index))?.[0]}`;
  const start = `${found.variants}${found.property}-`;
  return string
    .split(/\s+/)
    .filter((token) => token.includes("dark:"))
    .map((token) => token.replace("dark:", ""))
    .some((token) => token.startsWith(start) && !NO_COLOUR.test(token.slice(start.length)));
}

/** Comments become spaces, so what is left keeps its line numbers. */
function withoutComments(source: string) {
  return source.replace(/\/\*[\s\S]*?\*\/|(?<![:"'`\w])\/\/.*$/gm, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );
}

/**
 * Lines a `fixed-colour: reason` comment covers: its own and the first line of
 * code after it, or everything between `fixed-colour-begin: reason` and
 * `fixed-colour-end`. A marker without a reason or an end is a finding.
 */
function markedLines(source: string, code: string[]) {
  const lines = new Set<number>();
  const problems: Finding[] = [];
  let open = -1;
  source.split("\n").forEach((text, index) => {
    const marker = new RegExp(`${MARKER}(-begin|-end)?(:\\s*\\w)?`).exec(text);
    if (marker?.[1] === "-begin") open = index;
    if (marker || open >= 0) lines.add(index);
    if (!marker) return;
    if (marker[1] === "-end") {
      open = -1;
      return;
    }
    if (!marker[2]) {
      problems.push({ line: index + 1, literal: marker[0], use: `${marker[0]}: and the reason` });
    }
    if (marker[1] || code[index].replace(/[{}\s]/g, "")) return;
    let next = index + 1;
    while (next < code.length && !code[next].replace(/[{}\s]/g, "")) next++;
    lines.add(next);
  });
  if (open >= 0) {
    problems.push({
      line: open + 1,
      literal: `${MARKER}-begin`,
      use: `a ${MARKER}-end comment after the block`,
    });
  }
  return { lines, problems };
}

/**
 * CSS lines that need no token: `.dark` rules, custom properties that a `.dark`
 * rule sets again, soft shadows and masks.
 */
function exemptCssLines(code: string) {
  const exempt = new Set<number>();
  const custom: { name: string; first: number; last: number }[] = [];
  const setInDark = new Set<string>();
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
      const name = /^\s*(--[\w-]+)/.exec(statement)?.[1];
      if (name && dark) setInDark.add(name);
      if (name && !dark) custom.push({ name, first, last: line });
      const soft = /^\s*box-shadow/.test(statement) && !CSS_LINE.test(statement);
      if (dark || soft || /^\s*(?:(?:-webkit-)?mask|filter|scrollbar)/.test(statement)) {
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
  for (const { name, first, last } of custom) {
    if (setInDark.has(name)) for (let l = first; l <= last; l++) exempt.add(l);
  }
  return exempt;
}

/** Hard-coded white, black and grey in one file that no dark value or marker accounts for. */
export function findHardCodedColours(path: string, source: string): Finding[] {
  const clean = withoutComments(source);
  const code = clean.split("\n");
  const marked = markedLines(source, code);
  const css = path.endsWith(".css");
  const exempt = css ? exemptCssLines(clean) : new Set<number>();
  const useForValue = css ? USE_FOR_CSS : USE_FOR_VALUE;
  const findings: Finding[] = [...marked.problems];

  code.forEach((raw, index) => {
    if (marked.lines.has(index) || exempt.has(index)) return;
    const text = raw.replace(SHADOW, "");

    for (const match of text.matchAll(CLASS)) {
      const [literal, property] = match;
      if (hasDarkPartner(text, match.index, literal)) continue;
      findings.push({ line: index + 1, literal, use: useForClass(property, literal) });
    }
    if (!/dark:(?:[\w-]+:)*shadow-/.test(raw)) {
      for (const literal of lineShadows(raw)) {
        findings.push({ line: index + 1, literal, use: useForLine(literal) });
      }
    }
    if (!/mask/i.test(text)) {
      const patterns = css ? [CSS_WORD] : WORDS;
      const starts = new Set<number>();
      const named = text.replace(/url\([^)]*\)/g, "");
      for (const match of patterns.flatMap((pattern) => [...named.matchAll(pattern)])) {
        const at = match.index + match[0].length - match[1].length;
        if (starts.has(at)) continue;
        starts.add(at);
        findings.push({ line: index + 1, literal: match[1], use: useForValue });
      }
    }
    for (const match of text.matchAll(VALUE)) {
      const [literal] = match;
      if (!isGrey(literal) || /mask/i.test(text)) continue;
      if (/[,/][\s_]*0[\s_]*\)$/.test(literal)) continue;
      // `#000` against `transparent` is an alpha mask, not a colour.
      if (/^#000(?:000)?$/.test(literal) && /gradient\([^"`]*transparent/.test(text)) continue;
      if (hasDarkPartner(text, match.index, literal)) continue;
      findings.push({ line: index + 1, literal, use: useForValue });
    }
  });
  return findings;
}

/** `text-white` in the same class string as a background that turns light in dark. */
export function findUnreadablePairs(source: string): Finding[] {
  const code = withoutComments(source).split("\n");
  const marked = markedLines(source, code).lines;
  return code.flatMap((text, index) =>
    (marked.has(index) ? [] : (text.match(/"[^"]*"|`[^`]*`|'[^']*'/g) ?? []))
      .filter(
        (string) =>
          INVERTS.test(string) &&
          /(?<![\w:-])text-white(?![\w-])/.test(string) &&
          !/dark:(?:text|bg)-/.test(string),
      )
      .map(() => ({
        line: index + 1,
        literal: "text-white",
        use: "text-background on bg-foreground or bg-contrast, text-primary-foreground on bg-primary",
      })),
  );
}
