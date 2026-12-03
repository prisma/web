import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { TERMINAL_TONES } from "./terminal-colors";

const css = readFileSync(join(import.meta.dirname, "../styles/terminal-colors.css"), "utf8");

const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({
  classes: [...selectors.matchAll(/\.terminal-([\w-]+)/g)].map((match) => match[1]),
  light: /--shiki-light:\s*(#[0-9a-f]{6})/i.exec(body)?.[1],
  dark: /--shiki-dark:\s*(#[0-9a-f]{6})/i.exec(body)?.[1],
  body,
}));

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("every tone the colouriser emits has a class", () => {
  const styled = new Set(rules.flatMap((rule) => rule.classes));
  assert.deepEqual(
    TERMINAL_TONES.filter((tone) => !styled.has(tone)),
    [],
  );
});

/**
 * Light code sits on `--card`/`--background`, white in every app. Dark code
 * sits on the `#1a1a1a` card, which the docs tint 4% towards the foreground:
 * `#232323`, the lightest dark panel.
 */
const BACKGROUNDS = { light: "#ffffff", dark: "#232323" } as const;

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

for (const mode of ["light", "dark"] as const) {
  test(`every ${mode} colour is at least 4.5:1 on the ${mode} code background (WCAG AA)`, () => {
    for (const rule of rules.filter((candidate) => candidate[mode])) {
      const ratio = contrast(rule[mode]!, BACKGROUNDS[mode]);
      assert.ok(ratio >= 4.5, `${rule.classes.join(", ")}: ${rule[mode]} is ${ratio.toFixed(2)}:1`);
    }
  });
}
