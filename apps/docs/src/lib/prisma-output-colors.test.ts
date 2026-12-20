import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";
import { colorizePrismaOutput } from "@prisma-docs/ui/mdx/prisma-output-colors";

const DOCS = join(import.meta.dirname, "../../content/docs");
const SNAPSHOT = join(import.meta.dirname, "prisma-output-colors.snapshot.txt");

/** Blocks that are meant to have no colour at all, as `path#n` (n counts from 1 within the page). */
const EXPECTED_PLAIN = new Set<string>([
  "cli/skills.mdx#1",
  "cli/telemetry.mdx#1",
  "composer/databases.mdx#1",
  "composer/getting-started.mdx#1",
  "composer/local-development.mdx#1",
  "guides/compute/adonisjs.mdx#1",
  "guides/compute/astro-marketing-site.mdx#1",
  "guides/frameworks/nitro.mdx#5",
  "guides/frameworks/vike.mdx#5",
]);

function* pages(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* pages(path);
    else if (entry.name.endsWith(".mdx")) yield path;
  }
}

/** The bodies of the page's own `prisma-output` fences; a fence shown inside a longer one is its text, not a block. */
function* outputBlocks(source: string): Generator<string> {
  const lines = source.split(/\r?\n/);
  for (let at = 0; at < lines.length; at++) {
    const open = /^([ \t]*)(`{3,}|~{3,})(\S*)/.exec(lines[at]);
    if (!open) continue;
    const [, indent, fence, lang] = open;
    const closes = new RegExp(`^[ \\t]*${fence[0]}{${fence.length},}[ \\t]*$`);
    const body: string[] = [];
    for (at++; at < lines.length && !closes.test(lines[at]); at++) {
      body.push(lines[at].startsWith(indent) ? lines[at].slice(indent.length) : lines[at]);
    }
    if (lang === "prisma-output") yield body.join("\n");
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

test("a prisma-output fence shown inside a longer fence is not a block", () => {
  const page = [
    "````md",
    "```prisma-output",
    "✔ shown as an example",
    "```",
    "````",
    "",
    "~~~prisma-output no-copy",
    "✔ Up to date",
    "~~~",
  ].join("\n");
  assert.deepEqual([...outputBlocks(page)], ["✔ Up to date"]);
});

test("a closing fence on a CRLF page ends the block before the prose after it", () => {
  const page = ["```prisma-output", "✔ Up to date", "```", "", "Prose after the block."].join(
    "\r\n",
  );
  assert.deepEqual([...outputBlocks(page)], ["✔ Up to date"]);
});

test("every prisma-output block's runs join back into its text", () => {
  for (const [id, block] of blocks()) {
    const joined = colorizePrismaOutput(block).map((line) => line.map((run) => run.text).join(""));
    assert.deepEqual(joined, block.split("\n"), id);
  }
});
