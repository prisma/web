import { Children, type ReactElement, type ReactNode, isValidElement } from "react";

/**
 * Compact strings for the two kinds of markup the reference pages repeat
 * thousands of times: highlighted code tokens and inline code.
 *
 * Next.js sends a page twice: as HTML, and as the data React hydrates from. In
 * that data every element costs about 50 bytes before its text
 * (`["$","code",null,{"children":"where"}]`), and the longest pages have up to
 * 10,000 of them. Handing the same markup to a small client component
 * (`components/packed-markup.tsx`) as one string sends the text once and a few
 * bytes per element. The rendered HTML is identical.
 *
 * Anything the format cannot express is left as it was, never approximated.
 */
export const MARK = "¦";

export interface PackedLines {
  /** Comma-separated class names; the code refers to them by letter. */
  classes: string;
  /**
   * One line per code line: the letter of the line's class, then for each token
   * `MARK`, the letter of its class (or `-` for text outside a token) and its text.
   */
  code: string;
}

export const NO_CLASS = "-";
const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function classIndex(letter: string): number {
  return LETTERS.indexOf(letter);
}

type Props = Record<string, unknown> & { children?: ReactNode };

/** The element's props if it is a `tag` with no attribute outside `allowed`. */
function plainProps(node: ReactNode, tag: string, allowed: string[]): Props | null {
  if (!isValidElement<Props>(node) || node.type !== tag) return null;
  return Object.keys(node.props).every((name) => name === "children" || allowed.includes(name))
    ? node.props
    : null;
}

function asList(children: ReactNode): ReactNode[] {
  if (children === undefined || children === null) return [];
  return Array.isArray(children) ? children : [children];
}

/** Packs the lines of a highlighted code block, or returns null to keep them as they are. */
export function packLines(children: ReactNode): PackedLines | null {
  const classes: string[] = [];
  const letter = (className: unknown): string | null => {
    if (typeof className !== "string" || !className || className.includes(",")) return null;
    let index = classes.indexOf(className);
    if (index === -1) index = classes.push(className) - 1;
    return LETTERS[index] ?? null;
  };
  const isPlainText = (node: ReactNode): node is string =>
    typeof node === "string" && node !== "" && !node.includes(MARK) && !/[\r\n]/.test(node);

  const lines: string[] = [];
  const nodes = asList(children);
  for (const [index, node] of nodes.entries()) {
    // Lines and the newlines between them must alternate exactly.
    if (index % 2 === 1) {
      if (node !== "\n") return null;
      continue;
    }
    const line = plainProps(node, "span", ["className"]);
    const lineClass = letter(line?.className);
    if (!line || !lineClass) return null;

    let packed = lineClass;
    let previousWasText = false;
    for (const token of asList(line.children)) {
      if (isPlainText(token)) {
        // React separates adjacent text nodes with a comment; keep that case as it is.
        if (previousWasText) return null;
        packed += MARK + NO_CLASS + token;
        previousWasText = true;
        continue;
      }
      const span = plainProps(token, "span", ["className"]);
      const tokenClass = letter(span?.className);
      if (!span || !tokenClass || !isPlainText(span.children)) return null;
      packed += MARK + tokenClass + span.children;
      previousWasText = false;
    }
    lines.push(packed);
  }
  if (lines.length === 0 || nodes.length % 2 === 0) return null;
  return { classes: classes.join(","), code: lines.join("\n") };
}

export type InlineRun = { packed: string } | { node: ReactNode };

/**
 * Splits inline content into runs of text and inline code, packed as one string
 * in which `MARK` opens and closes each `<code>`, and everything else, as it was.
 * Returns null when there is nothing to gain.
 */
export function packInline(children: ReactNode): InlineRun[] | null {
  const runs: InlineRun[] = [];
  let packedAny = false;
  let run: ReactNode[] = [];
  let packed = "";
  let codes = 0;

  const flush = () => {
    // A client component reference costs about as much as one `<code>` element.
    if (codes > 1) {
      runs.push({ packed });
      packedAny = true;
    } else {
      runs.push(...run.map((node) => ({ node })));
    }
    run = [];
    packed = "";
    codes = 0;
  };

  for (const node of asList(children)) {
    const code = plainProps(node, "code", [])?.children;
    const previousIsText = typeof run.at(-1) === "string";
    if (typeof node === "string" && !node.includes(MARK) && !previousIsText) {
      packed += node;
    } else if (typeof code === "string" && code !== "" && !code.includes(MARK)) {
      packed += MARK + code + MARK;
      codes++;
    } else {
      flush();
      runs.push({ node });
      continue;
    }
    run.push(node);
  }
  flush();
  return packedAny ? runs : null;
}

/** The single `<code>` of a highlighted block, or null when the block has another shape. */
export function onlyCodeElement(children: ReactNode): ReactElement<Props> | null {
  const nodes = Children.count(children) === 1 ? asList(children) : [];
  const [node] = nodes;
  return isValidElement<Props>(node) && node.type === "code" ? node : null;
}
