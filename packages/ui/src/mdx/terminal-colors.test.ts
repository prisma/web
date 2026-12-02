import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  colorizeTerminalOutput,
  type TerminalColor,
  type TerminalLine,
  type TerminalStyle,
} from "./terminal-colors";

const CAPTURES = join(import.meta.dirname, "terminal-captures");

const COLORS: Readonly<Record<number, TerminalColor>> = {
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

interface Cell {
  readonly char: string;
  readonly style: TerminalStyle;
}

/** A capture's characters with the style the terminal drew each one in. */
function parseCapture(ansi: string): Cell[][] {
  let style: { color?: TerminalColor; bold?: boolean; dim?: boolean } = {};
  return ansi.split("\n").map((line) => {
    const cells: Cell[] = [];
    let last = 0;
    for (const match of line.matchAll(/\u001b\[([0-9;]*)m/g)) {
      for (const char of line.slice(last, match.index)) cells.push({ char, style: { ...style } });
      for (const code of match[1].split(";").map(Number)) {
        if (code === 0) style = {};
        else if (code === 1) style.bold = true;
        else if (code === 2) style.dim = true;
        else if (code === 22) style = { ...style, bold: undefined, dim: undefined };
        else if (code === 39) style = { ...style, color: undefined };
        else if (COLORS[code]) style.color = COLORS[code];
        else throw new Error(`unexpected SGR code ${code}`);
      }
      last = match.index + match[0].length;
    }
    for (const char of line.slice(last)) cells.push({ char, style: { ...style } });
    return cells;
  });
}

function describe(style: TerminalStyle): string {
  return [style.color, style.bold && "bold", style.dim && "dim"].filter(Boolean).join("+") || "plain";
}

function cellsOf(lines: readonly TerminalLine[]): Cell[][] {
  return lines.map((runs) => runs.flatMap((run) => [...run.text].map((char) => ({ char, style: run.style }))));
}

/** One line per source line, each character tagged with its style, so a failure shows where they differ. */
function render(lines: readonly Cell[][]): string[] {
  return lines.map((cells) => {
    let out = "";
    let current = "";
    for (const cell of cells) {
      const name = describe(cell.style);
      if (name !== current) {
        out += `‹${name}›`;
        current = name;
      }
      out += cell.char;
    }
    return out;
  });
}

const captures = readdirSync(CAPTURES).filter((name) => name.endsWith(".ansi"));

test("there are captures to compare against", () => {
  assert.ok(captures.length >= 20);
});

for (const name of captures) {
  test(`colours match the real CLI: ${name}`, () => {
    const expected = parseCapture(readFileSync(join(CAPTURES, name), "utf8").replace(/\n$/, ""));
    const plain = expected.map((cells) => cells.map((cell) => cell.char).join("")).join("\n");
    const actual = cellsOf(colorizeTerminalOutput(plain));
    assert.deepEqual(render(actual), render(expected));
  });
}

test("the text is unchanged", () => {
  const text = "✔ Planned 1 operation(s)\n\nmigrations/app/x\n└─ Add column\n\nfrom:  (baseline)";
  const lines = colorizeTerminalOutput(text);
  assert.equal(lines.map((runs) => runs.map((run) => run.text).join("")).join("\n"), text);
});

test("a step line without its start line stays plain; a summary line is painted", () => {
  const [step, done] = colorizeTerminalOutput("✔ Introspecting database schema\n✔ Up to date");
  assert.deepEqual(step, [{ text: "✔ Introspecting database schema", style: {} }]);
  assert.equal(done[0].style.color, "bright-green");
});

test("db verify's hashes stay plain, contract emit's are identifiers", () => {
  const verify = colorizeTerminalOutput(
    `✔ Database marker and schema match contract\n\nstorageHash:  ${"a".repeat(64)}`,
  );
  const emit = colorizeTerminalOutput(`✔ Emitted contract.json and contract.d.ts\n\nstorageHash:  ${"a".repeat(64)}`);
  assert.deepEqual(verify[2].at(-1)?.style, {});
  assert.deepEqual(emit[2].at(-1)?.style, { color: "cyan" });
});

test("graph lanes rotate through six colours, and a connector takes its corner's lane", () => {
  const [row] = colorizeTerminalOutput("│ │ │─╯");
  const styles = row.filter((run) => run.text.trim() !== "").map((run) => run.style.color);
  assert.deepEqual(styles, ["white", "cyan", "yellow", "bright-blue", "bright-blue"]);
});
