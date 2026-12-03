import assert from "node:assert/strict";
import test from "node:test";
import { rehypeCode } from "fumadocs-core/mdx-plugins";
import { rehypeCodeOptions } from "./rehype-code-options";
import { transformerTerminalColors } from "./terminal-output";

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
  return Array.isArray(value)
    ? value.map(String)
    : String(value ?? "")
        .split(" ")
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

test("a terminal block keeps its text and colours its runs by tone, with box-drawing cells inside the coloured spans", async () => {
  const tree = await highlight("terminal", OUTPUT);
  assert.equal(text(tree), OUTPUT);
  const toned = [...elements(tree)]
    .filter((node) => classes(node).some((name) => name.startsWith("terminal-")))
    .map((node) => [classes(node).join(" "), text(node)]);
  assert.deepEqual(toned, [
    ["terminal-structure", "│"],
    ["terminal-heading", "migrations:"],
    ["terminal-color-1", "○"],
    ["terminal-identifier", "abc1234"],
    ["terminal-ref", "@"],
    ["terminal-emphasis", "contract"],
    ["terminal-color-1", "│"],
    ["terminal-color-2", "─╮"],
    ["terminal-ok", "✔"],
  ]);
  const cells =
    [...elements(tree)].filter((node) => classes(node).includes("terminal-color-2"))[0].children ??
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
    ![...elements(tree)].some((node) => classes(node).some((name) => name.startsWith("terminal-"))),
  );
});

test("a terminal block whose lines no longer match its source is left uncoloured", () => {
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
  const context = { options: { lang: "terminal" }, source: "✘ Removed\n✔ Up to date" };
  (transformerTerminalColors().code as (this: unknown, node: unknown) => void).call(context, code);
  assert.deepEqual(code.children, [line("✔ Up to date")]);
});

test("pages compiled in parallel each highlight bash, ts and terminal fences", async () => {
  const page = () =>
    Promise.all([
      highlight("bash", "npx prisma db migrate"),
      highlight("ts", "const a = 1;"),
      highlight("terminal", "✔ Up to date"),
    ]);
  for (const [bash, ts, terminal] of await Promise.all(Array.from({ length: 12 }, page))) {
    for (const [tree, code] of [
      [bash, "npx prisma db migrate"],
      [ts, "const a = 1;"],
    ] as const) {
      assert.equal(text(tree), code);
      const line = [...elements(tree)].find((node) => classes(node).includes("line"));
      assert.ok((line?.children?.length ?? 0) > 1, `${code} was tokenized`);
    }
    assert.ok([...elements(terminal)].some((node) => classes(node).includes("terminal-ok")));
  }
});
