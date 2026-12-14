import assert from "node:assert/strict";
import test from "node:test";
import {
  createBreadcrumbListJsonLd,
  createFaqPageJsonLd,
  extractFaqEntries,
  markdownToPlainText,
} from "./faq-structured-data";

const POST = `# A post

Intro paragraph with a question in it?

## Setup

### Is this a question outside the FAQ?

Not part of the FAQ section.

## Frequently asked questions

### Do I need Prisma ORM? [#need-orm]

No. Any Postgres client works: \`pg\`, Drizzle or [Kysely](https://kysely.dev), and **psql**.

### Which command creates a database?

Run this:

\`\`\`bash
npx create-db@latest
\`\`\`

### How do plans compare?

| Plan | Price |
| --- | --- |
| Free | $0 |

### What does a callout do?

<Callout>Components are left out.</Callout>

### Is this one excluded?

It is listed in the scope's exclusions.

### Which package do I install?

#### npm

Tabs mean the answer continues past this block.

### Does a list survive?

Yes:

- first item
- second item

## Sources

### Is this after the section?

Not part of the FAQ either.
`;

test("reads the questions under the FAQ heading only, in page order", () => {
  const entries = extractFaqEntries(POST, {
    kind: "section",
    heading: "Frequently asked questions",
    exclude: ["Is this one excluded?"],
  });

  assert.deepEqual(entries, [
    {
      question: "Do I need Prisma ORM?",
      answer: "No. Any Postgres client works: pg, Drizzle or Kysely, and psql.",
    },
    { question: "Does a list survive?", answer: "Yes: first item second item" },
  ]);
});

test("page scope reads every question heading", () => {
  const entries = extractFaqEntries(POST, { kind: "page" });
  const questions = entries.map((entry) => entry.question);

  assert.deepEqual(questions, [
    "Is this a question outside the FAQ?",
    "Do I need Prisma ORM?",
    "Is this one excluded?",
    "Does a list survive?",
    "Is this after the section?",
  ]);
});

test("returns nothing when the section is missing", () => {
  assert.deepEqual(extractFaqEntries("## Intro\n\nText.", { kind: "section", heading: "FAQ" }), []);
});

test("headings inside code fences are not questions", () => {
  const markdown = "## FAQ\n\n```md\n### Is this code?\n```\n\n### Is this real?\n\nYes.";
  assert.deepEqual(extractFaqEntries(markdown, { kind: "section", heading: "FAQ" }), [
    { question: "Is this real?", answer: "Yes." },
  ]);
});

test("plain text keeps visible words and drops markup", () => {
  assert.equal(
    markdownToPlainText("&#x2A;*Bold** and *em* with `a_b` and [link `code`](/x) > quote"),
    "Bold and em with a_b and link code > quote",
  );
  assert.equal(
    markdownToPlainText("SERVICE.PROJECT_SETUP_REQUIRED stays"),
    "SERVICE.PROJECT_SETUP_REQUIRED stays",
  );
  assert.equal(
    markdownToPlainText("An _em_ word, snake_case_name and a_b stay"),
    "An em word, snake_case_name and a_b stay",
  );
});

test("builds FAQPage and BreadcrumbList JSON-LD that round-trips through JSON", () => {
  const faq = createFaqPageJsonLd({
    url: "https://www.prisma.io/blog/post",
    name: "Post FAQ",
    entries: [{ question: "Q?", answer: "A." }],
  });
  assert.ok(faq);
  const parsed = JSON.parse(JSON.stringify(faq));
  assert.equal(parsed["@type"], "FAQPage");
  assert.equal(parsed.mainEntity[0]["@type"], "Question");
  assert.equal(parsed.mainEntity[0].acceptedAnswer.text, "A.");
  assert.equal(createFaqPageJsonLd({ url: "u", name: "n", entries: [] }), null);

  const crumbs = createBreadcrumbListJsonLd([
    { name: "Blog", url: "https://www.prisma.io/blog" },
    { name: "Post", url: "https://www.prisma.io/blog/post" },
  ]);
  assert.deepEqual(
    crumbs.itemListElement.map((item) => [item.position, item.name]),
    [
      [1, "Blog"],
      [2, "Post"],
    ],
  );
});
