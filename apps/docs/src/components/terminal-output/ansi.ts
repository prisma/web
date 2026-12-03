export type AnsiColor =
  | "default"
  | "grey"
  | "red"
  | "cyan"
  | "yellow"
  | "blue"
  | "magenta"
  | "green";

export interface AnsiStyle {
  readonly color: AnsiColor;
  readonly dim: boolean;
  readonly bold: boolean;
}

export interface AnsiSegment {
  readonly text: string;
  readonly style: AnsiStyle;
}

const ESCAPE = "\u001b";
const SGR = new RegExp(`${ESCAPE}\\[([0-9;]*)m`, "g");

const PLAIN: AnsiStyle = { color: "default", dim: false, bold: false };

/** White is the terminal's own text colour, so it renders as the page's. */
const FOREGROUND: Readonly<Record<number, AnsiColor>> = {
  30: "default",
  31: "red",
  32: "green",
  33: "yellow",
  34: "blue",
  35: "magenta",
  36: "cyan",
  37: "default",
  90: "grey",
  91: "red",
  92: "green",
  93: "yellow",
  94: "blue",
  95: "magenta",
  96: "cyan",
  97: "default",
};

function applyCode(style: AnsiStyle, code: number): AnsiStyle {
  if (code === 0) return PLAIN;
  if (code === 1) return { ...style, bold: true };
  if (code === 2) return { ...style, dim: true };
  if (code === 22) return { ...style, bold: false, dim: false };
  if (code === 39) return { ...style, color: "default" };
  const color = FOREGROUND[code];
  return color ? { ...style, color } : style;
}

/** 38 and 48 (extended foreground and background colours) take parameters: `5;n` or `2;r;g;b`. They are skipped. */
function applyCodes(style: AnsiStyle, codes: number[]): AnsiStyle {
  let result = style;
  for (let index = 0; index < codes.length; index++) {
    const code = codes[index];
    if (code === 38 || code === 48) {
      index += codes[index + 1] === 5 ? 2 : codes[index + 1] === 2 ? 4 : 0;
      continue;
    }
    result = applyCode(result, code);
  }
  return result;
}

export function stripAnsi(text: string): string {
  return text.replace(SGR, "");
}

/** Splits ANSI-coloured output into lines of styled runs. Codes other than colour, bold and dim are dropped. */
export function parseAnsi(text: string): AnsiSegment[][] {
  let style = PLAIN;
  return text.split("\n").map((line) => {
    const segments: AnsiSegment[] = [];
    let last = 0;
    for (const match of line.matchAll(SGR)) {
      if (match.index > last) segments.push({ text: line.slice(last, match.index), style });
      style = applyCodes(style, match[1] === "" ? [0] : match[1].split(";").map(Number));
      last = match.index + match[0].length;
    }
    if (last < line.length) segments.push({ text: line.slice(last), style });
    return segments;
  });
}
