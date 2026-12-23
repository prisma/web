import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExtensionEntry, MaturityLevel } from "@prisma-docs/ui/data/extensions";
import { ExtensionCard } from "./extension-card";
import { groupByLevel, needsLevelTitles } from "./level-groups";

const entry = (slug: string, level: MaturityLevel | null) =>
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

test("levels go from most to least finished, with no level last, and keep the order given", () => {
  const groups = groupByLevel([
    entry("none", null),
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
      ["No level given", ["none"]],
    ],
  );
});

test("empty levels are left out", () => {
  const groups = groupByLevel([entry("a", "early-access")]);
  assert.deepEqual(
    groups.map(({ key }) => key),
    ["early-access"],
  );
  assert.deepEqual(groupByLevel([]), []);
});

test("only a section where everything is Generally Available goes without subheadings", () => {
  assert.equal(needsLevelTitles(groupByLevel([entry("a", "ga"), entry("b", "ga")])), false);
  assert.equal(needsLevelTitles(groupByLevel([entry("a", "ga"), entry("b", null)])), true);
  assert.equal(needsLevelTitles(groupByLevel([entry("a", "early-access")])), true);
});

test("a card under a level's subheading has a heading one level lower", () => {
  assert.match(renderToStaticMarkup(<ExtensionCard entry={entry("a", "ga")} />), /<h3/);
  assert.match(
    renderToStaticMarkup(<ExtensionCard entry={entry("a", "ga")} heading="h4" />),
    /<h4/,
  );
});
