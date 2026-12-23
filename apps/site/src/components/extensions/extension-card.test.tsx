import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { ExtensionCard } from "./extension-card";
import { FeaturedExtensions } from "./featured";

type Overrides = Pick<ExtensionEntry, "source" | "level">;

const entry = (overrides: Overrides): ExtensionEntry => ({
  slug: "example",
  name: "example",
  package: "prisma-orm-extension-example",
  tldr: "An example.",
  description: "An example.",
  databases: ["postgresql"],
  tags: [],
  repo: "https://github.com/someone/example",
  author: { name: "Someone", url: "https://github.com/someone" },
  addedAt: "2026-09-09",
  ...overrides,
});

const card = (overrides: Overrides) =>
  renderToStaticMarkup(<ExtensionCard entry={entry(overrides)} />);

const text = (html: string) => html.split(/<[^>]*>/).join("");

test("an official card below GA shows its level, linked to the policy", () => {
  const html = card({ source: "official", level: "early-access" });
  assert.match(html, /href="\/docs\/versioning-and-support#maturity-levels"/);
  assert.match(text(html), /Maturity level: Early Access/);
  assert.doesNotMatch(text(html), /comes from its author/);
});

test("a community card says that its level comes from its author", () => {
  const html = card({ source: "community", level: "preview" });
  assert.match(text(html), /Maturity level: Preview\..*This level comes from its author\./);
});

test("a community card without a level says so", () => {
  const html = card({ source: "community", level: null });
  assert.match(text(html), /Maturity level: not given by its author/);
});

test("a Generally Available card shows no level", () => {
  for (const source of ["official", "community"] as const) {
    assert.doesNotMatch(card({ source, level: "ga" }), /maturity/i);
  }
});

test("a featured card shows the level too", () => {
  const html = renderToStaticMarkup(
    <FeaturedExtensions
      entries={[entry({ source: "official", level: "early-access" })]}
      now={new Date("2026-09-10")}
    />,
  );
  assert.match(text(html), /Maturity level: Early Access/);
});
