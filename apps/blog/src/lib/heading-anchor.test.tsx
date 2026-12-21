import assert from "node:assert/strict";
import test from "node:test";
import { extractText, headingAnchorId } from "./heading-anchor";

test("extractText flattens strings, numbers, arrays and elements", () => {
  assert.equal(extractText("Indexes"), "Indexes");
  assert.equal(extractText(42), "42");
  assert.equal(extractText(["Bloom ", <code key="c">indexes</code>]), "Bloom indexes");
  assert.equal(extractText(null), "");
  assert.equal(extractText(undefined), "");
});

test("headingAnchorId slugifies the heading text", () => {
  assert.equal(headingAnchorId("Why Postgres, really?"), "why-postgres-really");
  assert.equal(headingAnchorId(["Bloom ", <code key="c">indexes</code>]), "bloom-indexes");
});
