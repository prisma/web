import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { communityExtensions, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { POST } from "./route";

const realFetch = globalThis.fetch;
const realToken = process.env.GITHUB_EXTENSIONS_TOKEN;

type Sent = { method: string; path: string; body: Record<string, string> };
let sent: Sent[];
let manifest: unknown;
let registry: ExtensionEntry[];
let address = 0;

beforeEach(() => {
  sent = [];
  manifest = {};
  registry = communityExtensions;
  process.env.GITHUB_EXTENSIONS_TOKEN = "fake";
  globalThis.fetch = (async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "registry.npmjs.org") return Response.json(manifest);
    assert.equal(url.hostname, "api.github.com", `unexpected request to ${url}`);
    const method = init.method ?? "GET";
    if (method !== "GET") {
      sent.push({ method, path: url.pathname, body: JSON.parse(String(init.body)) });
    }
    if (url.pathname.endsWith("/pulls")) {
      return Response.json({ html_url: "https://github.com/prisma/web/pull/1", number: 1 });
    }
    if (url.pathname.includes("/contents/") && method === "GET") {
      const content = Buffer.from(JSON.stringify(registry)).toString("base64");
      return Response.json({ content, sha: "abc" });
    }
    return Response.json({ object: { sha: "def" } });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  if (realToken === undefined) delete process.env.GITHUB_EXTENSIONS_TOKEN;
  else process.env.GITHUB_EXTENSIONS_TOKEN = realToken;
});

const submission = {
  package: "@acme/prisma-orm-extension-widgets",
  repo: "https://github.com/torvalds/linux",
  tldr: "Adds widget columns to every PostgreSQL table.",
  description:
    "Adds widget columns to a Prisma 8 project, with typed values, indexes and queries for them.",
  databases: ["postgresql"],
  authorName: "Acme",
  level: "preview",
};

async function submit(patch: object = {}) {
  const response = await POST(
    new Request("https://www.prisma.io/api/extensions/submit", {
      method: "POST",
      headers: { origin: "https://www.prisma.io", "x-forwarded-for": `10.0.0.${++address}` },
      body: JSON.stringify({ ...submission, ...patch }),
    }),
  );
  return { status: response.status, json: await response.json() };
}

function opened() {
  const commit = sent.find(({ path }) => path.includes("/contents/"))!.body;
  const pull = sent.find(({ path }) => path.endsWith("/pulls"))!.body;
  const entries = JSON.parse(
    Buffer.from(commit.content, "base64").toString("utf8"),
  ) as ExtensionEntry[];
  return { commit, pull, entries };
}

test("a repository npm doesn't list gets its owner no mention and no author link", async () => {
  assert.equal((await submit()).status, 200);
  const { pull, entries } = opened();
  assert.doesNotMatch(pull.body, /torvalds/);
  const entry = entries.find(({ slug }) => slug === "widgets")!;
  assert.equal(
    entry.author.url,
    "https://www.npmjs.com/package/@acme/prisma-orm-extension-widgets",
  );
});

test("a repository npm lists gets its owner the mention and the author link", async () => {
  manifest = { repository: "github:acme/widgets", keywords: ["prisma-orm-extension"] };
  assert.equal((await submit({ repo: "https://github.com/acme/widgets" })).status, 200);
  const { pull, entries } = opened();
  assert.match(pull.body, /^@acme: npm lists your repository for this package/m);
  const entry = entries.find(({ slug }) => slug === "widgets")!;
  assert.equal(entry.author.url, "https://github.com/acme");
});

test("a package that isn't marked as an extension gets nobody mentioned or credited", async () => {
  manifest = { repository: "github:chalk/chalk" };
  assert.equal(
    (await submit({ package: "chalk", repo: "https://github.com/chalk/chalk" })).status,
    200,
  );
  const { pull, entries } = opened();
  assert.doesNotMatch(pull.body, /@/);
  assert.equal(
    entries.find(({ slug }) => slug === "chalk")!.author.url,
    "https://www.npmjs.com/package/chalk",
  );
});

test("nothing typed as free text reaches the commit message, title, or description", async () => {
  manifest = { repository: "github:acme/widgets", keywords: ["prisma-orm-extension"] };
  const typed = "@torvalds fixes prisma/web#1 for @octocat and everyone else";
  const { status } = await submit({
    repo: "https://github.com/acme/widgets/issues/1?x=@torvalds",
    name: "Widgets by torvalds",
    tldr: typed,
    description: `${submission.description} ${typed}`,
    authorName: "@torvalds",
  });
  assert.equal(status, 200);
  const { commit, pull } = opened();
  for (const text of [commit.message, pull.title, pull.body]) {
    assert.doesNotMatch(text, /torvalds|octocat|#1|issues\/1/);
  }
  assert.equal((await submit({ repo: "https://acme.dev/x @torvalds" })).status, 400);
});

test("a different package with a taken short name can choose another address", async () => {
  const name = "@acme/prisma-orm-extension-citext";
  const refused = await submit({ package: name });
  assert.equal(refused.status, 409);
  assert.equal(refused.json.issues[0].path, "slug");
  assert.equal(sent.length, 0);

  const { status, json } = await submit({
    package: name,
    slug: "acme-citext",
    name: "Case-insensitive text",
  });
  assert.equal(status, 200);
  assert.equal(json.slug, "acme-citext");
  const { entries } = opened();
  const entry = entries.find(({ slug }) => slug === "acme-citext")!;
  assert.equal(entry.name, "Case-insensitive text");
  assert.equal(entry.package, name);
});

test("the server refuses an address that is malformed, reserved, or taken on main", async () => {
  registry = [...communityExtensions, { ...communityExtensions[0]!, slug: "fresh", package: "f" }];
  for (const slug of ["Not Valid", "../x", "submit", "paradedb", "postgis", "fresh"]) {
    const { status, json } = await submit({ slug });
    assert.ok(status === 400 || status === 409, slug);
    assert.equal(json.issues[0].path, "slug", slug);
  }
  assert.equal(sent.length, 0);
});

test("the same package again is already listed, whatever address it asks for", async () => {
  const { status, json } = await submit({
    package: "prisma-orm-extension-citext",
    slug: "my-citext",
  });
  assert.equal(status, 409);
  assert.deepEqual(json.issues, [
    { path: "package", message: "prisma-orm-extension-citext is already listed." },
  ]);
});
