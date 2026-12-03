import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";
import { colorizePrismaOutput } from "@prisma-docs/ui/mdx/prisma-output-colors";

const DOCS = join(import.meta.dirname, "../../content/docs");
const SNAPSHOT = join(import.meta.dirname, "prisma-output-colors.snapshot.txt");

/** Blocks that are meant to have no colour at all, as `path#n` (n counts from 1 within the page). */
const EXPECTED_PLAIN = new Set<string>([]);

function* pages(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* pages(path);
    else if (entry.name.endsWith(".mdx")) yield path;
  }
}

function* outputBlocks(source: string): Generator<string> {
  const lines = source.split("\n");
  for (let at = 0; at < lines.length; at++) {
    const open = /^([ \t]*)(`{3,}|~{3,})prisma-output(?:[ \t]|$)/.exec(lines[at]);
    if (!open) continue;
    const [, indent, fence] = open;
    const body: string[] = [];
    for (at++; at < lines.length && lines[at].trim() !== fence; at++) {
      body.push(lines[at].startsWith(indent) ? lines[at].slice(indent.length) : lines[at]);
    }
    yield body.join("\n");
  }
}

function blocks(): Map<string, string> {
  const found = new Map<string, string>();
  for (const page of pages(DOCS)) {
    let n = 0;
    for (const block of outputBlocks(readFileSync(page, "utf8"))) {
      found.set(`${relative(DOCS, page)}#${++n}`, block);
    }
  }
  return found;
}

const markup = (block: string) =>
  colorizePrismaOutput(block)
    .map((line) => line.map((run) => (run.tone ? `«${run.tone}:${run.text}»` : run.text)).join(""))
    .join("\n");

test("every prisma-output block in the docs is coloured as the snapshot records", () => {
  const actual = [...blocks()].map(([id, block]) => `## ${id}\n${markup(block)}\n`).join("\n");
  if (process.env.UPDATE_PRISMA_OUTPUT_SNAPSHOT) writeFileSync(SNAPSHOT, actual);
  assert.equal(
    actual,
    readFileSync(SNAPSHOT, "utf8"),
    "A prisma-output block's colours changed. Check the page, then rerun with UPDATE_PRISMA_OUTPUT_SNAPSHOT=1 to accept.",
  );
});

test("every prisma-output block in the docs gets some colour", () => {
  const plain = [...blocks()]
    .filter(
      ([id, block]) =>
        !EXPECTED_PLAIN.has(id) &&
        !colorizePrismaOutput(block)
          .flat()
          .some((run) => run.tone),
    )
    .map(([id]) => id);
  assert.deepEqual(plain, []);
});
