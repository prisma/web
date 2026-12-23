import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "./theme-provider";

/** Runs the script that sets the theme before the first paint, and returns what it set. */
function firstPaint({ stored, system }: { stored?: string; system: "light" | "dark" }) {
  const html = renderToStaticMarkup(<ThemeProvider>page</ThemeProvider>);
  const script = html
    .split("<script")
    .slice(1)
    .map((tag) => tag.slice(tag.indexOf(">") + 1, tag.indexOf("</script>")))
    .find((source) => source.includes("prefers-color-scheme"));
  assert.ok(script, "the provider renders its script");

  const classes = new Set<string>();
  const style: { colorScheme?: string } = {};
  const classList = {
    add: (...names: string[]) => names.forEach((name) => classes.add(name)),
    remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
  };
  runInNewContext(script, {
    document: { documentElement: { classList, style } },
    localStorage: { getItem: (key: string) => (key === "theme" ? (stored ?? null) : null) },
    window: { matchMedia: () => ({ matches: system === "dark" }) },
  });
  return { classes: [...classes], colorScheme: style.colorScheme };
}

for (const system of ["light", "dark"] as const) {
  const other = system === "dark" ? "light" : "dark";

  test(`with nothing stored, a ${system} system gets the ${system} site`, () => {
    assert.deepEqual(firstPaint({ system }), { classes: [system], colorScheme: system });
  });

  test(`a stored ${other} choice wins over a ${system} system`, () => {
    assert.deepEqual(firstPaint({ stored: other, system }), {
      classes: [other],
      colorScheme: other,
    });
  });
}
