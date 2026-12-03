import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test, { describe } from "node:test";
import { colorizePrismaOutput, type PrismaOutputLine, type CliTone } from "./prisma-output-colors";

const CAPTURES = join(import.meta.dirname, "prisma-output-captures");

/**
 * Every capture and the command that made it. `graph-worked-example` is the
 * block on the migration graph page, from `prisma` 8.0.0-rc.36; the rest are
 * `prisma` 8.0.0-rc.39 with ORM 8.0.0-rc.28, run in a pseudo-terminal 120
 * columns wide in a project made by the first command, against PostgreSQL.
 */
const COMMANDS: Readonly<Record<string, string>> = {
  init: "prisma orm init --target postgres --authoring psl --schema-path src/prisma/contract.prisma --yes",
  emit: "prisma contract emit",
  "plan-baseline": "prisma migration plan --name init",
  migrate: "prisma db migrate",
  refset: "prisma migration ref set prod <hash>",
  "plan-merge": "prisma migration plan --from <hash> --name merge_add_phone",
  legend: "prisma migration list --legend",
  "status-pending": "prisma migration status",
  "migrate-show": "prisma db migrate --show",
  "status-applied": "prisma migration status",
  "log-applied": "prisma migration log",
  reflist: "prisma migration ref list",
  "plan-refuse": "prisma migration plan --name change2 --to <dir>^ --no-interactive",
  plan: "prisma migration plan --name change --delete User.name",
  show: "prisma migration show <dir>",
  check: "prisma migration check",
  "migrate-destructive": "prisma db migrate",
  verify: "prisma db verify",
  "verify-signature": "prisma db verify --signature-only",
  "verify-schema": "prisma db verify --schema-only",
  "rollback-plan":
    "prisma migration plan --to <dir>^ --name rollback --delete Tag --delete User.bio --no-interactive",
  "graph-rollback":
    "prisma migration graph, after a node-skipping rollback and `migration new` with no schema change",
  dbinit: "prisma db init --db <url>",
  log: "prisma migration log --db <url>",
  dryrun: "prisma db update --dry-run --db <url>",
  infer: "prisma contract infer --db <url> --output inferred.prisma",
  sign: "prisma db sign --db <url>",
  "sign-again": "prisma db sign --db <url>",
  "sign-noadvance": "prisma db sign --db <url> --no-advance-ref",
  "verify-fail": "prisma db verify --db <url>, with two columns dropped",
  refdelete: "prisma migration ref delete prod",
  "error-unknown-command": "prisma migration lst",
  "graph-worked-example": "prisma migration graph",
};

type Color =
  | "white"
  | "red"
  | "green"
  | "yellow"
  | "blue"
  | "magenta"
  | "cyan"
  | "bright-red"
  | "bright-green"
  | "bright-blue";

interface Style {
  readonly color?: Color;
  readonly bold?: boolean;
  readonly dim?: boolean;
}

const SGR_COLORS: Readonly<Record<number, Color>> = {
  31: "red",
  32: "green",
  33: "yellow",
  34: "blue",
  35: "magenta",
  36: "cyan",
  37: "white",
  91: "bright-red",
  92: "bright-green",
  94: "bright-blue",
};

/** What the engine prints for each tone (`TONE_VERB` in prisma-cli's `palette.ts`). */
const TONE_STYLE: Readonly<Record<CliTone, Style>> = {
  ok: { color: "bright-green" },
  warn: { color: "yellow" },
  error: { color: "bright-red" },
  info: { color: "blue" },
  heading: { color: "cyan" },
  identifier: { color: "cyan" },
  ref: { color: "green" },
  placeholder: { dim: true },
  link: { color: "blue" },
  emphasis: { bold: true },
  muted: { dim: true },
  structure: { dim: true },
  highlight: { color: "bright-green" },
  "color-1": { color: "white" },
  "color-2": { color: "cyan" },
  "color-3": { color: "yellow" },
  "color-4": { color: "bright-blue" },
  "color-5": { color: "magenta" },
  "color-6": { color: "green" },
};

interface Cell {
  readonly char: string;
  readonly style: Style;
}

/** A capture's characters with the style the terminal drew each one in. */
const SGR = new RegExp(`${String.fromCharCode(27)}\\[([0-9;]*)m`, "g");

function parseCapture(ansi: string): Cell[][] {
  let style: { color?: Color; bold?: boolean; dim?: boolean } = {};
  return ansi.split("\n").map((line) => {
    const cells: Cell[] = [];
    let last = 0;
    for (const match of line.matchAll(SGR)) {
      for (const char of line.slice(last, match.index)) cells.push({ char, style: { ...style } });
      for (const code of match[1].split(";").map(Number)) {
        if (code === 0) style = {};
        else if (code === 1) style.bold = true;
        else if (code === 2) style.dim = true;
        else if (code === 22) style = { color: style.color };
        else if (code === 39) style = { ...style, color: undefined };
        else if (SGR_COLORS[code]) style.color = SGR_COLORS[code];
        else throw new Error(`unexpected SGR code ${code}`);
      }
      last = match.index + match[0].length;
    }
    for (const char of line.slice(last)) cells.push({ char, style: { ...style } });
    return cells;
  });
}

function styleName(style: Style): string {
  return (
    [style.color, style.bold && "bold", style.dim && "dim"].filter(Boolean).join("+") || "plain"
  );
}

function cellsOf(lines: readonly PrismaOutputLine[]): Cell[][] {
  return lines.map((runs) =>
    runs.flatMap((run) =>
      [...run.text].map((char) => ({ char, style: run.tone ? TONE_STYLE[run.tone] : {} })),
    ),
  );
}

/** One line per source line, each character tagged with its style, so a failure shows where they differ. */
function render(lines: readonly Cell[][]): string[] {
  return lines.map((cells) => {
    let out = "";
    let current = "";
    for (const cell of cells) {
      const name = styleName(cell.style);
      if (name !== current) {
        out += `‹${name}›`;
        current = name;
      }
      out += cell.char;
    }
    return out;
  });
}

const tones = (text: string) =>
  colorizePrismaOutput(text).map((runs) => runs.map((run) => [run.text, run.tone ?? "plain"]));

test("every capture has its command recorded, and every recorded capture exists", () => {
  const files = readdirSync(CAPTURES)
    .filter((name) => name.endsWith(".ansi"))
    .map((name) => name.slice(0, -".ansi".length))
    .sort();
  assert.deepEqual(files, Object.keys(COMMANDS).sort());
});

for (const name of Object.keys(COMMANDS)) {
  test(`colours match the real CLI: ${name}`, () => {
    const expected = parseCapture(
      readFileSync(join(CAPTURES, `${name}.ansi`), "utf8").replace(/\n$/, ""),
    );
    const plain = expected.map((cells) => cells.map((cell) => cell.char).join("")).join("\n");
    assert.deepEqual(render(cellsOf(colorizePrismaOutput(plain))), render(expected));
  });
}

test("the text is unchanged", () => {
  const text = "✔ Planned 1 operation(s)\n\nmigrations/app/x\n└─ Add column\n\nfrom:  (baseline)";
  const lines = colorizePrismaOutput(text);
  assert.equal(lines.map((runs) => runs.map((run) => run.text).join("")).join("\n"), text);
});

test("a step line without its start line stays plain; a summary line is painted", () => {
  const [step, done] = colorizePrismaOutput("✔ Introspecting database schema\n✔ Up to date");
  assert.deepEqual(step, [{ text: "✔ Introspecting database schema" }]);
  assert.equal(done[0].tone, "ok");
});

test("graph lanes rotate through six colours, and a connector takes its corner's lane", () => {
  const [, row] = colorizePrismaOutput("○ ○ ○ ○   a\n│ │ │─╯");
  const lanes = row.filter((run) => run.text.trim() !== "").map((run) => [run.text, run.tone]);
  assert.deepEqual(lanes, [
    ["│", "color-1"],
    ["│", "color-2"],
    ["│", "color-3"],
    ["─╯", "color-4"],
  ]);
});

test("box drawing from another tool, with no graph node in its paragraph, stays plain", () => {
  assert.deepEqual(tones("╭───╮\n│ x │\n╰───╯"), [
    [["╭───╮", "plain"]],
    [["│ x │", "plain"]],
    [["╰───╯", "plain"]],
  ]);
});

const H = "a".repeat(64);

describe("rules with no capture, from the CLI's source", () => {
  test("an empty value is a placeholder (`orPlaceholder` in cli-engine `rendering.ts`)", () => {
    assert.deepEqual(tones("Ref   Contract  Policies\nprod  abc       —")[1].at(-1), [
      "—",
      "placeholder",
    ]);
    assert.deepEqual(tones("from:  —")[0].at(-1), ["—", "placeholder"]);
  });

  test("a deploy summary emphasises the app's name (composer `deploy.ts`, `ui.emphasize(summary.app)`)", () => {
    assert.deepEqual(tones("✔ Deployed my-app to production in 45.1s.")[0], [
      ["✔", "ok"],
      [" Deployed ", "plain"],
      ["my-app", "emphasis"],
      [" to production in 45.1s.", "plain"],
    ]);
  });

  test("a table row shorter than the header keeps its own text", () => {
    assert.deepEqual(tones("Ref   Contract\nmain"), [
      [
        ["Ref ", "heading"],
        ["  ", "plain"],
        ["Contract", "heading"],
      ],
      [["main", "ref"]],
    ]);
  });

  test("table cells take their column's tone whatever other columns there are (orm `migration-log-table.ts`, `ref/list.ts`)", () => {
    const [, row] = tones(
      "Applied at  Space  Migration      Change       Ops\n2026-01-01  app    20260101_init  ∅ → abc1234  1 ops",
    );
    assert.deepEqual(
      row.filter(([, tone]) => tone !== "plain"),
      [
        ["20260101_init", "emphasis"],
        ["∅", "structure"],
        ["→", "structure"],
        ["abc1234", "identifier"],
      ],
    );
    const [, ref] = tones(`Ref   Contract${" ".repeat(56)}  Invariants\nprod  ${H}  backfill`);
    assert.deepEqual(
      ref.filter(([, tone]) => tone !== "plain"),
      [
        ["prod", "ref"],
        [H, "identifier"],
      ],
    );
  });

  test("`migration status` sections: the space heading, an empty space, and policy differences (orm `migration/status.ts`)", () => {
    assert.deepEqual(
      tones("app:\n(no migrations)\n\ndifferences:\n  dataLoss: ref declares x, database has y"),
      [
        [["app:", "heading"]],
        [["(no migrations)", "muted"]],
        [],
        [["differences:", "heading"]],
        [["  dataLoss: ref declares x, database has y", "plain"]],
      ],
    );
  });

  test("ref summaries (orm `db/sign.ts` `advancedRefSpans`, `migration-blocks.ts` `planBlocks`, `ref/set.ts`, `format.ts`)", () => {
    assert.deepEqual(tones(`✔ Advanced ref "db" of space "citext" → ${H}`)[0].slice(1), [
      [' Advanced ref "db" of space "citext" → ', "plain"],
      [H, "identifier"],
    ]);
    assert.deepEqual(tones(`ℹ Would advance ref "db" → ${H}`)[0].slice(1), [
      [' Would advance ref "db" → ', "plain"],
      [H, "identifier"],
    ]);
    assert.deepEqual(tones("✔ Formatted src/prisma/contract.prisma")[0].slice(1), [
      [" Formatted ", "plain"],
      ["src/prisma/contract.prisma", "identifier"],
    ]);
  });

  test("muted info summaries and an empty space (orm `migration-blocks.ts` `previewBlocks`, `spaceNodes`)", () => {
    assert.deepEqual(
      tones("ℹ Operation preview\nℹ No operations.").map((line) => line[0]),
      [
        ["ℹ", "muted"],
        ["ℹ", "muted"],
      ],
    );
    assert.deepEqual(tones("Extension space: pgvector\n└─ (no operations)"), [
      [["Extension space: pgvector", "identifier"]],
      [
        ["└─", "structure"],
        [" ", "plain"],
        ["(no operations)", "muted"],
      ],
    ]);
  });

  test("`orm init`'s renamed files are paths (orm `init-blocks.ts` `scaffoldTree`)", () => {
    assert.deepEqual(tones("renamed\n└─ a.ts → b.ts")[1].at(-1), ["a.ts → b.ts", "identifier"]);
  });

  test("diagnostics: a warning's glyph, and a next action whose target is a URL (cli-engine `writeDiagnostic`, `renderNextAction`)", () => {
    assert.deepEqual(tones("⚠ [MIGRATION.X] Something\n→ Read more: https://pris.ly/x"), [
      [
        ["⚠", "warn"],
        [" ", "plain"],
        ["[MIGRATION.X]", "muted"],
        [" Something", "plain"],
      ],
      [
        ["→", "heading"],
        [" Read more: ", "plain"],
        ["https://pris.ly/x", "link"],
      ],
    ]);
  });

  test("a skipped step is printed unpainted (cli-engine `renderEventHuman`)", () => {
    assert.deepEqual(tones("↷ Seed contract space app"), [
      [["↷ Seed contract space app", "plain"]],
    ]);
  });

  test("an invariant list is a warning (orm `migration-list-styler.ts` `createToneMigrationListStyler`)", () => {
    const [, edge] = tones("○     abc1234\n│↑    20260101_init  ∅ → abc1234  1 ops  {backfill}");
    assert.deepEqual(edge.at(-1), ["{backfill}", "warn"]);
  });

  test("`db verify`'s hash card is plain; every other card's hashes are identifiers", () => {
    const verify = tones(
      `✔ The database's contract signature matches the contract\n\nstorageHash:  ${H}`,
    );
    const emit = tones(`✔ Emitted contract.json and contract.d.ts\n\nstorageHash:  ${H}`);
    assert.deepEqual(verify[2].at(-1), [`  ${H}`, "plain"]);
    assert.deepEqual(emit[2].at(-1), [H, "identifier"]);
  });
});

test("every capture's runs join back into its text, line for line", () => {
  for (const name of Object.keys(COMMANDS)) {
    const plain = readFileSync(join(CAPTURES, `${name}.ansi`), "utf8")
      .replace(/\n$/, "")
      .replace(SGR, "");
    const lines = colorizePrismaOutput(plain).map((line) => line.map((run) => run.text).join(""));
    assert.deepEqual(lines, plain.split("\n"), name);
  }
});
