import assert from "node:assert/strict";
import test from "node:test";

import { blogListingTitle, blogSeriesTitle } from "./blog-metadata";
import { getSeriesMetadata, seriesRegistry } from "./series-registry";

/** Longest series page <title> that search results show in full. */
const MAX_TITLE_LENGTH = 70;

/**
 * Series whose name runs past 70 characters with the " | Prisma Blog" suffix:
 * the heading each page shows, and the shorter name its <title> uses.
 */
const SHORTENED = {
  "fullstack-nextjs-graphql-prisma": {
    heading: "Building a fullstack app using TypeScript, PostgreSQL, Next.js, GraphQL and Prisma",
    title: "Fullstack app with Next.js, GraphQL, PostgreSQL & Prisma | Prisma Blog",
  },
  "postgres-features": {
    heading: "Postgres features you can reach for instead of more infrastructure",
    title: "Postgres features instead of more infrastructure | Prisma Blog",
  },
  "backend-prisma-typescript-orm-with-postgresql": {
    heading: "Building a modern backend with TypeScript, PostgreSQL and Prisma",
    title: "Modern backend with TypeScript, PostgreSQL and Prisma | Prisma Blog",
  },
  "e2e-type-safety-graphql-react": {
    heading: "Build a Fully Type-Safe Application with GraphQL, Prisma & React",
    title: "Type-safe app with GraphQL, Prisma and React | Prisma Blog",
  },
  "nestjs-prisma-rest-api": {
    heading: "Building a REST API with NestJS, PostgreSQL, Swagger and Prisma",
    title: "REST API with NestJS, PostgreSQL, Swagger and Prisma | Prisma Blog",
  },
  "rust-to-typescript-migration-journey": {
    heading: "Prisma ORM: The Complete Rust-to-TypeScript Migration Journey",
    title: "Prisma ORM: the Rust-to-TypeScript migration journey | Prisma Blog",
  },
} as const;

test(`every series page <title> is ${MAX_TITLE_LENGTH} characters or less`, () => {
  for (const key of Object.keys(seriesRegistry)) {
    const title = blogSeriesTitle(getSeriesMetadata(key));
    assert.ok(
      title.length <= MAX_TITLE_LENGTH,
      `${key}: "${title}" is ${title.length} characters; set a shorter searchTitle`,
    );
  }
});

test("long series names get a short <title> and keep their heading", () => {
  for (const [key, expected] of Object.entries(SHORTENED)) {
    const meta = getSeriesMetadata(key);
    assert.equal(meta.title, expected.heading, `${key}: heading changed`);
    assert.equal(blogSeriesTitle(meta), expected.title, `${key}: <title>`);
  }
});

test("series without a search title use their heading in the <title>", () => {
  for (const key of Object.keys(seriesRegistry)) {
    const meta = getSeriesMetadata(key);
    if (meta.searchTitle !== undefined) continue;
    assert.equal(blogSeriesTitle(meta), blogListingTitle(meta.title), key);
  }
});
