import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { postgresContent } from "@/components/product/content/postgres";
import {
  compareFaqQuestions,
  Faq,
  groupFaqItems,
  isFaqGroupSorted,
} from "@/components/sections/faq";
import { renderFaqAnswer, stripFaqAnswerMarkup } from "@/lib/faq-answer";

/**
 * The visible /postgres FAQ and the FAQPage JSON-LD on the same page come
 * from the same `postgresContent.faq` strings (see `app/postgres/page.tsx`
 * and `lib/structured-data.ts`). This test is the drift alarm:
 *
 *  - every answer round-trips through `stripFaqAnswerMarkup` (same regexes
 *    `lib/structured-data.ts`'s `toPlainText` uses) with every `[text](...)`
 *    link and every inline-code backtick removed;
 *  - the stripped text keeps the visible words (anchor text, code content)
 *    so the structured copy matches what a reader sees;
 *  - the postgres FAQ is replaced word for word by faq-v2.json, and the
 *    source-of-truth copy for the two most-moved answers is pinned here.
 */

const faq = postgresContent.faq ?? [];

const MARKUP_PATTERN = /[`[\]()]|(?:^|[^!])\(https?:\/\//;

const HOSTING_GUIDE = "https://hipaacomplianthosting.com/blog/hipaa-compliant-app-hosting";

function htmlOf(answer: string): string {
  return renderToStaticMarkup(<>{renderFaqAnswer(answer)}</>);
}

test("every /postgres FAQ answer strips cleanly to plain text", () => {
  // v2 plus the cloud Postgres entry added 2026-11-13 and the managed
  // Postgres hosting entry added 2026-11-17, the PostgreSQL online entry
  // added 2026-11-24, the Vercel entry added 2026-11-25 and the "Do I need
  // Prisma ORM" entry added 2026-12-02, the "How much does Prisma
  // Postgres cost?" entry added 2026-12-07, and the "Does Prisma Postgres
  // cache queries?" entry added 2026-12-23.
  assert.equal(faq.length, 16, "expected the 16-item FAQ");

  for (const item of faq) {
    const plain = stripFaqAnswerMarkup(item.answer);

    assert.ok(!plain.includes("`"), `${item.question}: backtick leaked into plain text`);
    assert.ok(
      !/\[[^\]]+\]\(/.test(plain),
      `${item.question}: Markdown link syntax leaked into plain text`,
    );
    assert.ok(
      plain.length > 0 && !plain.startsWith("["),
      `${item.question}: plain text is empty or starts mid-link`,
    );
  }
});

test("the HIPAA and backups answers carry the VP-approved opening sentences", () => {
  const byQuestion = Object.fromEntries(faq.map((item) => [item.question, item.answer]));

  assert.ok(byQuestion["Are backups included?"], "backups FAQ missing");
  assert.ok(
    byQuestion["Are backups included?"].startsWith(
      "Yes, every paid plan includes daily [automatic backups](/docs/postgres/database/backups). Starter and Pro keep them for 7 days and Business keeps them for 30; the Free plan has none.",
    ),
    "backups FAQ opener does not match the VP-approved copy",
  );

  assert.ok(byQuestion["Is Prisma Postgres HIPAA compliant?"], "HIPAA FAQ missing");
  assert.ok(
    byQuestion["Is Prisma Postgres HIPAA compliant?"].startsWith(
      "Yes, on the Business plan at $129 a month, with a signed Business Associate Agreement (BAA). HIPAA is not available on the Free, Starter or Pro plans.",
    ),
    "HIPAA FAQ opener does not match the VP-approved copy",
  );
});

test("no /postgres FAQ answer uses an em dash", () => {
  for (const item of faq) {
    assert.ok(!item.answer.includes("\u2014"), `${item.question}: contains an em dash`);
  }
});

test("every answer the parser touches carries recognisable markup", () => {
  // The sanity check: if an answer parses as having structure we expect, make
  // sure one of the two markup forms actually appears in it. Otherwise a bare
  // `[` or backtick would silently fall through the renderer as literal text.
  for (const item of faq) {
    const hasMarkupHint = MARKUP_PATTERN.test(item.answer);
    if (!hasMarkupHint) continue;

    assert.ok(
      /\[[^\]]+\]\(/.test(item.answer) || /`[^`]+`/.test(item.answer),
      `${item.question}: answer looks like it has markup but neither link nor code form matches`,
    );
  }
});

test("anchor, relative, and ordinary external FAQ links get no target or rel", () => {
  const answers = [
    "See [database support](#databases).",
    "See [pricing](/pricing).",
    "Audit reports are in the [Prisma Trust Center](https://trust.prisma.io).",
    "Short links such as [this](https://pris.ly/cli) stay in place.",
    "The repo is [prisma/prisma](https://github.com/prisma/prisma).",
  ];

  for (const answer of answers) {
    const html = htmlOf(answer);
    assert.ok(!html.includes("target="), `${answer}: unexpected target`);
    assert.ok(!html.includes("rel="), `${answer}: unexpected rel`);
    assert.ok(!html.includes("opens in a new tab"), `${answer}: unexpected new-tab cue`);
  }
});

test("an opted-in {newtab} link opens in a new tab with noopener noreferrer", () => {
  const html = htmlOf(
    `HIPAA Compliant Hosting's [guide to HIPAA compliant app hosting](${HOSTING_GUIDE}){newtab} covers the hosting options.`,
  );

  assert.match(
    html,
    /href="https:\/\/hipaacomplianthosting\.com\/blog\/hipaa-compliant-app-hosting"/,
  );
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.ok(!html.includes("nofollow"));
  assert.match(html, /opens in a new tab/);
  assert.match(html, />guide to HIPAA compliant app hosting</);
});

test("stripFaqAnswerMarkup drops the {newtab} marker and keeps the label", () => {
  assert.equal(
    stripFaqAnswerMarkup(
      `See HIPAA Compliant Hosting's [guide to HIPAA compliant app hosting](${HOSTING_GUIDE}){newtab} for hosting options.`,
    ),
    "See HIPAA Compliant Hosting's guide to HIPAA compliant app hosting for hosting options.",
  );
});

test("every /postgres FAQ item has a group and each group's items sit together", () => {
  const seen: string[] = [];
  for (const item of faq) {
    assert.ok(item.group, `${item.question}: missing group`);
    if (seen.at(-1) !== item.group) {
      assert.ok(!seen.includes(item.group), `${item.group}: items are not contiguous`);
      seen.push(item.group);
    }
  }
  assert.deepEqual(seen, ["Getting started", "Compatibility", "Pricing", "Data & compliance"]);
});

test("groupFaqItems keeps first-appearance order and returns null without groups", () => {
  assert.equal(groupFaqItems([{ question: "a", answer: "x" }]), null);
  const groups = groupFaqItems(faq) ?? [];
  assert.deepEqual(
    groups.map((group) => [group.value, group.items.length]),
    [
      ["getting-started", 5],
      ["compatibility", 5],
      ["pricing", 3],
      ["data-compliance", 3],
    ],
  );
});

test("questions within each /postgres FAQ group are in alphabetical order", () => {
  // Rule (2026-12-07): add a new question at its alphabetical place in its
  // group, not at the end of the group.
  for (const group of groupFaqItems(faq) ?? []) {
    const expected = group.items.map((item) => item.question).sort(compareFaqQuestions);
    assert.ok(
      isFaqGroupSorted(group),
      `${group.label}: questions must be alphabetical. Expected:\n  ${expected.join("\n  ")}`,
    );
  }
});

test("the tabbed /postgres FAQ keeps every question and answer in the server HTML", () => {
  // Inactive tabs are force-mounted and only hidden with CSS. If a refactor
  // unmounts them instead, their answers drop out of the HTML crawlers read
  // and stop matching the FAQPage JSON-LD; this catches that.
  // Each question and answer is rendered on its own exactly as the section
  // renders it, and that markup must appear verbatim in the full section.
  const html = renderToStaticMarkup(<Faq heading="FAQ" items={faq} />);

  assert.equal(html.split('role="tabpanel"').length - 1, 4, "expected four tab panels");
  for (const item of faq) {
    const question = renderToStaticMarkup(<>{item.question}</>);
    const answer = renderToStaticMarkup(<>{renderFaqAnswer(item.answer)}</>);
    assert.ok(html.includes(question), `${item.question}: question missing from server HTML`);
    assert.ok(html.includes(answer), `${item.question}: answer missing from server HTML`);
  }
});

test("groupFaqItems gives labels that slug alike distinct tab values", () => {
  const groups =
    groupFaqItems([
      { question: "a", answer: "x", group: "Data & compliance" },
      { question: "b", answer: "x", group: "Data compliance" },
      { question: "c", answer: "x", group: "!!!" },
    ]) ?? [];
  assert.deepEqual(
    groups.map((group) => group.value),
    ["data-compliance", "data-compliance-2", "group"],
  );
});
