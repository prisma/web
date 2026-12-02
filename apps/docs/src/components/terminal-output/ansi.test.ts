import assert from "node:assert/strict";
import test from "node:test";
import { normalizeProcessedMarkdown } from "@/lib/llm-markdown";
import { parseAnsi, stripAnsi } from "./ansi";
import { captures } from "./captures";

test("parseAnsi carries a style across runs and resets it", () => {
  const [line] = parseAnsi(
    "\u001b[2m│\u001b[22m  \u001b[36mname\u001b[39m \u001b[32m@\u001b[39m\u001b[1mcontract\u001b[22m",
  );
  assert.deepEqual(
    line.map(({ text, style }) => [text, style.color, style.dim, style.bold]),
    [
      ["│", "default", true, false],
      ["  ", "default", false, false],
      ["name", "cyan", false, false],
      [" ", "default", false, false],
      ["@", "green", false, false],
      ["contract", "default", false, true],
    ],
  );
});

test("extended colour codes are skipped with their parameters, not read as bold or dim", () => {
  const [line] = parseAnsi("\u001b[38;5;2mA\u001b[0m\u001b[38;2;1;2;3;91mB\u001b[90mC");
  assert.deepEqual(
    line.map(({ text, style }) => [text, style.color, style.dim, style.bold]),
    [
      ["A", "default", false, false],
      ["B", "red", false, false],
      ["C", "grey", false, false],
    ],
  );
});

test("a style continues onto the next line", () => {
  const lines = parseAnsi("\u001b[36ma\nb\u001b[39m c");
  assert.equal(lines[1][0].style.color, "cyan");
  assert.equal(lines[1][1].style.color, "default");
});

test("captures hold no control characters other than colour codes", () => {
  for (const capture of Object.values(captures)) {
    const controls = Array.from(stripAnsi(capture)).filter(
      (char) => char.charCodeAt(0) < 0x20 && char !== "\n",
    );
    assert.deepEqual(controls, []);
  }
});

test("agents get a capture as a plain text block", () => {
  const markdown = normalizeProcessedMarkdown(
    'Before.\n\n<TerminalOutput capture="migration-graph-worked-example" />\n\nAfter.',
  );
  const plain = stripAnsi(captures["migration-graph-worked-example"]);
  assert.ok(markdown.includes(`\`\`\`text\n${plain}\n\`\`\``));
  assert.ok(!markdown.includes("TerminalOutput"));
  assert.ok(!markdown.includes("\u001b"));
});

test("an unknown capture name fails instead of leaving a gap in the agents' Markdown", () => {
  for (const name of ["no-such-capture", "toString"]) {
    assert.throws(
      () => normalizeProcessedMarkdown(`<TerminalOutput capture="${name}" />`),
      /names no known capture/,
    );
  }
});
