import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { getInstallCommand, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { ExtensionCard } from "./extension-card";
import { matchesQuery } from "./directory";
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

test("a Generally Available card says so", () => {
  for (const source of ["official", "community"] as const) {
    assert.match(text(card({ source, level: "ga" })), /Maturity level: Generally Available/);
  }
});

test("a card shows the repository owner's avatar only when the author link isn't npm", () => {
  const avatar = (url: string) =>
    renderToStaticMarkup(
      <ExtensionCard
        entry={{
          ...entry({ source: "community", level: null }),
          author: { name: "Someone", url },
        }}
      />,
    ).includes("https://github.com/someone.png");
  assert.equal(avatar("https://someone.dev"), true);
  assert.equal(avatar("https://www.npmjs.com/package/prisma-orm-extension-example"), false);
});

test("a module of a shared package is on its card and in the search, not in the install command", () => {
  const shared = {
    ...entry({ source: "official", level: "ga" }),
    package: "@prisma/orm-postgres-contrib",
    module: "pg_trgm",
  };
  const html = renderToStaticMarkup(<ExtensionCard entry={shared} />);
  assert.match(text(html), /@prisma\/orm-postgres-contrib\/pg_trgm/);
  assert.equal(matchesQuery(shared, "pg_trgm"), true);
  assert.equal(getInstallCommand(shared), "npm install @prisma/orm-postgres-contrib");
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
