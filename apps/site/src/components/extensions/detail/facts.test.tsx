import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { formatAddedAt, getFacts, getLinks } from "./facts";

const entry = (overrides: Partial<ExtensionEntry> = {}) =>
  ({
    slug: "example",
    name: "example",
    package: "prisma-orm-extension-example",
    source: "community",
    level: "early-access",
    tldr: "An example.",
    description: "An example.",
    databases: ["postgresql"],
    tags: [],
    repo: "https://github.com/someone/example",
    author: { name: "Someone", url: "https://github.com/someone" },
    addedAt: "2026-09-09",
    ...overrides,
  }) as ExtensionEntry;

test("formatAddedAt writes the date day first, month in words", () => {
  assert.equal(formatAddedAt("2026-09-09"), "9 September 2026");
  assert.equal(formatAddedAt("2026-12-15"), "15 December 2026");
  assert.equal(formatAddedAt("2027-01-01"), "1 January 2027");
});

test("getLinks gives Source and npm, then Docs and Example when set", () => {
  assert.deepEqual(
    getLinks(entry()).map((link) => link.label),
    ["Source", "npm"],
  );
  const links = getLinks(
    entry({
      docs: "https://www.prisma.io/docs/orm/extensions",
      example: "https://github.com/someone/example-app",
    }),
  );
  assert.deepEqual(
    links.map((link) => link.label),
    ["Source", "npm", "Docs", "Example"],
  );
  // Docs on prisma.io stay on the site; everything else leaves it.
  assert.equal(links.find((link) => link.label === "Docs")?.external, false);
  assert.equal(links.find((link) => link.label === "Example")?.external, true);
});

test("getLinks shows the GitHub mark only for a repository on github.com", () => {
  assert.equal(getLinks(entry())[0].mark, "github");
  assert.equal(getLinks(entry({ repo: "https://gitlab.com/someone/example" }))[0].mark, undefined);
  assert.equal(getLinks(entry())[1].mark, "npm");
});

test("getFacts leaves out npm downloads when they are unknown", () => {
  const labels = (downloads: number | null) =>
    getFacts(entry(), downloads).map((fact) => fact.label);
  assert.deepEqual(labels(null), ["Type", "Maintainer", "Maturity level", "Databases", "Listed"]);
  assert.deepEqual(labels(535), [
    "Type",
    "Maintainer",
    "Maturity level",
    "Databases",
    "npm downloads",
    "Listed",
  ]);
});

test("getFacts links a maturity level to its meaning, and says when there is none", () => {
  const level = (overrides: Partial<ExtensionEntry>) =>
    renderToStaticMarkup(
      <>
        {getFacts(entry(overrides), null).find((fact) => fact.label === "Maturity level")?.value}
      </>,
    );
  const early = level({ level: "early-access" });
  assert.match(early, /href="\/docs\/versioning-and-support#maturity-levels"/);
  assert.match(early, />Early Access, according to its author</);
  assert.match(level({ level: "ga" }), />Generally Available, according to its author</);
  assert.match(level({ level: "ga", source: "official" }), />Generally Available</);
  assert.equal(level({ level: null }), "Not given by its author");
});
