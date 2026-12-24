import assert from "node:assert/strict";
import { test } from "node:test";
import { needsLightTile, picturesOnLight } from "./pictures-on-light";
import { hasPublicImage } from "./public-image-version";

test("every listed picture exists, so a renamed one doesn't lose its tile unnoticed", () => {
  assert.deepEqual(
    picturesOnLight.filter((src) => !hasPublicImage(`/blog${src}`)),
    [],
  );
});

test("a picture is found with or without the blog's base path", () => {
  assert.equal(needsLightTile(picturesOnLight[0]), true);
  assert.equal(needsLightTile(`/blog${picturesOnLight[0]}`), true);
  assert.equal(needsLightTile("/some-post/imgs/screenshot.png"), false);
  assert.equal(needsLightTile(undefined), false);
});
