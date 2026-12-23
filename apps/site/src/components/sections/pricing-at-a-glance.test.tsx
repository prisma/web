import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPricingMarkdown } from "@/lib/markdown/pricing";
import {
  PLANS_AT_A_GLANCE_HEADERS,
  PLANS_AT_A_GLANCE_LEDE,
  PLANS_AT_A_GLANCE_ROWS,
  PricingAtAGlance,
} from "./pricing-at-a-glance";
import { PLANS } from "./pricing-plans";

// The "Plans at a glance" table is the one place on /pricing where each plan is
// a single row of plain values. It has to be in the server-rendered HTML (no
// JavaScript needed) and in the Markdown rendition, with the hero table's
// figures.

test("one row per plan, values from PLANS", () => {
  assert.equal(PLANS_AT_A_GLANCE_ROWS.length, PLANS.length);
  PLANS.forEach((plan, i) => {
    const row = PLANS_AT_A_GLANCE_ROWS[i];
    assert.equal(row.length, PLANS_AT_A_GLANCE_HEADERS.length);
    assert.equal(row[0], plan.name);
    assert.ok(row[1].startsWith(plan.price));
    assert.equal(row[3], plan.ops);
    assert.equal(row[4], plan.storage);
    assert.equal(row[5], plan.databases);
  });
});

test("Free row: $0, no credit card, 200k operations, 2 GB, 50 databases, no daily backups, 12 hours of point-in-time recovery", () => {
  const [free] = PLANS_AT_A_GLANCE_ROWS;
  assert.deepEqual(free, [
    "Free",
    "$0 a month",
    "Not required",
    "200k",
    "2 GB",
    "50",
    "None (12-hour point-in-time recovery)",
    "12 hours",
  ]);
  assert.match(
    PLANS_AT_A_GLANCE_LEDE,
    /no daily backups, and point-in-time recovery reaches back 12 hours\./,
  );
});

test("the table is server-rendered HTML", () => {
  const html = renderToStaticMarkup(<PricingAtAGlance />);
  assert.match(html, /<table/);
  for (const header of PLANS_AT_A_GLANCE_HEADERS) {
    assert.ok(html.includes(`>${header}</th>`), `missing header ${header}`);
  }
  for (const [name] of PLANS_AT_A_GLANCE_ROWS) {
    assert.ok(html.includes(`<th scope="row"`) && html.includes(`>${name}</th>`), name);
  }
});

test("the Markdown rendition carries the same table", () => {
  const markdown = renderPricingMarkdown();
  assert.ok(markdown.includes("## Plans at a glance"));
  assert.ok(markdown.includes(`| ${PLANS_AT_A_GLANCE_HEADERS.join(" | ")} |`));
  for (const row of PLANS_AT_A_GLANCE_ROWS) {
    assert.ok(markdown.includes(`| ${row.join(" | ")} |`), row[0]);
  }
});
