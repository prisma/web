import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "./provider";

/** Runs the script that sets the theme before the first paint, and returns the class it set. */
function firstPaint({ stored, system }: { stored?: string; system: "light" | "dark" }) {
  const html = renderToStaticMarkup(<Provider>page</Provider>);
  const script = html
    .split("<script")
    .slice(1)
    .map((tag) => tag.slice(tag.indexOf(">") + 1, tag.indexOf("</script>")))
    .find((source) => source.includes("prefers-color-scheme"));
  assert.ok(script, "the provider renders the theme script");

  const classes = new Set<string>();
  const classList = {
    add: (...names: string[]) => names.forEach((name) => classes.add(name)),
    remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
  };
  runInNewContext(script, {
    document: { documentElement: { classList, style: {} } },
    localStorage: { getItem: (key: string) => (key === "theme" ? (stored ?? null) : null) },
    window: { matchMedia: () => ({ matches: system === "dark" }) },
  });
  return [...classes];
}

for (const system of ["light", "dark"] as const) {
  const other = system === "dark" ? "light" : "dark";

  test(`with nothing stored, a ${system} system gets the ${system} blog`, () => {
    assert.deepEqual(firstPaint({ system }), [system]);
  });

  test(`a ${other} choice stored on the site or in the docs wins over a ${system} system`, () => {
    assert.deepEqual(firstPaint({ stored: other, system }), [other]);
  });
}
