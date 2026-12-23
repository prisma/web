import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const app = join(import.meta.dirname, "../../..");
// Its colours are in an embedded picture, a blue and purple mark.
const NO_HEX_COLOURS = ["cockroachdb"];

const pages = readdirSync(join(app, "src/app/(prisma-with)"));

for (const page of pages) {
  test(`/${page}: the logo can be seen on a light and on a dark page`, () => {
    const { hero } = JSON.parse(
      readFileSync(join(app, `src/data/prisma-with/${page}.json`), "utf8"),
    );
    const svg = readFileSync(join(app, "public", hero.imageUrl), "utf8");
    const colours = (svg.match(/#[0-9a-f]{3,6}\b/gi) ?? []).map((colour) => colour.toLowerCase());
    const only = (...values: string[]) => colours.every((colour) => values.includes(colour));

    if (NO_HEX_COLOURS.includes(page)) return;
    assert.ok(
      colours.length > 0,
      "give the logo's colours as hex values, so that this test sees them",
    );

    assert.ok(!only("#fff", "#ffffff"), "a white logo disappears on the light page");
    assert.equal(
      Boolean(hero.darkMark),
      only("#000", "#000000"),
      "darkMark turns a black logo white on the dark page",
    );
  });
}
