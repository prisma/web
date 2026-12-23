import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prefersReducedMotion, subscribeToReducedMotion } from "./use-reduced-motion";

// framer-motion decides once, when it loads, whether it runs in a browser. So the components are
// imported after this.
const media = Object.assign(new EventTarget(), { matches: false });
let query = "";
Object.assign(globalThis, {
  window: {
    matchMedia: (value: string) => {
      query = value;
      return media;
    },
    addEventListener: () => {},
  },
  // The icons in packages/ui compile to React.createElement here.
  React,
});

function setReduced(reduced: boolean) {
  media.matches = reduced;
  media.dispatchEvent(new Event("change"));
}

test("in the browser, it reads the visitor's setting", () => {
  setReduced(true);
  assert.equal(prefersReducedMotion(), true);
  assert.equal(query, "(prefers-reduced-motion: reduce)");
  setReduced(false);
  assert.equal(prefersReducedMotion(), false);
});

test("in the browser, it follows a change until it unsubscribes", () => {
  let changes = 0;
  const unsubscribe = subscribeToReducedMotion(() => changes++);
  setReduced(true);
  assert.equal(changes, 1);
  setReduced(false);
  assert.equal(changes, 2);
  unsubscribe();
  setReduced(true);
  assert.equal(changes, 2);
});

const { Reveal } = await import("@/components/motion/reveal");
const { OrmIllustration } = await import("@/components/sections/orm-illustration");
const { PostgresIllustration } = await import("@/components/sections/postgres-illustration");
const { ComputeIllustration } = await import("@/components/sections/compute-illustration");
const { PlatformStack } = await import("@/components/product/platform-stack");
const { CostBar } = await import("@/components/sections/pricing-cost-bar");
const { Button } = await import("@/components/ui/button");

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
  test(`${name}: the first browser render matches the server's with reduced motion`, () => {
    setReduced(false);
    const server = renderToStaticMarkup(node);
    setReduced(true);
    assert.equal(renderToStaticMarkup(node), server);
  });
}

test("PlatformStack: CSS shows the note that the server sends hidden", () => {
  const hidden = renderToStaticMarkup(<PlatformStack />).match(/<p [^>]*opacity:0[^>]*>/g);
  assert.equal(hidden?.length, 1);
  assert.match(hidden[0], /motion-reduce:opacity-100!/);
  assert.match(hidden[0], /motion-reduce:transform-none!/);
});
