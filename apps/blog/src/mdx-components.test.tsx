import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { picturesOnLight } from "@/lib/pictures-on-light";
import { getMDXComponents } from "./mdx-components";

const LISTED = picturesOnLight[0];
const UNLISTED = "/some-post/imgs/screenshot.png";

function render(name: "Image" | "img", props: Record<string, unknown>) {
  const component = getMDXComponents()[name] as ComponentType<Record<string, unknown>>;
  const html = renderToStaticMarkup(createElement(component, props));
  return /<img\b[^>]*>/.exec(html)?.[0] ?? "";
}

for (const name of ["Image", "img"] as const) {
  test(`<${name}> puts a listed picture on the light tile, and no other`, () => {
    assert.match(render(name, { src: LISTED, alt: "" }), /class="[^"]*\bpicture-on-light\b/);
    assert.match(render(name, { src: `/blog${LISTED}`, alt: "" }), /\bpicture-on-light\b/);
    assert.doesNotMatch(render(name, { src: UNLISTED, alt: "" }), /picture-on-light/);
  });

  test(`<${name}> keeps a picture's size and class, and serves it from /blog`, () => {
    const html = render(name, {
      src: UNLISTED,
      alt: "",
      width: 640,
      height: 480,
      className: "own",
    });
    assert.match(html, /width="640"/);
    assert.match(html, /height="480"/);
    assert.match(html, /class="[^"]*\bown\b/);
    assert.match(html, /src="\/blog\/some-post\/imgs\/screenshot\.png"/);
  });
}

test("<Image> loads lazily", () => {
  assert.match(render("Image", { src: UNLISTED, alt: "" }), /loading="lazy"/);
});
