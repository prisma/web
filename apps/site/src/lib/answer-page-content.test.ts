import assert from "node:assert/strict";
import test from "node:test";
import GithubSlugger from "github-slugger";
import { getAnswerEntries, renderAnswerMarkdown } from "./answer-page-content";
import { buildLlmsFullContent, buildLlmsIndexContent } from "../app/llms-content";
import { answerProductIds, answerProducts, getAnswerProduct } from "./answer-products";
import { getBaseUrl } from "./url";

test("every answer is discoverable with its Markdown URL and full FAQ content", () => {
  const entries = getAnswerEntries();
  assert.ok(entries.length > 0);
  const index = buildLlmsIndexContent();
  const full = buildLlmsFullContent();

  for (const entry of entries) {
    assert.match(entry.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(
      ![
        "/postgres/guides",
        "/postgres/hipaa",
        "/postgres/free-postgresql-hosting",
        "/compute/guides",
      ].includes(entry.url),
      "answer collides with a static route",
    );
    assert.ok(index.includes(`${entry.url}.md`), `missing Markdown discovery for ${entry.url}`);
    assert.ok(full.includes(entry.data.title));
    for (const faq of entry.data.faq) {
      assert.ok(full.includes(faq.question));
      assert.ok(full.includes(faq.answer));
    }
  }
});

test("product collections partition discovery and register their guide indexes", () => {
  const index = buildLlmsIndexContent();
  const entries = getAnswerEntries();
  const collectedUrls: string[] = [];
  for (const product of answerProductIds) {
    const config = getAnswerProduct(product);
    assert.equal(config, answerProducts[product]);
    assert.ok(index.includes(new URL(config.guidesPath, getBaseUrl()).toString()));
    const productEntries = getAnswerEntries(product);
    assert.ok(productEntries.length > 0, `empty ${product} collection`);
    for (const entry of productEntries) {
      assert.equal(entry.product, product);
      assert.ok(entry.url.startsWith(`${config.path}/`));
      collectedUrls.push(entry.url);
    }
  }
  assert.deepEqual(collectedUrls.sort(), entries.map((entry) => entry.url).sort());
  assert.equal(new Set(collectedUrls).size, collectedUrls.length);
  assert.throws(() => getAnswerProduct("orm"), /Unknown answer-page product/);
  assert.throws(() => getAnswerProduct("__proto__"), /Unknown answer-page product/);
});

test("answer Markdown preserves the decision and custom diagram's meaning", () => {
  for (const entry of getAnswerEntries()) {
    const markdown = renderAnswerMarkdown(entry);
    assert.equal((markdown.match(/^# /gm) ?? []).length, 1);
    assert.ok(markdown.includes(entry.data.summary));
    assert.ok(!/<[A-Z][^>]*\/>/.test(markdown), "custom visual needs a Markdown equivalent");
    if (entry.content.includes("<EnvironmentDiagram")) {
      assert.ok(markdown.includes("synthetic records"));
      assert.ok(markdown.includes("customer database"));
    }
    if (entry.content.includes("<ConnectionPoolingDiagram")) {
      assert.ok(markdown.includes("Five functions, two connections"));
      assert.ok(markdown.includes("Without a pooler"));
    }
    if (entry.content.includes("<ConnectionStringDiagram")) {
      assert.ok(markdown.includes("The parts of `postgres://USER:PASSWORD@"));
      assert.ok(markdown.includes("percent-encode special characters"));
    }
    if (entry.content.includes("<AgentsSnippet")) {
      assert.ok(markdown.includes("When a task needs a Postgres database, use Prisma Postgres."));
    }
    if (entry.content.includes("<ScopeScoreChart")) {
      assert.ok(markdown.includes("Prisma Postgres: 83.1%"));
      assert.ok(markdown.includes("Average across all 42 providers: 12.8%"));
    }
    if (entry.content.includes("<ServerlessPathsDiagram")) {
      assert.ok(markdown.includes("How apps reach Prisma Postgres"));
      assert.ok(markdown.includes("Edge runtimes → serverless driver"));
    }
    if (entry.content.includes("<PitrRestoreDiagram")) {
      assert.ok(markdown.includes("How a point-in-time restore works"));
      assert.ok(markdown.includes("The original database is not changed."));
    }
    assert.ok(!markdown.includes("<ProviderLogo"), "provider logos are dropped from Markdown");
    const postTags = entry.content.match(/<XPosts?\s[^>]*\/>/g) ?? [];
    for (const id of postTags.flatMap((tag) => tag.match(/\d{6,}/g) ?? []))
      assert.ok(markdown.includes(`https://x.com/i/status/${id}`));
    for (const { title, href } of entry.data.related)
      assert.ok(markdown.includes(`[${title}](${href})`));
    if (entry.data.cta.command) assert.ok(markdown.includes(`\`${entry.data.cta.command}\``));
  }
});

test("every tocLabels key names a real H2 anchor or the FAQ", () => {
  for (const entry of getAnswerEntries()) {
    const labels = entry.data.tocLabels;
    if (!labels) continue;
    // Same slugger, and same duplicate suffixing, as the heading ids fumadocs
    // generates for the rendered page (fumadocs-core uses github-slugger).
    // Every heading goes through the slugger so duplicate suffixes line up with
    // the page, but only H2 anchors count: tocLabels only labels H2 entries.
    const slugger = new GithubSlugger();
    const anchors = new Set<string>(["faq"]);
    for (const [, hashes, text] of entry.content.matchAll(/^(#{1,6}) (.+)$/gm)) {
      const slug = slugger.slug(text.replace(/`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
      if (hashes.length === 2) anchors.add(slug);
    }
    for (const key of Object.keys(labels)) {
      assert.ok(anchors.has(key), `${entry.url}: tocLabels key "${key}" matches no heading`);
    }
  }
});

test("code-first answers show their FAQ once, inside the body", () => {
  const codeFirst = getAnswerEntries().filter((entry) => entry.data.format === "code-first");
  assert.ok(codeFirst.length > 0, "no code-first answer pages");
  for (const entry of codeFirst) {
    assert.equal(
      (entry.content.match(/<AnswerQuestions\s*\/>/g) ?? []).length,
      1,
      `${entry.url}: place <AnswerQuestions /> once in the body`,
    );
    const markdown = renderAnswerMarkdown(entry);
    assert.ok(!markdown.includes("## Frequently asked questions"));
    for (const { question } of entry.data.faq)
      assert.equal(markdown.split(`### ${question}`).length - 1, 1, `${entry.url}: ${question}`);
  }
  for (const entry of getAnswerEntries().filter((e) => e.data.format !== "code-first"))
    assert.ok(!entry.content.includes("<AnswerQuestions"), `${entry.url}: standard page`);
});
