import assert from "node:assert/strict";
import test from "node:test";

import { convertNpmCommand } from "./convert-npm-command";

const deno = "deno install npm:prisma@prev npm:@prisma/client@7";
const substitution = 'curl "$(npx prisma dev url my-app.gateway)"';
const viaScript = "npm run env -- npx prisma migrate dev --name init";
const folder = "npm add db@./generated/prisma";
const start = 'npm pkg set type=module scripts.start="node server.js"';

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
  // pnpm must not ask about esbuild's build script.
  [
    "npx prisma@latest init --yes",
    "pnpm",
    "pnpm --config.ignore-scripts=true dlx prisma@latest init --yes",
  ],
  ["npx prisma@latest init", "yarn", "yarn dlx prisma@latest init"],
  ["npx prisma@prev init", "pnpm", "pnpm dlx prisma@prev init"],
  ["npx create-db@latest", "pnpm", "pnpm dlx create-db@latest"],
  // `prisma` in a command substitution.
  [substitution, "npm", substitution],
  [substitution, "pnpm", 'curl "$(pnpm prisma dev url my-app.gateway)"'],
  [substitution, "yarn", 'curl "$(yarn run --silent prisma dev url my-app.gateway)"'],
  [substitution, "bun", 'curl "$(bunx prisma dev url my-app.gateway)"'],
  [
    `${substitution}\nnpx prisma dev stop`,
    "pnpm",
    'curl "$(pnpm prisma dev url my-app.gateway)"\npnpm prisma dev stop',
  ],
  // `prisma` run through a script.
  [viaScript, "npm", viaScript],
  [viaScript, "pnpm", "pnpm run env -- pnpm prisma migrate dev --name init"],
  [viaScript, "yarn", "yarn env yarn prisma migrate dev --name init"],
  [viaScript, "bun", "bun run env bunx prisma migrate dev --name init"],
  ["npm run env -- npx prisma", "pnpm", "pnpm run env -- pnpm prisma"],
  // A folder added under a name of its own.
  [folder, "npm", folder],
  [folder, "pnpm", "pnpm add db@link:./generated/prisma"],
  [folder, "yarn", "yarn add db@link:./generated/prisma"],
  [folder, "bun", "bun add db@./generated/prisma"],
  ["npm create prisma@latest -- --name x", "pnpm", "pnpm create prisma@latest --name x"],
];

for (const [npm, pm, converted] of cases) {
  test(`convertNpmCommand converts ${JSON.stringify(npm)} to ${pm}`, () => {
    assert.equal(convertNpmCommand(npm, pm), converted);
  });
}
