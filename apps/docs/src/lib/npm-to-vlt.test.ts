import assert from "node:assert/strict";
import test from "node:test";

import { npmToVlt } from "./npm-to-vlt";

const cases: [npm: string, vlt: string][] = [
  ["npm install", "vlt install"],
  ["npm install prisma --save-dev", "vlt install prisma --save-dev"],
  ["npm i pg", "vlt install pg"],
  ["npm uninstall pg", "vlt uninstall pg"],
  ["npm init -y", "vlt init"],
  ["npm run dev", "vlt run dev"],
  ["npm start", "vlt run start"],
  ["npm test", "vlt run test"],
  ["npm pkg set type=module", "vlt pkg set type=module"],
  ["npm create prisma@latest", "vlt create prisma@latest"],
  [
    "npm create vite@latest app -- --template react",
    "vlt create vite@latest app -- --template react",
  ],
  ["npm create prisma@latest --yes", "vlt create --yes prisma@latest"],
  ["npx prisma contract emit", "vlx prisma contract emit"],
  ["npx prisma init --db", "vlx prisma init -- --db"],
  ["npx -p typescript tsc --init", "vlx --package=typescript tsc -- --init"],
  // Every command of a chain is converted.
  ["npm install && npm run dev", "vlt install && vlt run dev"],
  ["cd app && npx prisma init --db", "cd app && vlx prisma init -- --db"],
  // One command per line, and commands continued over lines.
  ["npm install pg\nnpx tsc --init", "vlt install pg\nvlx tsc -- --init"],
  ["npx prisma init \\\n  --db \\\n  --name app", "vlx prisma init -- \\\n  --db \\\n  --name app"],
  ["npx --yes -p typescript tsc --init", "vlx --yes --package=typescript tsc -- --init"],
  ["npx -y create-db@latest --json", "vlx --yes create-db@latest -- --json"],
  ["npx -p typescript --yes tsc --init", "vlx --yes --package=typescript tsc -- --init"],
  ["npx -p typescript -- tsc --init", "vlx --package=typescript tsc -- --init"],
  ["npx prisma db seed -- --arg1 value1", "vlx prisma db seed -- -- --arg1 value1"],
  ["npm create --yes prisma@latest -- --name x", "vlt create --yes prisma@latest -- --name x"],
  ['npx prisma "--help"', 'vlx prisma -- "--help"'],
  ["npm init --yes", "vlt init"],
  ["npx prisma init | head -n 1", "vlx prisma init | head -n 1"],
  ['npx prisma "--help"\nnpm install "pg"', 'vlx prisma -- "--help"\nvlt install "pg"'],
  ["npm add db@./generated/prisma", "vlt install db@./generated/prisma"],
  // `prisma` in a command substitution, or run through a script.
  [
    'curl "$(npx prisma dev url my-app.gateway)"',
    'curl "$(vlx prisma dev url my-app.gateway)"',
  ],
  [
    'dir="$(npx prisma migration new --name split-name)" && ls "$dir"',
    'dir="$(vlx prisma migration new -- --name split-name)" && ls "$dir"',
  ],
  [
    'npx prisma db sign --db "$(npx prisma dev url my-app.database)"',
    'vlx prisma db sign -- --db "$(vlx prisma dev url my-app.database)"',
  ],
  [
    "hash=$(npx prisma contract emit --json | jq -r .hash)",
    "hash=$(vlx prisma contract emit -- --json | jq -r .hash)",
  ],
  [
    "npx prisma db sign $(npx prisma dev url a --environment t)",
    "vlx prisma db sign $(vlx prisma dev url a -- --environment t)",
  ],
  ["x=$(npx prisma dev url a | head -n 1)", "x=$(vlx prisma dev url a | head -n 1)"],
  // `dotenv`, which `env` runs, takes what follows another `--` for the command.
  [
    "npm run env -- npx prisma migrate dev --name init",
    "vlt run env -- vlx prisma migrate dev --name init",
  ],
  // Quoted text and comments are left alone.
  ['npx cowsay "-hi && npm install x"', 'vlx cowsay -- "-hi && npm install x"'],
  ["# Don't run\nnpm install 'pkg'", "# Don't run\nvlt install 'pkg'"],
  ['npx cowsay "hello - world"', 'vlx cowsay "hello - world"'],
  ['npx cowsay "hi && npm install x"', 'vlx cowsay "hi && npm install x"'],
  ["npx cowsay 'a - b' --eyes oo", "vlx cowsay 'a - b' -- --eyes oo"],
  // Other commands are left alone.
  ["docker compose up -d", "docker compose up -d"],
  ["deno install npm:prisma@prev", "deno install npm:prisma@prev"],
];

for (const [npm, vlt] of cases) {
  test(`npmToVlt converts ${JSON.stringify(npm)}`, () => {
    assert.equal(npmToVlt(npm), vlt);
  });
}

test("npmToVlt leaves out npx options that vlx does not have", () => {
  assert.equal(npmToVlt("npx -p better-sqlite3 -p prisma prisma studio"), undefined);
  assert.equal(npmToVlt("npx --yes -p a -p b tool"), undefined);
  assert.equal(npmToVlt("npx -p a x && npx -p b -p c y"), undefined);
  assert.equal(npmToVlt("npx --registry https://r.example -p a -p b x"), undefined);
});
