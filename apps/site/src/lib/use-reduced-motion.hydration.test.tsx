import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { Window } from "happy-dom";
import * as React from "react";
import { renderToString } from "react-dom/server";

// Only this file has a DOM: node runs every test file in a process of its own. The components load
// after the DOM exists, because framer-motion then decides that it runs in a browser.
const window = new Window();
const { document } = window;

const media = Object.assign(new EventTarget(), { matches: false });

/** Changes the visitor's setting, for scripts and for CSS. */
function setReduced(reduced: boolean) {
  media.matches = reduced;
  window.happyDOM.settings.device.prefersReducedMotion = reduced ? "reduce" : "no-preference";
  media.dispatchEvent(new Event("change"));
}

class NeverIntersects {
  observe() {}
  unobserve() {}
  disconnect() {}
}

for (const [name, value] of Object.entries({
  window,
  document,
  navigator: window.navigator,
  Element: window.Element,
  HTMLElement: window.HTMLElement,
  SVGElement: window.SVGElement,
  Node: window.Node,
  getComputedStyle: window.getComputedStyle.bind(window),
  IntersectionObserver: NeverIntersects,
  requestAnimationFrame: window.requestAnimationFrame.bind(window),
  cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  IS_REACT_ACT_ENVIRONMENT: true,
})) {
  Object.defineProperty(globalThis, name, { configurable: true, value });
}
Object.assign(window, { IntersectionObserver: NeverIntersects, matchMedia: () => media });

// What Tailwind makes of the two classes in Reveal.
const style = document.createElement("style");
style.textContent = `@media (prefers-reduced-motion: reduce) {
  .motion-reduce\\:opacity-100\\! { opacity: 1 !important; }
  .motion-reduce\\:transform-none\\! { transform: none !important; }
}`;
document.head.append(style);

const { hydrateRoot } = await import("react-dom/client");
const { Reveal } = await import("@/components/motion/reveal");
const { OrmIllustration } = await import("@/components/sections/orm-illustration");
const { CostBar } = await import("@/components/sections/pricing-cost-bar");
const { useReducedMotion } = await import("./use-reduced-motion");

/**
 * Renders on the server, which does not know the setting, hydrates with reduced motion, and returns
 * what React complained about.
 */
async function hydrate(t: TestContext, node: React.ReactNode) {
  const container = document.createElement("div");
  setReduced(false);
  container.innerHTML = renderToString(node);
  document.body.append(container);
  setReduced(true);

  const errors: string[] = [];
  const consoleError = console.error;
  console.error = (...args: unknown[]) => errors.push(args.map(String).join(" "));
  t.after(async () => {
    await React.act(async () => root.unmount());
    container.remove();
  });
  const root = await React.act(async () =>
    hydrateRoot(container as unknown as Element, node, {
      onRecoverableError: (error) => errors.push(String(error)),
    }),
  );
  console.error = consoleError;
  return { container, errors };
}

test("Reveal hydrates without an error, and its content can be seen", async (t) => {
  const { container, errors } = await hydrate(t, <Reveal className="grid">text</Reveal>);
  assert.deepEqual(errors, []);
  const block = container.querySelector(".grid");
  assert.ok(block);
  assert.equal(block.textContent, "text");
  assert.equal(window.getComputedStyle(block).opacity, "1");
  assert.equal(window.getComputedStyle(block).transform, "none");
});

test("OrmIllustration hydrates without an error", async (t) => {
  const { container, errors } = await hydrate(t, <OrmIllustration />);
  assert.deepEqual(errors, []);
  assert.ok(container.textContent);
});

test("CostBar hydrates without an error, and then shows its full bar", async (t) => {
  const { container, errors } = await hydrate(t, <CostBar fraction={0.5} />);
  assert.deepEqual(errors, []);
  const bar =
    container.querySelector<InstanceType<typeof window.HTMLElement>>("[aria-hidden] > div");
  assert.ok(bar);
  assert.equal(bar.style.width, "50%");
  assert.equal(bar.style.transform, "");
});

test("the hook is false during hydration and true after it", async (t) => {
  const seen: boolean[] = [];
  function Probe() {
    const reduced = useReducedMotion();
    seen.push(reduced);
    return <p>{reduced ? "still" : "moving"}</p>;
  }
  const { container, errors } = await hydrate(t, <Probe />);
  assert.deepEqual(errors, []);
  // The server's render, the hydration, and the render after it.
  assert.deepEqual(seen, [false, false, true]);
  assert.equal(container.textContent, "still");
});
