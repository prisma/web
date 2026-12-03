import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { TERMINAL_TONES } from "./terminal-colors";

const css = readFileSync(join(import.meta.dirname, "../styles/terminal-colors.css"), "utf8");

const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({
  classes: [...selectors.matchAll(/\.terminal-([\w-]+)/g)].map((match) => match[1]),
  light: /--shiki-light:\s*(#[0-9a-f]{6})/i.exec(body)?.[1],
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

test("every light colour is at least 4.5:1 on the white code background (WCAG AA)", () => {
  for (const rule of rules.filter((candidate) => candidate.light)) {
    const ratio = 1.05 / (luminance(rule.light!) + 0.05);
    assert.ok(ratio >= 4.5, `${rule.classes.join(", ")}: ${rule.light} is ${ratio.toFixed(2)}:1`);
  }
});
