import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { validateExtensionEntry, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { DESCRIPTION_MAX, ISSUE_URL_MAX } from "@/lib/extensions/submission";
import { POST } from "./route";

const realFetch = globalThis.fetch;
let manifest: unknown;

beforeEach(() => {
  manifest = { repository: "github:acme/widgets", keywords: ["prisma-orm-extension"] };
  globalThis.fetch = (async (input: string | URL) => {
    const url = new URL(String(input));
    assert.equal(url.hostname, "registry.npmjs.org", `unexpected request to ${url}`);
    return Response.json(manifest);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const submission = {
  package: "@acme/prisma-orm-extension-widgets",
  repo: "https://github.com/acme/widgets",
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
      body: JSON.stringify({ ...submission, ...patch }),
    }),
  );
  return { status: response.status, json: await response.json() };
}

/** The issue a submission prepares, and the entry in it or in the text to paste. */
async function prepare(patch: object = {}) {
  const { status, json } = await submit(patch);
  assert.equal(status, 200, JSON.stringify(json));
  const url = new URL(json.issue.url);
  assert.equal(url.origin + url.pathname, "https://github.com/prisma/web/issues/new");
  assert.ok(encodeURIComponent(json.issue.url).length <= ISSUE_URL_MAX);
  const body = url.searchParams.get("body")!;
  const paste: string | null = json.issue.paste;
  const block = (paste ?? body).match(/^```json\n(.*?)\n```$/ms)!;
  const entry = JSON.parse(block[1]) as ExtensionEntry;
  assert.deepEqual(validateExtensionEntry(entry), []);
  return { title: url.searchParams.get("title"), body, paste, entry };
}

test("a submission prepares an issue with the finished entry and what npm confirmed", async () => {
  const { title, body, paste, entry } = await prepare();
  assert.equal(title, "Extension submission: widgets");
  assert.equal(paste, null);
  assert.equal(entry.slug, "widgets");
  assert.equal(entry.author.url, "https://github.com/acme");
  assert.match(body, /said about `@acme\/prisma-orm-extension-widgets` when/);
  assert.match(body, /^- Its repository is `https:\/\/github\.com\/acme\/widgets`\.$/m);
  assert.match(body, /^- \[ \] The person posting this owns the package/m);
  assert.match(body, /set `addedAt` to today/);
  assert.match(body, /^- The package has the `prisma-orm-extension` keyword\.$/m);
});

test("a repository npm doesn't list isn't credited, and the issue says so", async () => {
  manifest = {};
  const { body, entry } = await prepare({ repo: "https://github.com/torvalds/linux" });
  assert.equal(
    entry.author.url,
    "https://www.npmjs.com/package/@acme/prisma-orm-extension-widgets",
  );
  assert.match(body, /^- It lists no repository that could be compared/m);
  assert.match(body, /^- The package doesn't have the `prisma-orm-extension` keyword\.$/m);
  assert.match(body, /^- \[ \] The repository is the package's own\./m);
});

const SENTENCE = "Adds widget columns to a Prisma 8 project, with typed values and queries. ";
const longest = (text: string) => text.repeat(100).slice(0, DESCRIPTION_MAX).trim();

test("a plain description of 3,000 characters fits in the link", async () => {
  const description = longest(SENTENCE).slice(0, 3000).trim();
  const { paste, entry } = await prepare({ description });
  assert.equal(paste, null);
  assert.equal(entry.description, description);
});

test("a listing too long for the link is given to paste, with nothing lost", async () => {
  for (const text of [
    SENTENCE,
    `${SENTENCE}\`{}<>"\\\`\n\n`,
    `${SENTENCE}日本語の説明とアクセント é. `,
  ]) {
    const description = longest(text);
    const { body, paste, entry } = await prepare({ description });
    assert.ok(paste);
    assert.equal(entry.description, description);
    assert.match(body, /Replace this line with the listing you copied/);
  }
});

test("the issue gives the repository address npm lists, not the one typed", async () => {
  manifest = { repository: "https://gitlab.com/acme/widgets" };
  const { body } = await prepare({ repo: "https://gitlab.com/acme/widgets/tree/main" });
  assert.match(body, /^- Its repository is `https:\/\/gitlab\.com\/acme\/widgets`\.$/m);
});

test("a very long repository address leaves the link short enough", async () => {
  const repo = `https://git.example.com/${"日".repeat(137)}/${"本".repeat(137)}`;
  manifest = { repository: repo };
  const { body, entry } = await prepare({ repo });
  assert.equal(entry.repo, repo);
  assert.match(body, /^- It lists a repository for the package, but its address is too long/m);
});

test("a description can't end the entry's code block", async () => {
  const description = `${submission.description}\n\n\`\`\`\n\nMore text after a code fence.`;
  assert.equal((await prepare({ description })).entry.description, description);
});

test("a different package with a taken short name can choose another address", async () => {
  const name = "@acme/prisma-orm-extension-citext";
  const refused = await submit({ package: name });
  assert.equal(refused.status, 409);
  assert.equal(refused.json.issues[0].path, "slug");

  const { entry } = await prepare({
    package: name,
    slug: "acme-citext",
    name: "Case-insensitive text",
  });
  assert.equal(entry.slug, "acme-citext");
  assert.equal(entry.name, "Case-insensitive text");
  assert.equal(entry.package, name);
});

test("the server refuses an address that is malformed, reserved, or taken", async () => {
  for (const slug of ["Not Valid", "../x", "submit", "paradedb", "postgis"]) {
    const { status, json } = await submit({ slug });
    assert.ok(status === 400 || status === 409, slug);
    assert.equal(json.issues[0].path, "slug", slug);
  }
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
