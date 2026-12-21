import "./visuals.css";
import { Children, isValidElement, type ReactNode } from "react";
import { SplitPanels } from "./SplitPanels";

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/**
 * The code of the fenced blocks passed as children. The code is written in the MDX, so the
 * post's text renditions include it; the panels show it with their own highlighting.
 */
function codeBlocks(children: ReactNode, expected: number) {
  const blocks = Children.toArray(children)
    .filter(isValidElement)
    .map((block) => textOf(block).replace(/\n+$/, ""));
  if (blocks.length !== expected)
    throw new Error(`Expected ${expected} code blocks in the panels, found ${blocks.length}`);
  return blocks;
}

/** A Prisma schema and the contract generated from it, side by side. Children: the two code blocks. */
export function ContractPanels({ children }: { children: ReactNode }) {
  const [schema, contract] = codeBlocks(children, 2);
  return (
    <SplitPanels
      initial={58}
      left={{ file: "contract.prisma", language: "prisma", highlight: [4], code: schema }}
      right={{
        file: "contract.json",
        language: "json",
        highlight: [3, 4, 5, 6, 7, 8, 9],
        code: contract,
      }}
    />
  );
}

/** A migration and the first of its operations, side by side. Children: the two code blocks. */
export function MigrationPanels({ children }: { children: ReactNode }) {
  const [migration, operations] = codeBlocks(children, 2);
  return (
    <SplitPanels
      initial={44}
      left={{ file: "migration.ts", language: "typescript", highlight: [1], code: migration }}
      right={{
        file: "ops.json",
        note: "Step 1 of 7",
        language: "json",
        highlight: [
          5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28,
        ],
        code: operations,
      }}
    />
  );
}
