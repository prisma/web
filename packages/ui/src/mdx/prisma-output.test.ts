import assert from "node:assert/strict";
import test from "node:test";
import { defaultShikiFactory } from "fumadocs-core/highlight/shiki/full";
import { rehypeCode } from "fumadocs-core/mdx-plugins";
import { rehypeCodeOptions } from "./rehype-code-options";
import { transformerPrismaOutputColors } from "./prisma-output";

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const text = (node: HastNode): string =>
  node.type === "text" ? (node.value ?? "") : (node.children ?? []).map(text).join("");

const classes = (node: HastNode): string[] => {
  const value = node.properties?.className ?? node.properties?.class;
  return (Array.isArray(value) ? value : [value ?? ""])
    .flatMap((name) => String(name).split(" "))
    .filter(Boolean);
};

function* elements(node: HastNode): Generator<HastNode> {
  if (node.type === "element") yield node;
  for (const child of node.children ?? []) yield* elements(child);
}

async function highlight(lang: string, code: string): Promise<HastNode> {
  const tree: HastNode = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "pre",
        properties: {},
        children: [
          {
            type: "element",
            tagName: "code",
            properties: { className: [`language-${lang}`] },
            children: [{ type: "text", value: code }],
          },
        ],
      },
    ],
  };
  const transform = (
    rehypeCode as unknown as (options: unknown) => (tree: HastNode) => Promise<void>
  )(rehypeCodeOptions);
  await transform(tree);
  return tree;
}

const OUTPUT = "│  migrations:  migrations\n\n○     abc1234  @contract\n│─╮\n✔ Up to date";

test("a prisma-output block keeps its text and colours its runs by tone, with box-drawing cells inside the coloured spans", async () => {
  const tree = await highlight("prisma-output", OUTPUT);
  assert.equal(text(tree), OUTPUT);
  const toned = [...elements(tree)]
    .filter((node) => classes(node).some((name) => name.startsWith("cli-tone-")))
    .map((node) => [classes(node).join(" "), text(node)]);
  assert.deepEqual(toned, [
    ["cli-tone-structure", "│"],
    ["cli-tone-heading", "migrations:"],
    ["cli-tone-color-1", "○"],
    ["cli-tone-identifier", "abc1234"],
    ["cli-tone-ref", "@"],
    ["cli-tone-emphasis", "contract"],
    ["cli-tone-color-1", "│"],
    ["cli-tone-color-2", "─╮"],
    ["cli-tone-ok", "✔"],
  ]);
  const cells =
    [...elements(tree)].filter((node) => classes(node).includes("cli-tone-color-2"))[0].children ??
    [];
  assert.deepEqual(
    cells.map((cell) => [classes(cell).join(" "), cell.properties?.dataGlyph]),
    [
      ["box-glyph", "─"],
      ["box-glyph", "╮"],
    ],
  );
});

test("a text block with the same content is left uncoloured", async () => {
  const tree = await highlight("text", OUTPUT);
  assert.equal(text(tree), OUTPUT);
  assert.ok(
    ![...elements(tree)].some((node) => classes(node).some((name) => name.startsWith("cli-tone-"))),
  );
});

test("the colours follow the text a transformer before this one left in each line, not the raw source", () => {
  const line = (value: string) => ({
    type: "element" as const,
    tagName: "span",
    properties: { className: ["line"] },
    children: [{ type: "text" as const, value }],
  });
  const code = {
    type: "element" as const,
    tagName: "code",
    properties: {},
    children: [line("✔ Up to date")],
  };
  const context = {
    options: { lang: "prisma-output" },
    source: "✔ Up to date // [!code highlight]\n✘ Removed",
  };
  (transformerPrismaOutputColors().code as (this: unknown, node: unknown) => void).call(
    context,
    code,
  );
  assert.equal(text(code), "✔ Up to date");
  assert.deepEqual(
    [...elements(code)].filter((node) => classes(node).includes("cli-tone-ok")).map(text),
    ["✔"],
  );
});

test("a [!code …] comment in a prisma-output block is handled as in a text block: literal after output, notation for the next line when the line starts with a comment marker", async () => {
  const code =
    "✔ Up to date // [!code highlight]\n✘ Failed # [!code highlight]\n# note [!code highlight]\n✔ Next";
  const lines = (tree: HastNode) =>
    [...elements(tree)].filter((node) => classes(node).includes("line"));
  for (const lang of ["prisma-output", "text"]) {
    const rendered = lines(await highlight(lang, code));
    assert.deepEqual(
      rendered.map(text),
      ["✔ Up to date // [!code highlight]", "✘ Failed # [!code highlight]", "# note", "✔ Next"],
      lang,
    );
    assert.deepEqual(
      rendered.map((line) => classes(line).includes("highlighted")),
      [false, false, false, true],
      lang,
    );
  }
  const ts = lines(await highlight("ts", "const a = 1; // [!code highlight]\nconst b = 2;"));
  assert.deepEqual(ts.map(text), ["const a = 1; ", "const b = 2;"]);
  assert.deepEqual(
    ts.map((line) => classes(line).includes("highlighted")),
    [true, false],
  );
});

test("pages compiled in parallel share fumadocs' highlighter, which has prisma-output and every fence's language loaded", async () => {
  assert.ok(
    !("langAlias" in rehypeCodeOptions),
    "langAlias makes fumadocs build a highlighter per compile",
  );
  const shared = await defaultShikiFactory.getOrInit();
  const page = () =>
    Promise.all([
      highlight("bash", "npx prisma db migrate"),
      highlight("ts", "const a = 1;"),
      highlight("prisma-output", "✔ Up to date"),
    ]);
  for (const [bash, ts, output] of await Promise.all(Array.from({ length: 12 }, page))) {
    for (const [tree, code] of [
      [bash, "npx prisma db migrate"],
      [ts, "const a = 1;"],
    ] as const) {
      assert.equal(text(tree), code);
      const line = [...elements(tree)].find((node) => classes(node).includes("line"));
      assert.ok((line?.children?.length ?? 0) > 1, `${code} was tokenized`);
    }
    assert.ok([...elements(output)].some((node) => classes(node).includes("cli-tone-ok")));
  }
  assert.equal(await defaultShikiFactory.getOrInit(), shared);
  for (const lang of ["prisma-output", "bash", "typescript"]) {
    assert.ok(
      shared.getLoadedLanguages().includes(lang),
      `${lang} is loaded in the shared highlighter`,
    );
  }
});
