import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExtensionEntry, MaturityLevel } from "@prisma-docs/ui/data/extensions";
import { ExtensionCard } from "./extension-card";
import { groupByLevel } from "./level-groups";

const entry = (slug: string, level: MaturityLevel) =>
  ({
    slug,
    name: slug,
    package: slug,
    source: "community",
    level,
    databases: ["postgresql"],
    tags: [],
    author: { name: "Someone", url: "https://github.com/someone" },
  }) as unknown as ExtensionEntry;

test("levels go from most to least finished, and keep the order given", () => {
  const groups = groupByLevel([
    entry("early-2", "early-access"),
    entry("preview", "preview"),
    entry("ga", "ga"),
    entry("early-1", "early-access"),
    entry("candidate", "release-candidate"),
  ]);
  assert.deepEqual(
    groups.map(({ title, entries }) => [title, entries.map(({ slug }) => slug)]),
    [
      ["Generally Available", ["ga"]],
      ["Release Candidate", ["candidate"]],
      ["Preview", ["preview"]],
      ["Early Access", ["early-2", "early-1"]],
    ],
  );
});

test("empty levels are left out", () => {
  const groups = groupByLevel([entry("a", "early-access")]);
  assert.deepEqual(
    groups.map(({ level }) => level),
    ["early-access"],
  );
  assert.deepEqual(groupByLevel([]), []);
});

test("a card under a level's subheading has a heading one level lower", () => {
  assert.match(renderToStaticMarkup(<ExtensionCard entry={entry("a", "ga")} />), /<h3/);
  assert.match(
    renderToStaticMarkup(<ExtensionCard entry={entry("a", "ga")} heading="h4" />),
    /<h4/,
  );
});
