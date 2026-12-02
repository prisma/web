/**
 * The colours the `prisma` CLI paints its human output with, applied to the
 * plain text of that output.
 *
 * The rules are read from the CLI's source: the engine's block renderers and
 * tones (`prisma-cli`, `packages/cli-engine/src/execution/rendering.ts` and
 * `palette.ts`), the ORM commands' presentations (`orm`,
 * `packages/1-framework/3-tooling/cli/src/orm/`), and the migration drawings
 * (`.../cli/src/utils/formatters/`). `terminal-colors.test.ts` holds the result
 * against real captures, character by character.
 */

export type TerminalColor =
  | "white"
  | "red"
  | "bright-red"
  | "green"
  | "bright-green"
  | "yellow"
  | "blue"
  | "bright-blue"
  | "magenta"
  | "cyan";

export interface TerminalStyle {
  readonly color?: TerminalColor;
  readonly bold?: boolean;
  readonly dim?: boolean;
}

export interface TerminalRun {
  readonly text: string;
  readonly style: TerminalStyle;
}

export type TerminalLine = readonly TerminalRun[];

const PLAIN: TerminalStyle = {};
const DIM: TerminalStyle = { dim: true };
const BOLD: TerminalStyle = { bold: true };

/** The engine's tones (`palette.ts`, `TONE_VERB`). */
const TONE = {
  ok: { color: "bright-green" },
  warn: { color: "yellow" },
  error: { color: "bright-red" },
  info: { color: "blue" },
  heading: { color: "cyan" },
  identifier: { color: "cyan" },
  ref: { color: "green" },
  link: { color: "blue" },
  emphasis: BOLD,
  muted: DIM,
  structure: DIM,
  highlight: { color: "bright-green" },
} as const satisfies Record<string, TerminalStyle>;

/** The migration graph's lane rotation (`migration-graph-palette.ts`). */
const LANES: readonly TerminalColor[] = ["white", "cyan", "yellow", "bright-blue", "magenta", "green"];

const STATUS_TONE: Readonly<Record<string, TerminalStyle>> = {
  "✔": TONE.ok,
  "✘": TONE.error,
  "⚠": TONE.warn,
  ℹ: TONE.info,
};

/** Step labels the ORM reports as progress events, which the engine prints unpainted. */
const STEP_LABELS = new Set([
  "Connecting to database...",
  "Emitting contract...",
  "Introspecting database schema",
  "Introspecting database schema...",
  "Planning migration",
  "Resolving contract source...",
  "Signing database",
  "Verifying contract signature...",
  "Verifying contract spaces",
  "Verifying database marker...",
  "Verifying database schema...",
  "Initialising database across spaces",
  "Updating database across spaces",
  "Running migration plan across spaces",
  "Emit the contract",
]);
const STEP_PATTERN = /^(?:(?:npm|pnpm|yarn|bun|deno) (?:add|install|remove)\b|Seed contract space )/;

/** Info summaries the ORM gives the muted tone. */
const MUTED_INFO = /^(?:DDL preview|Operation preview|No operations\.|This is a dry run\. No changes were applied\.|Left ref ".*" untouched \(--no-advance-ref\))$/;

const HASH = /^[0-9a-f]{64}$/;
const COMMAND = /^(?:prisma|npx|npm|pnpm|yarn|bun|bunx|deno|node) /;
const URL = /^https?:\/\//;
const GUTTER = "│─╭╮╯╰↑↓○⟲◂ ";
const CORNERS = "╭╮╯╰";
const EDGE_GLYPHS = /[↑↓⟲◂]/;

const run = (text: string, style: TerminalStyle = PLAIN): TerminalRun => ({ text, style });

function splitHashes(text: string, style: TerminalStyle): TerminalRun[] {
  return text
    .split(/([0-9a-f]{64})/)
    .filter((part) => part !== "")
    .map((part) => run(part, HASH.test(part) ? TONE.identifier : style));
}

/** A tree node or summary that names a hash, with the muted asides `db sign` and `Advanced ref` print. */
function hashLabel(text: string, style: TerminalStyle): TerminalRun[] {
  const aside = /( \(was )([0-9a-f]{64})(\))$| \(no (?:marker|contract signature) before\)$/.exec(text);
  if (!aside) return splitHashes(text, style);
  const head = splitHashes(text.slice(0, aside.index), style);
  if (aside[2] === undefined) return [...head, run(aside[0], DIM)];
  return [...head, run(aside[1], DIM), run(aside[2], TONE.identifier), run(aside[3], DIM)];
}

/** A node or summary whose whole label takes its status's tone (`treeLabel` in `rendering.ts`). */
function statusNode(glyph: string, label: string): TerminalRun[] {
  const tone = STATUS_TONE[glyph];
  return [run(glyph, tone), run(" "), ...hashLabel(label, tone)];
}

const SIGN_NODE = /^[\w-]+: (?:signed |unchanged, already signed with |not signed)/;

function summaryText(text: string): TerminalRun[] {
  const advanced = /^((?:Advanced|Would advance) ref "[^"]+" → )([0-9a-f]{64}.*)$/.exec(text);
  if (advanced) return [run(advanced[1]), ...hashLabel(advanced[2], PLAIN)];
  const setRef = /^((?:Set|Deleted) ref ")([^"]+)("(?: → )?)([0-9a-f]{64})?$/.exec(text);
  if (setRef) {
    return [
      run(setRef[1]),
      run(setRef[2], TONE.ref),
      run(setRef[3]),
      ...(setRef[4] ? [run(setRef[4], TONE.identifier)] : []),
    ];
  }
  const path = /^(Contract written to |Formatted )(.+)$/.exec(text);
  if (path) return [run(path[1]), run(path[2], TONE.identifier)];
  if (/^\d{8}T\d{4}_\S+$/.test(text)) return [run(text, TONE.emphasis)];
  return [run(text)];
}

function summary(glyph: string, text: string): TerminalRun[] {
  if (SIGN_NODE.test(text)) return statusNode(glyph, text);
  const tone = glyph === "ℹ" && MUTED_INFO.test(text) ? TONE.muted : STATUS_TONE[glyph];
  return [run(glyph, tone), run(" "), ...summaryText(text)];
}

/** `renderNextAction`: the arrow, then a command or URL target after the label. */
function nextAction(label: string): TerminalRun[] {
  const arrow = [run("→", TONE.heading), run(" ")];
  let at = label.indexOf(": ");
  while (at !== -1) {
    const target = label.slice(at + 2);
    if (COMMAND.test(target) || URL.test(target)) {
      return [
        ...arrow,
        run(label.slice(0, at + 2)),
        run(target, URL.test(target) ? TONE.link : TONE.identifier),
      ];
    }
    at = label.indexOf(": ", at + 2);
  }
  return [...arrow, run(label, COMMAND.test(label) ? TONE.identifier : PLAIN)];
}

function fieldValue(label: string, value: string, verify: boolean): TerminalStyle {
  if (HASH.test(value)) return verify ? PLAIN : TONE.identifier;
  if (value === "(baseline)" || label === "created:") return TONE.muted;
  return PLAIN;
}

const RAIL_FIELD = /^(│)(  )([^\s:][^:]*?:)( *)(  )(\S.*)$/;
const FIELD = /^([A-Za-z][\w .-]*?:)( *)(  )(\S.*)$/;

function field(line: string, verify: boolean): TerminalRun[] | undefined {
  const rail = RAIL_FIELD.exec(line);
  if (rail) {
    const [, bar, gap, label, pad, sep, value] = rail;
    return [
      run(bar, TONE.structure),
      run(gap),
      run(label + pad, TONE.heading),
      run(sep),
      run(value, fieldValue(label, value, verify)),
    ];
  }
  const plain = FIELD.exec(line);
  if (!plain) return undefined;
  const [, label, pad, sep, value] = plain;
  return [run(label + pad, TONE.heading), run(sep), run(value, fieldValue(label, value, verify))];
}

const TREE = /^((?:│  | {3})*)(├─|└─) (.*)$/;

function treePrefix(prefix: string): TerminalRun[] {
  const runs: TerminalRun[] = [];
  for (let at = 0; at < prefix.length; at += 3) {
    const piece = prefix.slice(at, at + 3);
    if (piece.startsWith("│")) runs.push(run("│", TONE.structure), run("  "));
    else runs.push(run(piece));
  }
  return runs;
}

type RootKind = "plain" | "heading" | "files";

function rootKind(label: string): RootKind {
  if (label === "App space" || label.startsWith("Extension space: ")) return "heading";
  if (/^(?:written|installed|renamed|removed\b.*)$/.test(label)) return "files";
  return "plain";
}

function treeChild(label: string, kind: RootKind): TerminalRun[] {
  if (kind === "files") return [run(label, TONE.identifier)];
  const status = /^([✔✘⚠ℹ]) (.*)$/.exec(label);
  if (status) return statusNode(status[1], status[2]);
  const signed = /^(marker |signed with contract )([0-9a-f]{64})$/.exec(label);
  if (signed) return [run(signed[1], TONE.muted), run(signed[2], TONE.identifier)];
  if (label === "(no operations)") return [run(label, TONE.muted)];
  return [run(label)];
}

const TABLE_CELL = /^[A-Z][a-z]*(?: [a-z]+)*$/;

function tableColumns(line: string, next: string | undefined): number[] | undefined {
  if (next === undefined || next.trim() === "" || line.startsWith(" ")) return undefined;
  const cells = line.split(/ {2,}/);
  if (cells.length < 2 || !cells.every((cell) => TABLE_CELL.test(cell))) return undefined;
  const starts: number[] = [];
  let from = 0;
  for (const cell of cells) {
    const at = line.indexOf(cell, from);
    starts.push(at);
    from = at + cell.length;
  }
  return starts;
}

function tableCells(line: string, starts: readonly number[]): string[] {
  return starts.map((start, index) =>
    index === starts.length - 1 ? line.slice(start) : line.slice(start, starts[index + 1] - 2),
  );
}

/** `migration log`'s change column: the styler's `∅`/hash `→` hash, padding carried by the last span. */
function changeCell(cell: string): TerminalRun[] {
  const change = /^(∅|[0-9a-f]+) → (∅|[0-9a-f]+)(\s*)$/.exec(cell);
  if (!change) return [run(cell)];
  const hash = (text: string) => (text === "∅" ? TONE.structure : TONE.identifier);
  return [
    run(change[1], hash(change[1])),
    run(" "),
    run("→", TONE.structure),
    run(" "),
    run(change[2] + change[3], hash(change[2])),
  ];
}

function tableRow(cells: readonly string[], header: string): TerminalRun[] {
  const styled = cells.map((cell, index): TerminalRun[] => {
    if (header === "Applied at|Migration|Change|Ops") {
      if (index === 1) return [run(cell, TONE.emphasis)];
      if (index === 2) return changeCell(cell);
    }
    if (header === "Ref|Contract") return [run(cell, index === 0 ? TONE.ref : TONE.identifier)];
    return [run(cell)];
  });
  return styled.flatMap((runs, index) => (index === 0 ? runs : [run("  "), ...runs]));
}

interface GraphRow {
  readonly gutter: string;
  readonly gap: string;
  readonly label: string;
  readonly kind: "node" | "edge" | "connector";
  readonly lane: number;
  readonly hashes: readonly string[];
  readonly onPath: boolean;
}

function parseGraphRow(line: string): Omit<GraphRow, "onPath"> | undefined {
  let end = 0;
  while (end < line.length && GUTTER.includes(line[end])) end++;
  const gutter = line.slice(0, end).trimEnd();
  const gap = line.slice(gutter.length, end);
  const label = line.slice(end);
  if (!/[│─╭╮╯╰↑↓○⟲◂]/.test(gutter)) return undefined;
  const edgeAt = gutter.search(EDGE_GLYPHS);
  const nodeAt = gutter.indexOf("○");
  if (edgeAt !== -1) {
    const hashes = /^\S+ +(∅|[0-9a-f]+) → (∅|[0-9a-f]+)/.exec(label);
    return {
      gutter,
      gap,
      label,
      kind: "edge",
      lane: Math.floor(edgeAt / 2),
      hashes: hashes ? [hashes[1], hashes[2]] : [],
    };
  }
  if (nodeAt !== -1) {
    return { gutter, gap, label, kind: "node", lane: Math.floor(nodeAt / 2), hashes: [label.split(" ")[0]] };
  }
  return label === "" ? { gutter, gap, label, kind: "connector", lane: 0, hashes: [] } : undefined;
}

/** A gutter cell's lane: its column's, except a horizontal run, which belongs to the corner it reaches. */
function cellLane(gutter: string, col: number): number {
  if (gutter[col] === "─") {
    for (const step of [1, -1]) {
      for (let at = col + step; at >= 0 && at < gutter.length; at += step) {
        if (CORNERS.includes(gutter[at])) return Math.floor(at / 2);
        if (gutter[at] !== "─") break;
      }
    }
  }
  return Math.floor(col / 2);
}

interface GraphView {
  readonly highlight: boolean;
  /** Per lane, the first and last row index of the highlighted route in it. */
  readonly onPathRange: ReadonlyMap<number, readonly [number, number]>;
}

function gutterRuns(row: GraphRow, index: number, view: GraphView): TerminalRun[] {
  const runs: TerminalRun[] = [];
  for (let col = 0; col < row.gutter.length; col++) {
    const char = row.gutter[col];
    if (char === " ") {
      runs.push(run(char));
      continue;
    }
    const lane = cellLane(row.gutter, col);
    if (!view.highlight) {
      runs.push(run(char, { color: LANES[lane % LANES.length] }));
      continue;
    }
    const range = view.onPathRange.get(lane);
    const onPath = range !== undefined && index >= range[0] && index <= range[1];
    runs.push(run(char, onPath ? TONE.highlight : TONE.muted));
  }
  return runs;
}

function overlayRuns(text: string): TerminalRun[] {
  const runs: TerminalRun[] = [];
  for (const part of text.split(/(@\S+|\([^)]*\))/)) {
    if (part === "") continue;
    if (part.startsWith("@")) {
      const name = part.slice(1);
      runs.push(run("@", TONE.ref), run(name, name === "contract" ? TONE.emphasis : TONE.ref));
    } else if (part.startsWith("(")) {
      runs.push(run(part, TONE.ref));
    } else {
      runs.push(run(part));
    }
  }
  return runs;
}

function nodeLabel(label: string, dimmed: boolean): TerminalRun[] {
  const match = /^(\S+)(.*)$/.exec(label);
  if (!match) return [run(label)];
  const hash = match[1] === "∅" || dimmed ? TONE.structure : TONE.identifier;
  return [run(match[1], hash), ...overlayRuns(match[2])];
}

function annotationRuns(suffix: string): TerminalRun[] {
  const runs: TerminalRun[] = [];
  for (const part of suffix.split(/(\{[^}]*\}|[✓+] applied|[⧗>] pending)/)) {
    if (part === "") continue;
    if (part.startsWith("{")) runs.push(run(part, TONE.warn));
    else if (part.endsWith("applied")) runs.push(run(part, TONE.ok));
    else if (part.endsWith("pending")) runs.push(run(part, TONE.warn));
    else runs.push(run(part));
  }
  return runs;
}

function edgeLabel(row: GraphRow, view: GraphView): TerminalRun[] {
  const match = /^(\S+)( +)(∅|[0-9a-f]+)( )(→)( )(∅|[0-9a-f]+)(.*)$/.exec(row.label);
  const offPath = view.highlight && !row.onPath;
  const name: TerminalStyle = view.highlight
    ? row.onPath
      ? TONE.highlight
      : TONE.muted
    : { color: LANES[row.lane % LANES.length] };
  if (!match) {
    const [, head = row.label, rest = ""] = /^(\S+)(.*)$/.exec(row.label) ?? [];
    return [run(head, name), run(rest)];
  }
  const [, dirName, pad, from, space, arrow, space2, to, suffix] = match;
  const hash = (text: string) =>
    text === "∅" || offPath ? TONE.structure : TONE.identifier;
  return [
    run(dirName, name),
    run(pad),
    run(from, hash(from)),
    run(space),
    run(arrow, TONE.structure),
    run(space2),
    run(to, hash(to)),
    ...(offPath && suffix !== "" ? [run(suffix, TONE.muted)] : annotationRuns(suffix)),
  ];
}

function graphLine(row: GraphRow, index: number, view: GraphView): TerminalRun[] {
  const label =
    row.kind === "node"
      ? nodeLabel(row.label, view.highlight && !row.onPath)
      : row.kind === "edge"
        ? edgeLabel(row, view)
        : [];
  return [...gutterRuns(row, index, view), ...(row.gap ? [run(row.gap)] : []), ...label];
}

function graphRows(lines: readonly string[]): Map<number, GraphRow> {
  const parsed = new Map<number, Omit<GraphRow, "onPath">>();
  lines.forEach((line, index) => {
    if (RAIL_FIELD.test(line) || TREE.test(line)) return;
    const row = parseGraphRow(line);
    if (row) parsed.set(index, row);
  });
  const onPathHashes = new Set<string>();
  for (const row of parsed.values()) {
    if (row.kind === "edge" && /[↑>] will run/.test(row.label)) {
      for (const hash of row.hashes) onPathHashes.add(hash);
    }
  }
  const rows = new Map<number, GraphRow>();
  for (const [index, row] of parsed) {
    const onPath =
      row.kind === "edge"
        ? /[↑>] will run/.test(row.label)
        : row.kind === "node" && onPathHashes.has(row.hashes[0]);
    rows.set(index, { ...row, onPath });
  }
  return rows;
}

function onPathRanges(rows: ReadonlyMap<number, GraphRow>): Map<number, readonly [number, number]> {
  const ranges = new Map<number, readonly [number, number]>();
  for (const [index, row] of rows) {
    if (!row.onPath) continue;
    const range = ranges.get(row.lane);
    ranges.set(row.lane, range ? [Math.min(range[0], index), Math.max(range[1], index)] : [index, index]);
  }
  return ranges;
}

/** Styles every line of a block of `prisma` CLI output. Text the rules do not recognise stays plain. */
export function colorizeTerminalOutput(text: string): TerminalLine[] {
  const lines = text.split("\n");
  const steps = new Set(lines.flatMap((line) => (line.startsWith("▸ ") ? [line.slice(2)] : [])));
  const verify = lines.includes("✔ Database marker and schema match contract");
  const graph = graphRows(lines);
  const view: GraphView = {
    highlight: [...graph.values()].some((row) => row.onPath),
    onPathRange: onPathRanges(graph),
  };

  let why = false;
  let runList = false;
  let tree: RootKind | undefined;
  let table: { starts: number[]; header: string } | undefined;

  return lines.map((line, index): TerminalLine => {
    const next = lines[index + 1];
    const startsTree = next !== undefined && TREE.test(next) && !next.startsWith("│") && !next.startsWith(" ");

    if (line === "") {
      why = false;
      tree = undefined;
      table = undefined;
      return [];
    }

    if (why && line.startsWith("       ")) return [run("       "), run(line.slice(7), TONE.muted)];
    why = false;

    if (table) {
      if (line.trim() !== "") return tableRow(tableCells(line, table.starts), table.header);
      table = undefined;
    }

    const branch = TREE.exec(line);
    if (branch && tree !== undefined) {
      return [...treePrefix(branch[1]), run(branch[2], TONE.structure), run(" "), ...treeChild(branch[3], tree)];
    }
    tree = undefined;

    if (runList) {
      const row = /^( {2})(\S+)( +)(∅|[0-9a-f]+)( → )(∅|[0-9a-f]+)$/.exec(line);
      if (row) {
        const hash = (value: string) => (value === "∅" ? TONE.structure : TONE.identifier);
        return [
          run(row[1]),
          run(row[2], TONE.emphasis),
          run(row[3]),
          run(row[4], hash(row[4])),
          run(" "),
          run("→", TONE.structure),
          run(" "),
          run(row[6], hash(row[6])),
        ];
      }
      runList = false;
    }

    if (line.startsWith("▸ ")) return [run(line)];

    const glyphLine = /^([✔✘⚠ℹ↷]) (.*)$/.exec(line);
    if (glyphLine && (steps.has(glyphLine[2]) || STEP_LABELS.has(glyphLine[2]) || STEP_PATTERN.test(glyphLine[2]))) {
      return [run(line)];
    }

    const diagnostic = /^([✘⚠ℹ]) (\[[^\]\s]+\]) (.*)$/.exec(line);
    if (diagnostic) {
      return [run(diagnostic[1], STATUS_TONE[diagnostic[1]]), run(" "), run(diagnostic[2], TONE.muted), run(" "), run(diagnostic[3])];
    }

    const whyLine = /^( {2})(why: .*)$/.exec(line);
    if (whyLine) {
      why = true;
      return [run(whyLine[1]), run(whyLine[2], TONE.muted)];
    }

    const docs = /^( {2})(docs:)( )(\S+)$/.exec(line);
    if (docs) return [run(docs[1]), run(docs[2], TONE.muted), run(docs[3]), run(docs[4], TONE.link)];

    if (line.startsWith("→ ")) return nextAction(line.slice(2));

    if (glyphLine && glyphLine[1] !== "↷") {
      if (startsTree) {
        tree = "plain";
        return statusNode(glyphLine[1], glyphLine[2]);
      }
      runList = glyphLine[1] === "ℹ" && /^The following \d+ migrations? will run:$/.test(glyphLine[2]);
      return summary(glyphLine[1], glyphLine[2]);
    }

    const fields = field(line, verify);
    if (fields) return fields;

    const graphRow = graph.get(index);
    if (graphRow) return graphLine(graphRow, index, view);

    if (startsTree) {
      tree = rootKind(line);
      return [run(line, tree === "plain" ? PLAIN : TONE.heading)];
    }

    const columns = tableColumns(line, next);
    if (columns) {
      const cells = tableCells(line, columns);
      table = { starts: columns, header: cells.map((cell) => cell.trimEnd()).join("|") };
      return cells.flatMap((cell, column) => [
        ...(column === 0 ? [] : [run("  ")]),
        run(cell, TONE.heading),
      ]);
    }

    if (/^\d+ space\(s\), |^\d+ migration\(s\) on disk$/.test(line)) return [run(line, TONE.muted)];
    if (/^[\w-]+:$/.test(line) && next !== undefined && graph.has(index + 1)) return [run(line, TONE.heading)];

    return [run(line)];
  });
}
