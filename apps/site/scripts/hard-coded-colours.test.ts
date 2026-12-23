import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { findHardCodedColours, findUnreadablePairs, MARKER } from "./hard-coded-colours";

const src = new URL("../src", import.meta.url).pathname;
const baselinePath = new URL("./hard-coded-colours-baseline.json", import.meta.url).pathname;
const COMMAND = "LOWER_THEME_BASELINE=1 pnpm exec tsx --test scripts/hard-coded-colours.test.ts";
// Output that has no theme: social images and Markdown.
const NO_THEME = /^(?:app\/og\/|lib\/(?:markdown|og))/;

const files = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((path) => /\.(?:tsx?|css)$/.test(path) && !/\.test\.tsx?$/.test(path))
  .filter((path) => !NO_THEME.test(path))
  .sort();
const read = (path: string) => readFileSync(join(src, path), "utf8");
const list = (path: string, found: { line: number; literal: string; use: string }[]) =>
  found.map((f) => `  src/${path}:${f.line}  ${f.literal}  ->  ${f.use}`).join("\n");

const HOW_TO_KEEP = `If a colour must be the same in both themes, put a comment with "${MARKER}: <reason>" on the line above it (or around a block, ${MARKER}-begin: <reason> and ${MARKER}-end). The tokens are explained in apps/site/README.md, under "Colours and dark mode".`;

/**
 * Colours that were hard-coded before the site had a dark theme, counted per
 * file. The counts only go down: a file that is not listed must have none.
 */
test("no new hard-coded white, black or grey", () => {
  const baseline: Record<string, number> = JSON.parse(readFileSync(baselinePath, "utf8"));
  const lowered: Record<string, number> = {};
  const over: string[] = [];
  const under: string[] = [];

  for (const path of files) {
    const found = findHardCodedColours(path, read(path));
    const allowed = baseline[path] ?? 0;
    const count = Math.min(found.length, allowed);
    if (count) lowered[path] = count;
    if (found.length > allowed) {
      const added = found.length - allowed;
      const head = allowed
        ? `src/${path}: ${found.length} found, ${allowed} were already there; you added ${added}. Fix the new ${added === 1 ? "one" : "ones"}; the older ones can stay.`
        : `src/${path}: ${found.length} found.`;
      over.push(`${head}\n${list(path, found)}`);
    } else if (found.length < allowed) {
      under.push(`  src/${path}: ${allowed} -> ${found.length}`);
    }
  }

  if (process.env.LOWER_THEME_BASELINE) {
    // A deleted file leaves the list here; the test itself does not ask for it.
    writeFileSync(baselinePath, `${JSON.stringify(lowered, null, 2)}\n`);
    under.length = 0;
  }

  assert.equal(
    over.length,
    0,
    `Hard-coded colours do not change in the dark theme. Use the token named beside each one. ${HOW_TO_KEEP} If you moved or renamed a file, move its line in scripts/hard-coded-colours-baseline.json too.\n\n${over.join("\n\n")}`,
  );
  assert.equal(
    under.length,
    0,
    `Fewer hard-coded colours than before. Record it, from apps/site, with the command below, and commit the changed JSON file:\n  ${COMMAND}\n${under.join("\n")}`,
  );
});

test("no white text on a surface that turns light in the dark theme", () => {
  const found = files.flatMap((path) => {
    const pairs = findUnreadablePairs(read(path));
    return pairs.length ? [list(path, pairs)] : [];
  });
  assert.equal(
    found.length,
    0,
    `This white text sits on a surface that turns light in the dark theme. Use the token named beside each one. ${HOW_TO_KEEP}\n\n${found.join("\n")}`,
  );
});

test("what counts as a hard-coded colour", () => {
  const literals = (source: string, path = "a.tsx") =>
    findHardCodedColours(path, source).map((f) => f.literal);

  assert.deepEqual(literals('<div className="bg-white border-black/[0.06]" />'), [
    "bg-white",
    "border-black/[0.06]",
  ]);
  assert.deepEqual(literals('<p className="hover:text-neutral-500 text-[#6B6B6B]" />'), [
    "text-neutral-500",
    "#6B6B6B",
  ]);
  assert.deepEqual(literals('const line = "rgba(255, 255, 255, 0.4)";'), [
    "rgba(255, 255, 255, 0.4)",
  ]);
  assert.deepEqual(literals('<p className="text-[#3a3b3c] dark:text-white" />'), []);
  assert.deepEqual(literals('<p className="bg-black dark:bg-primary" />'), []);
  assert.deepEqual(literals('<p className="shadow-[0_1px_2px_rgba(21,21,21,0.04)]" />'), []);
  assert.deepEqual(literals('<p style={{ color: "#f34a60" }} />'), []);
  assert.deepEqual(literals("// bg-white\n/* text-black */"), []);
  assert.deepEqual(literals('// fixed-colour: over a photo\nclassName="text-white"'), []);
  assert.deepEqual(
    literals('// fixed-colour: over a photo\nconst a = 1;\nclassName="text-white"'),
    ["text-white"],
  );
  assert.deepEqual(
    literals(
      "/* fixed-colour-begin: banner */\n.a { color: #fff; }\n/* fixed-colour-end */",
      "a.css",
    ),
    [],
  );
  assert.deepEqual(literals(".a { color: #111; }\n.dark .a { color: #eee; }", "a.css"), ["#111"]);
  assert.deepEqual(literals(".a {\n  --line: #ddd;\n}", "a.css"), ["#ddd"]);
  assert.deepEqual(literals(".a { --line: #ddd; }\n.dark .a { --line: #333; }", "a.css"), []);
  assert.deepEqual(literals(".a {\n  box-shadow:\n    0 0 1px #000;\n}", "a.css"), []);
  assert.deepEqual(literals(".a { box-shadow: 0 1px 0 #e5e5e5; }", "a.css"), ["#e5e5e5"]);
  assert.deepEqual(literals(".a { box-shadow: 0 1px #000; }", "a.css"), ["#000"]);
  assert.deepEqual(literals(".a { box-shadow: 0 0 1px #000, inset 0 1px 2px #000; }", "a.css"), []);
  assert.match(findHardCodedColours("a.css", ".a { color: #111; }")[0].use, /custom property/);

  for (const source of [
    '"bg-card hover:bg-white dark:bg-card"',
    '"bg-white dark:hover:bg-muted"',
    '"text-neutral-500 dark:text-sm"',
    '"border-black/10 dark:border-dashed"',
    '"border-black/10 dark:border-t-0"',
    '<a className="bg-white" /><b className="dark:bg-card" />',
  ]) {
    assert.equal(literals(source).length, 1, source);
  }
  assert.deepEqual(literals('"hover:bg-white dark:hover:bg-muted"'), []);
  assert.deepEqual(literals('"border-b-black/10 dark:border-contrast/10"'), []);
  for (const literal of [
    "bg-[white]",
    "text-(--color-black)",
    "bg-[var(--color-white)]",
    "ring-offset-white",
    "inset-ring-black/10",
  ]) {
    assert.deepEqual(literals(`"${literal}"`), [literal]);
  }

  assert.deepEqual(literals('// fixed-colour\nclassName="text-white"'), ["fixed-colour"]);
  assert.deepEqual(literals('// fixed-colour-begin: a photo\nclassName="text-white"'), [
    "fixed-colour-begin",
  ]);
  const line = (colour: string) =>
    findHardCodedColours("a.tsx", `"shadow-[0_1px_0_${colour}]"`)[0].use;
  assert.match(line("rgba(0,0,0,0.1)"), /--contrast/);
  assert.match(line("black"), /--contrast/);
  assert.match(line("rgba(21,21,21,0.1)"), /--primary/);
  for (const [source, found] of [
    ['<path fill="white" />', "white"],
    ['<path stroke={"black"} />', "black"],
    ['<div style={{ background: "white" }} />', "white"],
    ['const s = { backgroundImage: "linear-gradient(red, white)" };', "white"],
    ['const s = "color-mix(in srgb, var(--card) 70%, white)";', "white"],
    ['<path fill={dark ? "white" : "red"} />', "white"],
    ['<path fill={theme === "dark" ? "red" : "black"} />', "black"],
    ['const s = { color: props.color ?? "white" };', "white"],
    ['const s = "oklch(0.97 0 0)";', "oklch(0.97 0 0)"],
    ['<p className="bg-[oklch(1_0_0)]" />', "oklch(1_0_0)"],
    ['const s = "hsl(0 0% 100%)";', "hsl(0 0% 100%)"],
  ]) {
    assert.deepEqual(literals(source), [found], source);
  }
  assert.deepEqual(literals(".a { color: white; }", "a.css"), ["white"]);
  assert.deepEqual(literals(".a { border: 1px solid black; }", "a.css"), ["black"]);
  assert.deepEqual(literals(".a:hover .black { color: white; }", "a.css"), ["white"]);
  for (const source of [
    ".a { white-space: nowrap; }",
    '.a { background: url("/img/white.svg"); }',
    ".white:hover .black {",
    ".a:hover .black,",
    '.a:hover [data-tone="white"] {',
  ]) {
    assert.deepEqual(literals(source, "a.css"), [], source);
  }
  assert.deepEqual(literals(`<p style={{ background: 'url("/img/white.svg")' }} />`), []);
  assert.deepEqual(literals('<Icon color={tone === "white" ? "red" : "blue"} />'), []);
  assert.deepEqual(literals('<path fill="none" aria-label="white" />'), []);
  assert.deepEqual(literals('<GlassPrism tint="white" />'), []);
  assert.deepEqual(literals('style={{ maskImage: "linear-gradient(black, transparent)" }}'), []);
  assert.deepEqual(literals('const s = "oklch(0.7 0.1 200)";'), []);
  assert.deepEqual(literals('<p className="shadow-[inset_0_-1px_0_rgba(21,21,21,0.08)]" />'), [
    "inset_0_-1px_0_rgba(21,21,21,0.08)",
  ]);
  for (const partner of ["dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]", "dark:shadow-none"]) {
    assert.deepEqual(
      literals(`<p className="shadow-[0_0_0_1px_rgba(0,0,0,0.1)] ${partner}" />`),
      [],
      partner,
    );
  }
  assert.deepEqual(literals('<p className="shadow-[inset_0_1px_0_white]" />'), [
    "inset_0_1px_0_white",
  ]);
  assert.deepEqual(
    literals(
      '<p className="shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--primary)_8%,transparent)]" />',
    ),
    [],
  );
  assert.equal(findUnreadablePairs('"bg-foreground text-white"').length, 1);
  assert.equal(findUnreadablePairs('"bg-foreground text-background"').length, 0);
  assert.equal(findUnreadablePairs('"bg-primary text-white dark:bg-card"').length, 0);
  assert.equal(
    findUnreadablePairs('// fixed-colour: on a photo\n"bg-foreground text-white"').length,
    0,
  );
});
