// Keeps every redirect in apps/docs/vercel.json answering the page's Markdown
// copy too, so `<old>.md` redirects to `<new>.md` (see ../markdown-redirects.mjs
// for why one rule answers both forms). vercel.json is static, so the rules are
// written into it in their transformed form and this script keeps them there.
//
// Usage:
//   node scripts/sync-markdown-redirects.mjs --write  # rewrite vercel.json in place
//   node scripts/sync-markdown-redirects.mjs --check  # exit 1 if vercel.json is out of date
//
// --write edits the file text, not a re-serialised copy, so the diff only
// touches the rules that change: each changed `source`/`destination` string is
// replaced where it stands, each extra `.md` rule is inserted directly before
// its HTML rule, and the result is formatted with oxfmt. Running it again
// changes nothing.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import {
  MARKDOWN_ONLY_SUFFIX,
  stripMarkdownSuffixes,
  withMarkdownSuffix,
  withMarkdownSuffixes,
} from "../markdown-redirects.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, "..", "..", "..");
const VERCEL_JSON = join(HERE, "..", "vercel.json");

// Hand-written `.md` rules from before the suffix existed. Each sends the `.md`
// URL to an HTML page; the suffix on the rule for the same path without `.md`
// now answers it. --write deletes them.
const HAND_WRITTEN_MARKDOWN_SOURCES = new Set([
  "/docs/prisma-orm/quickstart/prisma-postgres.md",
  "/docs/orm/prisma-schema/data-model/models.md",
  "/docs/cli/generate.md",
  "/docs/orm/more/troubleshooting/typescript-performance.md",
]);

const STRING = String.raw`"(?:[^"\\]|\\.)*"`;

/** Problems that neither mode can fix on its own. */
function conventionErrors(redirects) {
  const errors = [];
  const seen = new Set();
  // Plain sources, so `/a` added by hand next to `/a:md(\.md|)` is a duplicate.
  for (const { source } of stripMarkdownSuffixes(redirects)) {
    if (seen.has(source))
      errors.push(`${source}: duplicate source (with or without the .md suffix)`);
    seen.add(source);
    if (source.endsWith(".md"))
      errors.push(
        `${source}: remove this rule. The redirect for the same path without \`.md\` already answers its \`.md\` form.`,
      );
  }
  return errors;
}

function expectedRedirects(redirects) {
  return withMarkdownSuffixes(stripMarkdownSuffixes(redirects), { basePath: "" });
}

function check() {
  const { redirects } = JSON.parse(readFileSync(VERCEL_JSON, "utf8"));
  const errors = conventionErrors(redirects);
  const expected = expectedRedirects(redirects);
  if (errors.length === 0 && isDeepStrictEqual(redirects, expected)) {
    console.log(`vercel.json: all ${redirects.length} redirects answer their .md form.`);
    return true;
  }
  for (const error of errors) console.error(error);
  const differences = [];
  for (let i = 0; i < Math.max(redirects.length, expected.length); i++) {
    if (isDeepStrictEqual(redirects[i], expected[i])) continue;
    differences.push(
      `#${i}\n  found:    ${JSON.stringify(redirects[i])}\n  expected: ${JSON.stringify(expected[i])}`,
    );
    if (differences.length === 10) break;
  }
  if (differences.length > 0) {
    console.error(
      `vercel.json does not match its .md-suffixed form (first ${differences.length} differences):`,
    );
    for (const line of differences) console.error(line);
  }
  console.error("Run `pnpm --filter docs redirects:md` to update vercel.json.");
  return false;
}

/** The index of the quote that closes the JSON string opening at `i`. */
function stringEnd(text, i) {
  for (i++; text[i] !== '"'; i++) if (text[i] === "\\") i++;
  return i;
}

/** Where a value's string sits in the object text `[start, end)`. */
function locateString(text, start, end, key) {
  const match = new RegExp(String.raw`"${key}"\s*:\s*(${STRING})`).exec(text.slice(start, end));
  if (!match) throw new Error(`no "${key}" in the redirect at offset ${start}`);
  const at = start + match.index + match[0].length - match[1].length;
  return { start: at, end: at + match[1].length };
}

/**
 * Where each redirect object and its two strings sit in the file text. The
 * objects are found by scanning the "redirects" array with strings skipped, so
 * a brace or bracket inside a route string (`:id(\\d{2})`) is not a boundary.
 */
function locateRules(text, redirects) {
  const located = [];
  let depth = 0;
  let start = -1;
  const array = text.indexOf("[", text.search(/"redirects"\s*:/));
  for (let i = array; i !== -1 && i < text.length; i++) {
    const char = text[i];
    if (char === '"') i = stringEnd(text, i);
    else if (char === "{" || char === "[") {
      if (depth++ === 1) start = i;
    } else if (char === "}" || char === "]") {
      if (--depth === 1) {
        const end = i + 1;
        const source = locateString(text, start, end, "source");
        const destination = locateString(text, start, end, "destination");
        located.push({
          start,
          end,
          source,
          destination,
          value: {
            source: JSON.parse(text.slice(source.start, source.end)),
            destination: JSON.parse(text.slice(destination.start, destination.end)),
          },
        });
      }
      if (depth === 0) break;
    }
  }
  if (located.length !== redirects.length)
    throw new Error(`found ${located.length} objects for ${redirects.length} redirects`);
  located.forEach((rule, i) => {
    if (
      rule.value.source !== redirects[i].source ||
      rule.value.destination !== redirects[i].destination
    )
      throw new Error(`redirect #${i} (${redirects[i].source}) is not where the text has it`);
  });
  return located;
}

/** The span of a whole object, with its line and the comma that separates it. */
function objectSpan(text, { start, end }) {
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const from = /^\s*$/.test(text.slice(lineStart, start)) ? lineStart : start;
  const after = /^\s*,[^\S\n]*\n?/.exec(text.slice(end));
  if (after) return [from, end + after[0].length];
  // The last element: drop the comma before it instead.
  const before = /,\s*$/.exec(text.slice(0, from));
  return [before ? before.index : from, end];
}

const oneLine = (rule) =>
  `{ ${Object.entries(rule)
    .map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`)
    .join(", ")} }`;

function write() {
  const text = readFileSync(VERCEL_JSON, "utf8");
  const { redirects } = JSON.parse(text);
  const located = locateRules(text, redirects);
  const edits = [];
  // Runs of adjacent rules to delete, as [first, last] indexes. A run is
  // deleted as one span, so it takes one separating comma: two spans of
  // adjacent last entries would both claim the comma between them.
  const removals = [];

  redirects.forEach((rule, i) => {
    const where = located[i];
    // Twins are re-inserted below from the HTML rule they belong to.
    if (
      rule.source.endsWith(MARKDOWN_ONLY_SUFFIX) ||
      HAND_WRITTEN_MARKDOWN_SOURCES.has(rule.source)
    ) {
      const run = removals.at(-1);
      if (run && run[1] === i - 1) run[1] = i;
      else removals.push([i, i]);
      return;
    }
    const [plain] = stripMarkdownSuffixes([rule]);
    const rules = withMarkdownSuffix(plain, { basePath: "" });
    const target = rules.at(-1);
    if (target.source !== rule.source)
      edits.push({ ...where.source, text: JSON.stringify(target.source) });
    if (target.destination !== rule.destination)
      edits.push({ ...where.destination, text: JSON.stringify(target.destination) });
    if (rules.length === 2) {
      const lineStart = text.lastIndexOf("\n", where.start - 1) + 1;
      const indent = text.slice(lineStart, where.start);
      edits.push({
        start: where.start,
        end: where.start,
        text: `${oneLine(rules[0])},\n${/^\s*$/.test(indent) ? indent : ""}`,
      });
    }
  });

  for (const [first, last] of removals) {
    const [start, end] = objectSpan(text, { start: located[first].start, end: located[last].end });
    edits.push({ start, end, text: "" });
  }

  let next = text;
  for (const edit of edits.sort((a, b) => b.start - a.start || b.end - a.end)) {
    next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
  }
  JSON.parse(next); // never write a file Vercel cannot read
  if (next !== text) writeFileSync(VERCEL_JSON, next);

  const local = join(REPO_ROOT, "node_modules", ".bin", "oxfmt");
  const [command, args] = existsSync(local) ? [local, []] : ["corepack", ["pnpm", "exec", "oxfmt"]];
  execFileSync(command, [...args, "apps/docs/vercel.json"], { cwd: REPO_ROOT, stdio: "inherit" });
}

const mode = process.argv.includes("--write")
  ? "write"
  : process.argv.includes("--check")
    ? "check"
    : null;
if (!mode) {
  console.error("Usage: node scripts/sync-markdown-redirects.mjs --write | --check");
  process.exit(2);
}
if (mode === "write") {
  const { redirects } = JSON.parse(readFileSync(VERCEL_JSON, "utf8"));
  const errors = conventionErrors(
    redirects.filter((rule) => !HAND_WRITTEN_MARKDOWN_SOURCES.has(rule.source)),
  );
  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  write();
}
if (!check()) process.exit(1);
