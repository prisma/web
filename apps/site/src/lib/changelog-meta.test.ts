import assert from "node:assert/strict";
import test from "node:test";
import {
  FILTER_ORDER,
  categoriesForTags,
  categoryForTags,
  detailedSlugs,
  sortCategories,
  splitReleaseTitle,
} from "./changelog-meta";

test("an entry belongs to every product area its tags name", () => {
  assert.deepEqual(categoriesForTags(["Prisma", "Prisma Compute", "Prisma Postgres"]), [
    "compute",
    "postgres",
  ]);
  assert.deepEqual(categoriesForTags(["Prisma ORM", "Prisma Postgres", "Prisma Studio"]), [
    "studio",
    "postgres",
    "orm",
  ]);
});

test("the colouring area is the most specific one", () => {
  assert.equal(categoryForTags(["Prisma ORM", "Prisma Postgres"]), "postgres");
  assert.equal(categoryForTags(["Prisma Postgres", "Prisma Compute"]), "compute");
  assert.equal(categoryForTags(["Accelerate", "Pulse"]), "postgres");
});

test("tags that name no product are platform-wide", () => {
  assert.deepEqual(categoriesForTags(["Prisma", "REST API"]), ["platform"]);
  // "Platform" contains "orm"; it must not read as an ORM tag.
  assert.deepEqual(categoriesForTags(["Prisma Compute", "Platform"]), ["compute"]);
  assert.deepEqual(categoriesForTags(["Platform"]), ["platform"]);
  assert.deepEqual(categoriesForTags(), ["platform"]);
  assert.equal(categoryForTags(["MCP"]), "platform");
});

test("products always display as Compute, Postgres, ORM, Studio", () => {
  assert.deepEqual(sortCategories(["studio", "postgres", "orm", "compute"]), [
    "compute",
    "postgres",
    "orm",
    "studio",
  ]);
  assert.deepEqual(sortCategories(["platform", "orm"]), ["orm", "platform"]);
  assert.deepEqual(FILTER_ORDER, ["compute", "postgres", "orm", "studio"]);
});

test("ORM release titles split into a title and a version", () => {
  assert.deepEqual(splitReleaseTitle("Prisma ORM v6.15.0: AI guardrails prevent database resets"), {
    title: "AI guardrails prevent database resets",
    ormVersion: "6.15.0",
  });
  assert.deepEqual(splitReleaseTitle("Prisma ORM v7.3.0: fast and small query compilers"), {
    title: "Fast and small query compilers",
    ormVersion: "7.3.0",
  });
  assert.equal(
    splitReleaseTitle("Prisma ORM v6.18.0: prisma init now creates prisma.config.ts").title,
    "prisma init now creates prisma.config.ts",
  );
  assert.deepEqual(splitReleaseTitle("Prisma Compute is now generally available"), {
    title: "Prisma Compute is now generally available",
  });
});

test("detailedSlugs covers the latest releases overall and per product filter", () => {
  const entries = [
    { slug: "a", categories: ["orm" as const] },
    { slug: "b", categories: ["orm" as const] },
    { slug: "c", categories: ["orm" as const] },
    { slug: "d", categories: ["studio" as const] },
  ];
  assert.deepEqual([...detailedSlugs(entries, 2)].sort(), ["a", "b", "d"]);
});
