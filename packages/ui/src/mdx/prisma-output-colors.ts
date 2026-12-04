/**
 * The tones the `prisma` CLI paints its human output with, recovered from the
 * plain text of that output.
 *
 * The rules match `prisma` 8.0.0-rc.39 with Prisma ORM 8.0.0-rc.28 and
 * Composer 0.41.2, and are read from three codebases:
 * - prisma-cli: the engine's block renderers and tones,
 *   `packages/cli-engine/src/execution/rendering.ts` and `palette.ts`;
 * - prisma/orm: the ORM commands' presentations,
 *   `packages/1-framework/3-tooling/cli/src/orm/`, and the migration drawings,
 *   `.../cli/src/utils/formatters/`;
 * - prisma/composer: the `dev`, `deploy` and `emulator` commands,
 *   `packages/0-framework/3-tooling/cli/src/family/commands/` and
 *   `packages/9-public/composer-cli/src/family/`.
 *
 * A next action's target counts as a command when it starts with one of the
 * programs in `COMMAND`; the engine knows from the action itself, the text
 * does not say. `prisma-output-colors.test.ts` holds the result against real
 * captures, character by character, and `apps/docs` snapshots the colouring of
 * every `prisma-output` block in the docs.
 */

/** The engine's tones (`Tone` in `@prisma/cli-engine`). */
export const CLI_TONES = [
  "ok",
  "warn",
  "error",
  "info",
  "heading",
  "identifier",
  "ref",
  "placeholder",
  "link",
  "emphasis",
  "muted",
  "structure",
  "highlight",
  "color-1",
  "color-2",
  "color-3",
  "color-4",
  "color-5",
  "color-6",
] as const;

export type CliTone = (typeof CLI_TONES)[number];

export interface PrismaOutputRun {
  readonly text: string;
  readonly tone?: CliTone;
}

export type PrismaOutputLine = readonly PrismaOutputRun[];

type Tone = CliTone | undefined;

const run = (text: string, tone?: CliTone): PrismaOutputRun =>
  tone === undefined ? { text } : { text, tone };

/** The migration graph's lane rotation (`TONE_MIGRATION_GRAPH_PALETTE`). */
const laneTone = (lane: number): CliTone => `color-${(lane % 6) + 1}` as CliTone;

const STATUS_TONE: Readonly<Record<string, CliTone>> = {
  "✔": "ok",
  "✘": "error",
  "⚠": "warn",
  ℹ: "info",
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
  "Verifying database schema...",
  "Initialising database across spaces",
  "Updating database across spaces",
  "Running migration plan across spaces",
  "Emit the contract",
]);
const STEP_PATTERN =
  /^(?:(?:npm|pnpm|yarn|bun|deno) (?:add|install|remove)\b|Seed contract space )/;

/** Info summaries the ORM gives the muted tone. */
const MUTED_INFO =
  /^(?:DDL preview|Operation preview|No operations\.|This is a dry run\. No changes were applied\.|Left ref ".*" untouched \(--no-advance-ref\)|No db ref set — planning from an empty database\..*)$/;

/** `db verify` prints its hash card unpainted (`verifyPresentations` in `orm/db/verify.ts`); every other card tones hashes `identifier`. */
const PLAIN_HASH_SUMMARIES = new Set([
  "✔ The database's contract signature and schema match the contract",
  "✔ The database's contract signature matches the contract",
]);

const HASH = /^[0-9a-f]{64}$/;
const COMMAND = /^(?:prisma|npx|npm|pnpm|yarn|bun|bunx|deno|node) /;
const URL = /^https?:\/\//;
const PLACEHOLDER = "—";
const GUTTER = "│─╭╮╯╰↑↓○⟲◂ ";
const CORNERS = "╭╮╯╰";
const EDGE_GLYPHS = /[↑↓⟲]/;

function splitHashes(text: string, tone: Tone): PrismaOutputRun[] {
  return text
    .split(/([0-9a-f]{64})/)
    .filter((part) => part !== "")
    .map((part) => run(part, HASH.test(part) ? "identifier" : tone));
}

/** A label that names a hash, with the muted asides `db sign` prints (`hashSpans`, `spaceNode` in `orm/db/sign.ts`). */
function hashLabel(text: string, tone: Tone): PrismaOutputRun[] {
  const aside = /( \(was )([0-9a-f]{64})(\))$| \(no contract signature before\)$/.exec(text);
  if (!aside) return splitHashes(text, tone);
  const head = splitHashes(text.slice(0, aside.index), tone);
  if (aside[2] === undefined) return [...head, run(aside[0], "muted")];
  return [...head, run(aside[1], "muted"), run(aside[2], "identifier"), run(aside[3], "muted")];
}

/** A tree node with a status: its whole label takes the status's tone (`treeLabel` in `rendering.ts`). */
function statusNode(glyph: string, label: string): PrismaOutputRun[] {
  const tone = STATUS_TONE[glyph];
  return [run(glyph, tone), run(" "), ...hashLabel(label, tone)];
}

const SIGN_NODE = /^[\w-]+: (?:signed |unchanged, already signed with |not signed)/;

function summaryText(text: string): PrismaOutputRun[] {
  const advanced =
    /^((?:Advanced|Would advance) ref "[^"]+"(?: of space "[^"]+")? → )([0-9a-f]{64}.*)$/.exec(
      text,
    );
  if (advanced) return [run(advanced[1]), ...hashLabel(advanced[2], undefined)];
  const setRef = /^((?:Set|Deleted) ref ")([^"]+)("(?: → )?)([0-9a-f]{64})?$/.exec(text);
  if (setRef) {
    return [
      run(setRef[1]),
      run(setRef[2], "ref"),
      run(setRef[3]),
      ...(setRef[4] ? [run(setRef[4], "identifier")] : []),
    ];
  }
  const path = /^(Contract written to |Formatted )(.+)$/.exec(text);
  if (path) return [run(path[1]), run(path[2], "identifier")];
  const deployed = /^(Deployed )(\S+)( to .+)$/.exec(text);
  if (deployed) return [run(deployed[1]), run(deployed[2], "emphasis"), run(deployed[3])];
  if (/^\d{8}T\d{4}_\S+$/.test(text)) return [run(text, "emphasis")];
  return [run(text)];
}

/** A summary block: only the glyph takes the status's tone (`renderBlock` in `rendering.ts`). */
function summary(glyph: string, text: string): PrismaOutputRun[] {
  if (SIGN_NODE.test(text)) return statusNode(glyph, text);
  const tone = glyph === "ℹ" && MUTED_INFO.test(text) ? "muted" : STATUS_TONE[glyph];
  return [run(glyph, tone), run(" "), ...summaryText(text)];
}

/** `renderNextAction`: the arrow, then a command or URL target after the label. */
function nextAction(label: string): PrismaOutputRun[] {
  const arrow = [run("→", "heading"), run(" ")];
  let at = label.indexOf(": ");
  while (at !== -1) {
    const target = label.slice(at + 2);
    if (COMMAND.test(target) || URL.test(target)) {
      return [
        ...arrow,
        run(label.slice(0, at + 2)),
        run(target, URL.test(target) ? "link" : "identifier"),
      ];
    }
    at = label.indexOf(": ", at + 2);
  }
  return [...arrow, run(label, COMMAND.test(label) ? "identifier" : undefined)];
}

function fieldValue(label: string, value: string, plainHashes: boolean): Tone {
  if (value === PLACEHOLDER) return "placeholder";
  if (HASH.test(value)) return plainHashes ? undefined : "identifier";
  if (value === "(baseline)" || label === "created:") return "muted";
  return undefined;
}

const RAIL_FIELD = /^(│)(  )([^\s:][^:]*?:)( *)(  )(\S.*)$/;
const FIELD = /^([A-Za-z][\w .-]*?:)( *)(  )(\S.*)$/;

/**
 * `writeFields`: the label and its padding in `heading`. A card behind a
 * `structure` rail is the command's header, which echoes its inputs unpainted.
 */
function field(line: string, plainHashes: boolean): PrismaOutputRun[] | undefined {
  const rail = RAIL_FIELD.exec(line);
  const match = rail ?? FIELD.exec(line);
  if (!match) return undefined;
  const [label, pad, sep, value] = rail ? match.slice(3) : match.slice(1);
  const tone = rail
    ? value === PLACEHOLDER
      ? "placeholder"
      : undefined
    : fieldValue(label, value, plainHashes);
  return [
    ...(rail ? [run(rail[1], "structure"), run(rail[2])] : []),
    run(label + pad, "heading"),
    run(sep),
    run(value, tone),
  ];
}

const TREE = /^((?:│  | {3})*)(├─|└─) (.*)$/;

function treePrefix(prefix: string): PrismaOutputRun[] {
  const runs: PrismaOutputRun[] = [];
  for (let at = 0; at < prefix.length; at += 3) {
    const piece = prefix.slice(at, at + 3);
    if (piece.startsWith("│")) runs.push(run("│", "structure"), run("  "));
    else runs.push(run(piece));
  }
  return runs;
}

/** What a tree root says about its children: `orm init`'s file and package lists (`init-blocks.ts`) name paths and packages. */
type RootKind = "plain" | "space" | "files";

function rootKind(label: string): RootKind {
  if (label === "App space" || label.startsWith("Extension space: ")) return "space";
  if (/^(?:written|installed|renamed|removed\b.*)$/.test(label)) return "files";
  return "plain";
}

const ROOT_TONE: Readonly<Record<RootKind, Tone>> = {
  plain: undefined,
  space: "identifier",
  files: "heading",
};

function treeChild(label: string, kind: RootKind): PrismaOutputRun[] {
  if (kind === "files") return [run(label, "identifier")];
  const status = /^([✔✘⚠ℹ]) (.*)$/.exec(label);
  if (status) return statusNode(status[1], status[2]);
  const signed = /^(signed with contract )([0-9a-f]{64})$/.exec(label);
  if (signed) return [run(signed[1], "muted"), run(signed[2], "identifier")];
  if (label === "(no operations)") return [run(label, "muted")];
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

interface TableSegment {
  readonly cell: string;
  readonly gap: string;
}

/**
 * A row cut at the header's column starts into each cell and the gap after it.
 * The segments always join back into the row, however short or misaligned it is.
 */
function tableSegments(line: string, starts: readonly number[]): TableSegment[] {
  let from = 0;
  return starts.map((_, index) => {
    const next = starts[index + 1];
    const cellEnd =
      next === undefined ? line.length : Math.max(from, Math.min(next - 2, line.length));
    const gapEnd =
      next === undefined ? line.length : Math.max(cellEnd, Math.min(next, line.length));
    const segment = { cell: line.slice(from, cellEnd), gap: line.slice(cellEnd, gapEnd) };
    from = gapEnd;
    return segment;
  });
}

const hashTone = (text: string): CliTone => (text === "∅" ? "structure" : "identifier");

/** The styler's `from → to` hash pair (`formatEdgeHashColumn`, `formatHashTransition`), with any padding after it. */
function hashPair(from: string, to: string, after = "", override?: CliTone): PrismaOutputRun[] {
  return [
    run(from, override ?? hashTone(from)),
    run(" "),
    run("→", override ?? "structure"),
    run(" "),
    run(to + after, override ?? hashTone(to)),
  ];
}

const HASH_PAIR = /^(∅|[0-9a-f]+) → (∅|[0-9a-f]+)(\s*)$/;

/** A table cell, by the name of its column (`migration log`'s table, `migration ref list`'s grid). */
function tableCell(cell: string, column: string): PrismaOutputRun[] {
  if (cell.trimEnd() === PLACEHOLDER) {
    return [run(PLACEHOLDER, "placeholder"), run(cell.slice(1))];
  }
  switch (column) {
    case "Migration":
      return [run(cell, "emphasis")];
    case "Change": {
      const change = HASH_PAIR.exec(cell);
      return change ? hashPair(change[1], change[2], change[3]) : [run(cell)];
    }
    case "Ref":
      return [run(cell, "ref")];
    case "Contract":
      return [run(cell, "identifier")];
    default:
      return [run(cell)];
  }
}

function tableRow(
  segments: readonly TableSegment[],
  columns: readonly string[],
): PrismaOutputRun[] {
  return segments.flatMap(({ cell, gap }, index) => [...tableCell(cell, columns[index]), run(gap)]);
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
  const nodeAt = gutter.indexOf("○");
  if (nodeAt !== -1) {
    return {
      gutter,
      gap,
      label,
      kind: "node",
      lane: Math.floor(nodeAt / 2),
      hashes: [label.split(" ")[0]],
    };
  }
  const edgeAt = gutter.search(EDGE_GLYPHS);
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
  return label === "" ? { gutter, gap, label, kind: "connector", lane: 0, hashes: [] } : undefined;
}

/** A gutter cell's lane: its column's, except a horizontal run, which belongs to the corner it reaches. */
function cellLane(gutter: string, col: number): number {
  if (gutter[col] === "─" || gutter[col] === "◂") {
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
  /** In a highlighted drawing, the gutter cells of the route that will run, as `row:column`. */
  readonly route: ReadonlySet<string>;
  /** The colour lane of each cell of a node-skipping rollback's back-lane, as `row:column`. */
  readonly arcLanes: ReadonlyMap<string, number>;
}

function gutterRuns(row: GraphRow, index: number, view: GraphView): PrismaOutputRun[] {
  return [...row.gutter].map((char, col) => {
    if (char === " ") return run(char);
    if (!view.highlight)
      return run(char, laneTone(view.arcLanes.get(`${index}:${col}`) ?? cellLane(row.gutter, col)));
    return run(char, view.route.has(`${index}:${col}`) ? "highlight" : "muted");
  });
}

/** `@labels` and `(refs)` after a node's hash (`createToneMigrationListStyler`). */
function overlayRuns(text: string): PrismaOutputRun[] {
  return text
    .split(/(@\S+|\([^)]*\))/)
    .filter((part) => part !== "")
    .flatMap((part) => {
      if (part.startsWith("@")) {
        const name = part.slice(1);
        return [run("@", "ref"), run(name, name === "contract" ? "emphasis" : "ref")];
      }
      return [run(part, part.startsWith("(") ? "ref" : undefined)];
    });
}

function nodeLabel(label: string, dimmed: boolean): PrismaOutputRun[] {
  const match = /^(\S+)(.*)$/.exec(label);
  if (!match) return [run(label)];
  const hash = dimmed ? "muted" : match[1] === "∅" ? "structure" : "identifier";
  return [run(match[1], hash), ...overlayRuns(match[2])];
}

/** The `ops`, `{invariants}` and status suffix (`formatEdgeAnnotationSuffix`); an off-path row wraps it in `muted`, and inner tones win. */
function annotationRuns(suffix: string, base: Tone): PrismaOutputRun[] {
  return suffix
    .split(/(\{[^}]*\}|[✓+] applied|[⧗>] pending)/)
    .filter((part) => part !== "")
    .map((part) => {
      if (part.startsWith("{")) return run(part, "warn");
      if (part.endsWith("applied")) return run(part, "ok");
      if (part.endsWith("pending")) return run(part, "warn");
      return run(part, base);
    });
}

function edgeLabel(row: GraphRow, index: number, view: GraphView): PrismaOutputRun[] {
  const offPath = view.highlight && !row.onPath;
  const lane = view.arcLanes.get(`${index}:${row.lane * 2}`) ?? row.lane;
  const name: CliTone = view.highlight ? (row.onPath ? "highlight" : "muted") : laneTone(lane);
  const match = /^(\S+)( +)(∅|[0-9a-f]+) → (∅|[0-9a-f]+)(.*)$/.exec(row.label);
  if (!match) {
    const [, head = row.label, rest = ""] = /^(\S+)(.*)$/.exec(row.label) ?? [];
    return [run(head, name), run(rest)];
  }
  const [, dirName, pad, from, to, suffix] = match;
  return [
    run(dirName, name),
    run(pad),
    ...hashPair(from, to, "", offPath ? "muted" : undefined),
    ...annotationRuns(suffix, offPath ? "muted" : undefined),
  ];
}

function graphLine(row: GraphRow, index: number, view: GraphView): PrismaOutputRun[] {
  const label =
    row.kind === "node"
      ? nodeLabel(row.label, view.highlight && !row.onPath)
      : row.kind === "edge"
        ? edgeLabel(row, index, view)
        : [];
  return [...gutterRuns(row, index, view), ...(row.gap ? [run(row.gap)] : []), ...label];
}

/** Graph rows, only in paragraphs that draw at least one node, so another tool's box drawing is left alone. */
function graphRows(lines: readonly string[]): Map<number, GraphRow> {
  const parsed = new Map<number, Omit<GraphRow, "onPath">>();
  let paragraph: [number, Omit<GraphRow, "onPath">][] = [];
  const flush = () => {
    if (paragraph.some(([, row]) => row.kind === "node"))
      for (const [index, row] of paragraph) parsed.set(index, row);
    paragraph = [];
  };
  lines.forEach((line, index) => {
    if (line === "") return flush();
    if (RAIL_FIELD.test(line) || TREE.test(line)) return;
    const row = parseGraphRow(line);
    if (row) paragraph.push([index, row]);
  });
  flush();

  const willRun = (row: Omit<GraphRow, "onPath">) =>
    row.kind === "edge" && /[↑>] will run/.test(row.label);
  const onPathHashes = new Set([...parsed.values()].filter(willRun).flatMap((row) => row.hashes));
  return new Map(
    [...parsed].map(([index, row]) => [
      index,
      { ...row, onPath: willRun(row) || (row.kind === "node" && onPathHashes.has(row.hashes[0])) },
    ]),
  );
}

const ARMS: Readonly<Record<string, string>> = {
  "│": "ud",
  "─": "lr",
  "◂": "lr",
  "╭": "dr",
  "╮": "ld",
  "╯": "ul",
  "╰": "ur",
};
const STEP: Readonly<Record<string, readonly [number, number, string]>> = {
  u: [-1, 0, "d"],
  d: [1, 0, "u"],
  l: [0, -1, "r"],
  r: [0, 1, "l"],
};

/**
 * The cells `db migrate --show` paints as the route: each migration that will
 * run, followed along its lines through corners to the node at either end.
 * The renderer paints each line by its role (`paintByRoleOrLane`), which the
 * text keeps only as which lines join.
 */
function routeCells(rows: ReadonlyMap<number, GraphRow>): Set<string> {
  const cells = new Set<string>();
  const walk = (row: number, col: number, from: string) => {
    const char = rows.get(row)?.gutter[col];
    if (char === undefined) return;
    if (char === "○") {
      cells.add(`${row}:${col}`);
      return;
    }
    const arms = ARMS[char];
    if (!arms?.includes(from) || cells.has(`${row}:${col}`)) return;
    cells.add(`${row}:${col}`);
    for (const arm of arms.replace(from, "")) {
      const [down, right, into] = STEP[arm];
      walk(row + down, col + right, into);
    }
  };
  for (const [index, row] of rows) {
    if (row.kind !== "edge" || !row.onPath) continue;
    const col = row.lane * 2;
    cells.add(`${index}:${col}`).add(`${index}:${col + 1}`);
    walk(index - 1, col, "d");
    walk(index + 1, col, "u");
  }
  return cells;
}

interface BackArc {
  readonly source: number;
  readonly target: number;
  readonly column: number;
  readonly name: string;
}

/** Each node-skipping rollback: it tees off its source node (`○───╮`), runs down its own column, and lands in its target (`○◂──╯`). */
function backArcs(rows: ReadonlyMap<number, GraphRow>): BackArc[] {
  const arcs: BackArc[] = [];
  for (const [target, row] of rows) {
    if (row.kind !== "node" || !row.gutter.includes("◂")) continue;
    [...row.gutter].forEach((char, column) => {
      if (char !== "╯") return;
      let source = target - 1;
      let name = "";
      for (; rows.has(source) && rows.get(source)!.gutter[column] !== "╮"; source--) {
        const edge = rows.get(source)!;
        if (edge.kind === "edge" && edge.lane * 2 === column) name = edge.label.split(" ")[0];
      }
      if (rows.has(source)) arcs.push({ source, target, column, name });
    });
  }
  return arcs;
}

/**
 * The colour of each back-lane cell. Lanes keep their column's colour, but a
 * back-lane takes the lowest colour free where it lands, walking up from the
 * bottom: not a lane or another back-lane in use there, not its source's lane,
 * and never green (`colourLane` in `migration-graph-grid-layout.ts`).
 */
function backArcLanes(rows: ReadonlyMap<number, GraphRow>): Map<string, number> {
  const arcs = backArcs(rows);
  const lanes = new Map<string, number>();
  if (arcs.length === 0) return lanes;
  const nodeLane = (index: number) => Math.floor(rows.get(index)!.gutter.indexOf("○") / 2);
  const lanesInUse = new Set<number>();
  const arcsInUse = new Map<BackArc, number>();
  const nodes = [...rows]
    .filter(([, row]) => row.kind === "node")
    .map(([index]) => index)
    .sort((a, b) => b - a);
  for (const index of nodes) {
    lanesInUse.add(nodeLane(index) % 6);
    const landing = arcs
      .filter((arc) => arc.target === index)
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const arc of landing) {
      const taken = new Set([...lanesInUse, ...arcsInUse.values(), 5, nodeLane(arc.source) % 6]);
      const lane = [0, 1, 2, 3, 4, 5].find((candidate) => !taken.has(candidate)) ?? 0;
      arcsInUse.set(arc, lane);
      const source = rows.get(arc.source)!.gutter;
      for (let col = source.indexOf("○") + 1; col <= arc.column; col++)
        lanes.set(`${arc.source}:${col}`, lane);
      for (let row = arc.source + 1; row < arc.target; row++) {
        lanes.set(`${row}:${arc.column}`, lane).set(`${row}:${arc.column + 1}`, lane);
      }
      const target = rows.get(arc.target)!.gutter;
      for (let col = target.indexOf("◂"); col <= arc.column; col++)
        lanes.set(`${arc.target}:${col}`, lane);
    }
    for (const arc of arcs.filter((candidate) => candidate.source === index)) arcsInUse.delete(arc);
  }
  return lanes;
}

const LEGEND_TOKEN = /(@\S+|^\s*\([^)]*\)|[0-9a-f]{6} → [0-9a-f]{6}|[○↑↓⟲∅✓⧗])/;

/** A `--legend` line (`renderMigrationGraphLegend`): sample glyphs and tokens as the graph draws them, descriptions muted. */
function legendLine(line: string): PrismaOutputRun[] {
  return line
    .split(LEGEND_TOKEN)
    .filter((part) => part !== "")
    .flatMap((part): PrismaOutputRun[] => {
      if (part === "✓") return [run(part, "ok")];
      if (part === "⧗") return [run(part, "warn")];
      if (/^[○↑↓⟲∅]$/.test(part)) return [run(part)];
      if (part.startsWith("@") || part.trimStart().startsWith("(")) return overlayRuns(part);
      const pair = /^([0-9a-f]{6}) → ([0-9a-f]{6})$/.exec(part);
      if (pair) return hashPair(pair[1], pair[2]);
      const [, before, words, after] = /^(\s*)(.*?)(\s*)$/.exec(part)!;
      return [run(before), run(words, "muted"), run(after)];
    });
}

function merged(line: readonly PrismaOutputRun[]): PrismaOutputLine {
  const runs: PrismaOutputRun[] = [];
  for (const next of line) {
    const last = runs.at(-1);
    if (last && last.tone === next.tone)
      runs[runs.length - 1] = run(last.text + next.text, last.tone);
    else if (next.text !== "") runs.push(next);
  }
  return runs;
}

/** Styles every line of a block of `prisma` CLI output. Text the rules do not recognise stays plain. */
export function colorizePrismaOutput(text: string): PrismaOutputLine[] {
  return styleLines(text).map(merged);
}

function styleLines(text: string): PrismaOutputLine[] {
  const lines = text.split("\n");
  const steps = new Set(lines.flatMap((line) => (line.startsWith("▸ ") ? [line.slice(2)] : [])));
  const plainHashes = lines.some((line) => PLAIN_HASH_SUMMARIES.has(line));
  const graph = graphRows(lines);
  const view: GraphView = {
    highlight: [...graph.values()].some((row) => row.onPath),
    route: routeCells(graph),
    arcLanes: backArcLanes(graph),
  };

  let why = false;
  let runList = false;
  let legend = false;
  let differences = false;
  let tree: RootKind | undefined;
  let table: { starts: number[]; columns: string[] } | undefined;

  return lines.map((line, index): PrismaOutputLine => {
    const next = lines[index + 1];
    const startsTree =
      next !== undefined && TREE.test(next) && !next.startsWith("│") && !next.startsWith(" ");

    if (line === "") {
      why = false;
      legend = false;
      differences = false;
      tree = undefined;
      table = undefined;
      return [];
    }

    if (why && line.startsWith("       ")) return [run("       "), run(line.slice(7), "muted")];
    why = false;

    if (legend) return legendLine(line);
    if (differences && line.startsWith("  ")) return [run(line)];
    differences = false;

    if (table) return tableRow(tableSegments(line, table.starts), table.columns);

    const branch = TREE.exec(line);
    if (branch && tree !== undefined) {
      return [
        ...treePrefix(branch[1]),
        run(branch[2], "structure"),
        run(" "),
        ...treeChild(branch[3], tree),
      ];
    }
    tree = undefined;

    if (runList) {
      const row = /^( {2})(\S+)( +)(∅|[0-9a-f]+) → (∅|[0-9a-f]+)$/.exec(line);
      if (row)
        return [run(row[1]), run(row[2], "emphasis"), run(row[3]), ...hashPair(row[4], row[5])];
      runList = false;
    }

    if (line.startsWith("▸ ")) return [run(line)];

    const glyphLine = /^([✔✘⚠ℹ↷]) (.*)$/.exec(line);
    if (
      glyphLine &&
      (steps.has(glyphLine[2]) || STEP_LABELS.has(glyphLine[2]) || STEP_PATTERN.test(glyphLine[2]))
    ) {
      return [run(line)];
    }

    const diagnostic = /^([✘⚠ℹ]) (\[[^\]\s]+\]) (.*)$/.exec(line);
    if (diagnostic) {
      return [
        run(diagnostic[1], STATUS_TONE[diagnostic[1]]),
        run(" "),
        run(diagnostic[2], "muted"),
        run(" "),
        run(diagnostic[3]),
      ];
    }

    const whyLine = /^( {2})(why: .*)$/.exec(line);
    if (whyLine) {
      why = true;
      return [run(whyLine[1]), run(whyLine[2], "muted")];
    }

    const docs = /^( {2})(docs:)( )(\S+)$/.exec(line);
    if (docs) return [run(docs[1]), run(docs[2], "muted"), run(docs[3]), run(docs[4], "link")];

    if (line.startsWith("→ ")) return nextAction(line.slice(2));

    if (glyphLine && glyphLine[1] !== "↷") {
      if (startsTree) {
        tree = "plain";
        return statusNode(glyphLine[1], glyphLine[2]);
      }
      runList =
        glyphLine[1] === "ℹ" && /^The following \d+ migrations? will run:$/.test(glyphLine[2]);
      return summary(glyphLine[1], glyphLine[2]);
    }

    if (line === "Legend:") {
      legend = true;
      return [run(line)];
    }
    if (line === "differences:") {
      differences = true;
      return [run(line, "heading")];
    }
    if (line === "(no migrations)") return [run(line, "muted")];

    const fields = field(line, plainHashes);
    if (fields) return fields;

    const graphRow = graph.get(index);
    if (graphRow) return graphLine(graphRow, index, view);

    if (startsTree) {
      tree = rootKind(line);
      return [run(line, ROOT_TONE[tree])];
    }

    const columns = tableColumns(line, next);
    if (columns) {
      const segments = tableSegments(line, columns);
      table = { starts: columns, columns: segments.map(({ cell }) => cell.trimEnd()) };
      return segments.flatMap(({ cell, gap }) => [run(cell, "heading"), run(gap)]);
    }

    if (/^\d+ space\(s\), |^\d+ migration\(s\) on disk$/.test(line)) return [run(line, "muted")];
    if (/^[\w-]+:$/.test(line) && (graph.has(index + 1) || next === "(no migrations)"))
      return [run(line, "heading")];

    return [run(line)];
  });
}
