import assert from "node:assert/strict";
import test from "node:test";
import { highlightLines, languageFor } from "./highlight";

test("languageFor picks the grammar from the file name", () => {
  assert.equal(languageFor("src/prisma/contract.prisma"), "prisma");
  assert.equal(languageFor("scripts/setup.sh"), "bash");
  assert.equal(languageFor("Terminal"), "bash");
  assert.equal(languageFor("prisma.config.ts"), "typescript");
  assert.equal(languageFor("src/prisma/db.ts"), "typescript");
});

test("highlightLines returns one token list per line, text unchanged", () => {
  const code = "import postgres from 'x';\n\nexport const db = postgres();";
  const lines = highlightLines(code, "typescript");
  assert.equal(lines.length, 3);
  assert.deepEqual(lines[1], []);
  assert.equal(lines.map((line) => line.map((token) => token.content).join("")).join("\n"), code);
});

test("highlightLines colours keywords and strings with Eclipse's palette", () => {
  const [line] = highlightLines("import x from 'y';", "typescript");
  const colours = (content: string) => {
    const token = line.find((token) => token.content.includes(content));
    return [token?.light?.toLowerCase(), token?.dark?.toLowerCase()];
  };
  assert.deepEqual(colours("import"), ["#bb2059", "#ff84ac"]);
  assert.deepEqual(colours("y"), ["#145ac3", "#87c3ff"]);
});

test("highlightLines marks comments italic and nothing else", () => {
  const [line] = highlightLines("const a = 1; // note", "typescript");
  const comment = line.find((token) => token.content.includes("note"));
  const keyword = line.find((token) => token.content === "const");
  assert.equal(comment?.italic, true);
  assert.equal(keyword?.italic, false);
});

test("highlightLines handles a shell command", () => {
  const [line] = highlightLines("npm install @prisma/orm-postgres", "bash");
  assert.equal(line.map((token) => token.content).join(""), "npm install @prisma/orm-postgres");
});
