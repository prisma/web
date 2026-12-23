import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// framer-motion decides once, when it loads, whether it runs in a browser. Imports come after this.
let reduced = false;
const listeners = new Set<() => void>();
const media = {
  get matches() {
    return reduced;
  },
  addEventListener: (_: string, listener: () => void) => listeners.add(listener),
  removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
};
Object.assign(globalThis, {
  window: { matchMedia: () => media, addEventListener: () => {} },
  // The icons in packages/ui compile to React.createElement here.
  React,
});

const { Reveal } = await import("./reveal");
const { OrmIllustration } = await import("../sections/orm-illustration");
const { PostgresIllustration } = await import("../sections/postgres-illustration");
const { ComputeIllustration } = await import("../sections/compute-illustration");
const { PlatformStack } = await import("../product/platform-stack");
const { CostBar } = await import("../sections/pricing-cost-bar");
const { Button } = await import("../ui/button");

/** The first browser render, which has to match the HTML the server sent. */
function firstRender(node: React.ReactNode, reduce: boolean) {
  reduced = reduce;
  listeners.forEach((listener) => listener());
  return renderToStaticMarkup(node);
}

const cases: Record<string, React.ReactNode> = {
  Reveal: <Reveal>text</Reveal>,
  OrmIllustration: <OrmIllustration />,
  PostgresIllustration: <PostgresIllustration />,
  ComputeIllustration: <ComputeIllustration />,
  PlatformStack: <PlatformStack />,
  CostBar: <CostBar fraction={0.5} />,
  Button: <Button>Go</Button>,
};

for (const [name, node] of Object.entries(cases)) {
  test(`${name}: the first render is the same with reduced motion`, () => {
    const server = firstRender(node, false);
    assert.equal(firstRender(node, true), server);
  });
}

test("Reveal: with reduced motion, CSS shows what the server rendered hidden", () => {
  const html = firstRender(<Reveal className="grid">text</Reveal>, true);
  assert.match(html, /style="opacity:0;transform:/);
  assert.match(html, /class="grid [^"]*motion-reduce:opacity-100!/);
  assert.match(html, /motion-reduce:transform-none!/);
});
