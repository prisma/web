import assert from "node:assert/strict";
import test from "node:test";

import { convertNpmCommand } from "./convert-npm-command";

const deno = "deno install npm:prisma@prev npm:@prisma/client@7";
const start = 'npm pkg set type=module scripts.start="node server.js"';
const deploy = "PRISMA_REGION=us-east-1 npx prisma deploy";

const cases: [npm: string, pm: "npm" | "pnpm" | "yarn" | "bun", converted: string][] = [
  [start, "npm", start],
  [start, "pnpm", 'pnpm pkg set type=module scripts.start="node server.js"'],
  [start, "yarn", start],
  [start, "bun", 'bun pm pkg set type=module scripts.start="node server.js"'],
  ["npm pkg get type", "pnpm", "pnpm pkg get type"],
  ["npm pkg get type", "bun", "bun pm pkg get type"],
  [deno, "npm", deno],
  [deno, "pnpm", deno],
  [deno, "yarn", deno],
  [deno, "bun", deno],
  // Every line of a block is converted.
  [
    "npm init -y\nnpm pkg set type=module\nnpm install pg",
    "pnpm",
    "pnpm init\npnpm pkg set type=module\npnpm add pg",
  ],
  ["npx prisma dev", "pnpm", "pnpm prisma dev"],
  ["npx prisma@latest init", "pnpm", "pnpm dlx prisma@latest init"],
  // Variables set for one command stay in front of it.
  [deploy, "npm", deploy],
  [deploy, "pnpm", "PRISMA_REGION=us-east-1 pnpm prisma deploy"],
  [deploy, "yarn", "PRISMA_REGION=us-east-1 yarn prisma deploy"],
  [deploy, "bun", "PRISMA_REGION=us-east-1 bunx prisma deploy"],
  ['A="x y" npx prisma deploy', "bun", 'A="x y" bunx prisma deploy'],
  ["A=1 npx prisma init", "bun", "A=1 bunx --bun prisma init"],
  ["npx prisma init", "bun", "bunx --bun prisma init"],
  ["A=\"x y\" B='z w' C= npm run dev", "pnpm", "A=\"x y\" B='z w' C= pnpm run dev"],
  ["npm create prisma@latest -- --name x", "pnpm", "pnpm create prisma@latest --name x"],
];

for (const [npm, pm, converted] of cases) {
  test(`convertNpmCommand converts ${JSON.stringify(npm)} to ${pm}`, () => {
    assert.equal(convertNpmCommand(npm, pm), converted);
  });
}
