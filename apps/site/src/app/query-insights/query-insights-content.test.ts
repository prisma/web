import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { FEATURES } from "./query-insights-content";

test("every feature has its light and dark pictures", () => {
  for (const feature of FEATURES) {
    for (const src of [
      feature.imageSrc,
      feature.imageSrcOnDark,
      feature.mobileImageSrc,
      feature.mobileImageSrcOnDark,
    ]) {
      assert.ok(existsSync(new URL(`../../../public${src}`, import.meta.url)), src);
    }
  }
});
