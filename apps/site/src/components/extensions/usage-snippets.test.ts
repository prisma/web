import assert from "node:assert/strict";
import test from "node:test";
import { extensions, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { getUsageSnippets } from "./usage-snippets";

const bySlug = (slug: string) => extensions.find((entry) => entry.slug === slug)!;
const code = (entry: ExtensionEntry) =>
  getUsageSnippets(entry)
    .map((snippet) => snippet.code)
    .join("\n");

test("a module of a shared package is imported from its own folder", () => {
  const example = code({
    ...bySlug("pgvector"),
    slug: "pg-trgm",
    package: "@prisma/orm-postgres-contrib",
    module: "pg_trgm",
  });
  assert.match(example, /import pgTrgm from '@prisma\/orm-postgres-contrib\/pg_trgm\/control';/);
  assert.match(example, /import pgTrgm from '@prisma\/orm-postgres-contrib\/pg_trgm\/runtime';/);
  assert.match(example, /extensions: \[pgTrgm\]/);
});

test("every Prisma listing has a setup example", () => {
  for (const entry of extensions.filter(({ source }) => source === "official")) {
    assert.ok(getUsageSnippets(entry).length > 0, entry.slug);
  }
});

test("Supabase keeps the migration step as a database, and database packages have none", () => {
  const registers = (slug: string) =>
    getUsageSnippets(bySlug(slug)).some((snippet) => snippet.registersExtension);
  assert.equal(registers("supabase"), true);
  assert.equal(registers("pgvector"), true);
  assert.equal(registers("mysql"), false);
});

test("an integration has its own setup, not a pack's config and client registration", () => {
  const example = code(bySlug("better-auth"));
  assert.match(example, /prismaAdapter\(db\)/);
  assert.doesNotMatch(example, /orm-better-auth\/(control|runtime)/);
});
