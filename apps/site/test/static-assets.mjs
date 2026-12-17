import { registerHooks } from "node:module";

// Node's SSR/content tests do not run Next's static-image loader. Supply its
// data shape for image imports; real URLs/dimensions/layout are exercised by
// the production build and browser/Composer smoke checks.
//
// Nor its CSS pipeline: a CSS Module's class names resolve to themselves, and
// a plain stylesheet import loads as an empty module.
registerHooks({
  load(url, context, nextLoad) {
    if (/\.(?:avif|webp|png|jpe?g|gif)$/.test(url)) {
      return {
        format: "module",
        shortCircuit: true,
        source: `export default ${JSON.stringify({ src: new URL(url).pathname, width: 1, height: 1 })};`,
      };
    }
    if (url.endsWith(".module.css")) {
      return {
        format: "module",
        shortCircuit: true,
        source: "export default new Proxy({}, { get: (_, name) => String(name) });",
      };
    }
    if (url.endsWith(".css")) {
      return { format: "module", shortCircuit: true, source: "export {};" };
    }
    return nextLoad(url, context);
  },
});
