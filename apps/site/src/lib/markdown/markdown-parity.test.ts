import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { AGENT_MARKDOWN_PATHS, type AgentMarkdownPath } from "@/lib/agent-markdown";
import { markdownPageList, markdownPages, renderMarkdownDocument } from "@/lib/markdown-pages";

const siteRoot = new URL("../../..", import.meta.url).pathname;
const baseUrl = "https://www.prisma.io";

/**
 * The component files that render each page's headings.
 *
 * The renditions of /orm, /postgres and /compute are generated from the same
 * `ProductPageContent` objects the pages render from, and /stack from its
 * `app/stack/content.ts`, so their copy cannot drift; what can drift is the
 * framing text that is literal JSX in the shared sections, which is why those
 * files are listed here too.
 *
 * For the pages whose copy is literal JSX, this list is the drift alarm: the
 * test below pulls every literal `<h1>`/`<h2>` out of these files and fails if
 * one of them is missing from the Markdown.
 */
const PAGE_SOURCES: Record<AgentMarkdownPath, string[]> = {
  "/": [
    "src/app/page.tsx",
    "src/components/sections/hero-home.tsx",
    "src/components/sections/logo-cloud.tsx",
    "src/components/sections/comparison.tsx",
    "src/components/sections/how-it-works.tsx",
    "src/components/sections/stack-bento.tsx",
    "src/components/sections/agent-loop.tsx",
    "src/components/sections/pricing-scale.tsx",
    "src/components/sections/faq.tsx",
    "src/components/sections/cta-burst.tsx",
  ],
  "/orm": ["src/app/orm/_components/sections.tsx"],
  "/postgres": [
    "src/components/product/product-hero.tsx",
    "src/components/product/product-problem.tsx",
    "src/components/product/product-features.tsx",
    "src/components/product/product-platform.tsx",
    "src/components/sections/compare-links.tsx",
  ],
  "/compute": [
    "src/components/product/product-hero.tsx",
    "src/components/product/product-problem.tsx",
    "src/components/product/product-features.tsx",
    "src/components/product/product-platform.tsx",
    "src/components/sections/compare-links.tsx",
  ],
  "/pricing": [
    "src/app/pricing/page.tsx",
    "src/components/sections/pricing-hero.tsx",
    "src/components/sections/pricing-plans.tsx",
    "src/components/sections/pricing-cost-controls.tsx",
    "src/components/sections/pricing-comparison.tsx",
    "src/components/sections/pricing-spec-table.tsx",
    "src/components/sections/faq.tsx",
    "src/components/sections/compare-links.tsx",
  ],
  "/studio": ["src/app/studio/page.tsx"],
  "/stack": [
    "src/app/stack/page.tsx",
    "src/components/product/product-hero.tsx",
    "src/components/sections/stack-bento.tsx",
    "src/components/use-case/segment/comparison-table.tsx",
    "src/components/use-case/segment/sections.tsx",
    "src/app/stack/best-for.tsx",
    "src/components/sections/cta-burst.tsx",
  ],
  "/enterprise": ["src/app/enterprise/page.tsx"],
  "/compare": ["src/app/compare/page.tsx"],
  "/compare/convex": ["src/app/compare/convex/_sections.tsx"],
  "/compare/kysely": ["src/app/compare/kysely/_sections.tsx"],
  "/compare/mongoose": ["src/app/compare/mongoose/_sections.tsx"],
  "/compare/neon": ["src/app/compare/neon/_sections.tsx"],
  "/compare/neon-vs-planetscale": [
    "src/app/compare/neon-vs-planetscale/_sections.tsx",
    "src/app/compare/rival.tsx",
  ],
  "/compare/neon-vs-supabase": [
    "src/app/compare/neon-vs-supabase/_sections.tsx",
    "src/app/compare/rival.tsx",
  ],
  "/compare/planetscale": ["src/app/compare/planetscale/_sections.tsx"],
  "/compare/planetscale-vs-supabase": [
    "src/app/compare/planetscale-vs-supabase/_sections.tsx",
    "src/app/compare/rival.tsx",
  ],
  "/compare/supabase": ["src/app/compare/supabase/_sections.tsx"],
  "/compare/vercel-neon-drizzle": ["src/app/compare/vercel-neon-drizzle/_sections.tsx"],
  "/mcp": [
    "src/app/mcp/page.tsx",
    "src/app/mcp/_components/mcp-hero-section.tsx",
    "src/app/mcp/_components/mcp-video-section.tsx",
    "src/app/mcp/_components/mcp-agents-section.tsx",
    "src/app/mcp/_components/mcp-capabilities-section.tsx",
    "src/app/mcp/_components/mcp-cta-section.tsx",
  ],
  // Headings moved into the product sections (expressions), same as /postgres.
  // The literal left in these files is the Compare Prisma h2. The Prisma
  // diagram stays off this page, so the platform heading is not rendered.
  "/postgres/free-postgresql-hosting": [
    "src/app/postgres/free-postgresql-hosting/_sections.tsx",
    "src/components/sections/compare-links.tsx",
  ],
};

/**
 * How many literal `<h1>`/`<h2>` strings the scan below is expected to find
 * per page, so it cannot go quietly hollow when a heading moves into a
 * component that PAGE_SOURCES does not list.
 *
 * /orm has none: "/orm inherits its copy" below covers it.
 *
 * The other product pages sit at 1 on purpose: every heading on them except
 * the platform section's comes from the page's `ProductPageContent`, so it is
 * an expression in the JSX and the content-object test below is what covers it.
 * /stack is the same: StackBento's own h2 is its only literal heading.
 * /studio has none: every heading comes from app/studio/studio-content.ts,
 * so the "/studio inherits its copy" test below covers it instead.
 */
const MIN_LITERAL_HEADINGS: Record<AgentMarkdownPath, number> = {
  "/": 6,
  "/orm": 0,
  "/postgres": 1,
  "/compute": 1,
  // 4 since the calculator moved to /pricing/calculator (2026-11-24): its
  // h2 left the page; /pricing links to it from the footer under the plans.
  "/pricing": 4,
  "/studio": 0,
  "/stack": 1,
  "/enterprise": 3,
  "/mcp": 4,
  "/postgres/free-postgresql-hosting": 1,
  "/compare": 1,
  "/compare/convex": 10,
  "/compare/kysely": 10,
  "/compare/mongoose": 10,
  "/compare/neon": 10,
  "/compare/neon-vs-planetscale": 10,
  "/compare/neon-vs-supabase": 10,
  "/compare/planetscale": 10,
  "/compare/planetscale-vs-supabase": 10,
  "/compare/supabase": 10,
  "/compare/vercel-neon-drizzle": 10,
};

const HEADING_PATTERN =
  /<(h[12])\b[^>]*>([\s\S]*?)<\/\1>|<AnchorHeading level=\{[12]\}[^>]*>([\s\S]*?)<\/AnchorHeading>/g;

/**
 * The literal text of every `<h1>`/`<h2>` in a source file, including level 2
 * `<AnchorHeading>`s.
 *
 * Presentational wrappers inside a heading (`<GlassGlide>`, `<span>`) are
 * flattened, because they carry no meaning in Markdown. A heading whose text
 * is still an expression after that (`{heading}`, `{hero.headline}`) is
 * skipped: the string is not in this file. For the pages that have one it
 * comes from the same content object the Markdown is generated from, and the
 * content-object test below covers it.
 */
function literalHeadings(source: string): string[] {
  const headings: string[] = [];

  for (const [, , tagInner, anchorInner] of source.matchAll(HEADING_PATTERN)) {
    const inner = tagInner ?? anchorInner;
    // JSX's explicit whitespace literal, used to keep a space before a tag.
    let flattened = inner.replace(/\{" "\}/g, " ");

    // Strip the wrappers' tags until none are left. This runs to a fixpoint
    // rather than in one pass because CodeQL's
    // js/incomplete-multi-character-sanitization rule flags a lone
    // `<[^>]*>` replace (`<<b>b>` would survive it) and a loop is the shape it
    // recognises as complete. The input is this repo's own source, not
    // untrusted markup, so the loop is about keeping the scan green, not safe.
    let previous: string;
    do {
      previous = flattened;
      flattened = flattened.replace(/<[^>]*>/g, "");
    } while (flattened !== previous);

    if (flattened.includes("{")) continue;

    const text = flattened
      .replace(/&ldquo;|&rdquo;/g, '"')
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
    if (text) headings.push(text);
  }

  return headings;
}

function readSource(relativePath: string) {
  return readFileSync(join(siteRoot, relativePath), "utf8");
}

test("every supported path has a markdown page, and vice versa", () => {
  assert.deepEqual(
    Object.keys(markdownPages).sort(),
    [...AGENT_MARKDOWN_PATHS].sort(),
    "markdownPages and AGENT_MARKDOWN_PATHS disagree",
  );
  assert.equal(markdownPageList.length, AGENT_MARKDOWN_PATHS.length);
});

/** Heading markers inside a fenced sample are code, not document headings. */
function headingLines(document: string, prefix: "# " | "## ") {
  let fenced = false;
  return document.split("\n").filter((line) => {
    if (line.startsWith("```")) {
      fenced = !fenced;
      return false;
    }
    return !fenced && line.startsWith(prefix);
  });
}

for (const page of markdownPageList) {
  test(`${page.path} renders a markdown document with one H1 and real sections`, () => {
    const document = renderMarkdownDocument(page, baseUrl);

    const h1Lines = headingLines(document, "# ");
    assert.equal(h1Lines.length, 1, `${page.path} should have exactly one H1`);
    assert.equal(h1Lines[0], `# ${page.h1} (${page.path})`);

    const h2Lines = headingLines(document, "## ");
    assert.ok(
      h2Lines.length >= 2,
      `${page.path} should have at least two H2 sections, got ${h2Lines.length}`,
    );

    // Not a title-and-description stub: the audit's whole complaint.
    assert.ok(
      document.length > (page.path === "/compare" ? 800 : 1500),
      `${page.path} markdown is only ${document.length} characters — too short to be at parity with the page`,
    );

    // CTAs survive as followable links.
    assert.ok(/\]\((https?:\/\/|\/)/.test(document), `${page.path} markdown has no links`);

    assert.ok(document.includes(page.subheadline), `${page.path} is missing its subheadline`);
  });

  test(`${page.path} markdown carries every literal heading its components render`, () => {
    const document = renderMarkdownDocument(page, baseUrl);
    const missing: string[] = [];
    let found = 0;

    for (const relativePath of PAGE_SOURCES[page.path]) {
      for (const heading of literalHeadings(readSource(relativePath))) {
        found++;
        if (!document.includes(heading)) missing.push(`${relativePath}: ${heading}`);
      }
    }

    // Guards the check itself: if a refactor moves the headings out of the
    // files listed in PAGE_SOURCES, this test would otherwise pass vacuously.
    assert.ok(
      found >= MIN_LITERAL_HEADINGS[page.path],
      `${page.path}: found ${found} literal headings across ${PAGE_SOURCES[page.path].length} source files, expected at least ${MIN_LITERAL_HEADINGS[page.path]} — PAGE_SOURCES is out of date`,
    );

    assert.deepEqual(
      missing,
      [],
      `${page.path}'s markdown rendition has fallen behind the page. Missing headings:\n${missing.join("\n")}`,
    );
  });
}

test("the product pages inherit their copy from the page's own content object", async () => {
  // Parity for /postgres and /compute is structural: assert the headline
  // strings in the content modules reach the markdown, so a copy change to the
  // page is a copy change to the rendition with no second edit.
  const { postgresContent } = await import("@/components/product/content/postgres");
  const { computeContent } = await import("@/components/product/content/compute");

  for (const [path, content] of [
    ["/postgres", postgresContent],
    ["/compute", computeContent],
  ] as const) {
    const document = renderMarkdownDocument(markdownPages[path], baseUrl);

    assert.ok(document.includes(content.hero.headline), `${path}: hero headline missing`);
    assert.ok(document.includes(content.hero.subheadline), `${path}: subheadline missing`);
    if (path === "/postgres") {
      assert.match(document, /No credit card/);
    }
    assert.ok(document.includes(content.problem.headline), `${path}: problem headline missing`);
    assert.ok(document.includes(content.features.headline), `${path}: features headline missing`);
    assert.ok(document.includes(content.cta.headline), `${path}: cta headline missing`);
    assert.ok(document.includes(content.platform.body), `${path}: platform body missing`);

    for (const benefit of content.hero.benefits ?? []) {
      assert.ok(document.includes(benefit), `${path}: hero benefit missing: ${benefit}`);
    }
    for (const item of content.features.items) {
      assert.ok(document.includes(item.name), `${path}: feature missing: ${item.name}`);
      assert.ok(document.includes(item.description), `${path}: feature copy missing: ${item.name}`);
    }
    for (const outcome of content.problem.outcomes) {
      assert.ok(document.includes(outcome.label), `${path}: outcome missing: ${outcome.label}`);
    }
    for (const cta of [
      content.hero.primaryCta,
      content.hero.secondaryCta,
      content.cta.primaryCta,
      content.cta.secondaryCta,
    ]) {
      assert.ok(
        document.includes(`[${cta.label}](${cta.href})`),
        `${path}: CTA missing: ${cta.label} -> ${cta.href}`,
      );
    }
  }
});

test("/orm's extension cards match the directory", async () => {
  const { ormExtensions } = await import("@/components/product/content/orm");
  const { extensions } = await import("@prisma-docs/ui/data/extensions");
  for (const { slug, by, href } of ormExtensions.cards) {
    if (href) continue;
    assert.equal(extensions.find((entry) => entry.slug === slug)?.author.name, by, slug);
  }
});

test("/orm inherits its copy from the page's own content module", async () => {
  const content = await import("@/components/product/content/orm");
  const document = renderMarkdownDocument(markdownPages["/orm"], baseUrl);

  // Drawn on the page rather than written: the switch, the SQL behind it, the
  // graph's captions and the agents illustration.
  const VISUAL_ONLY = new Set<unknown>([
    content.LANGUAGE_SWITCH,
    content.ormHeroCode.migration,
    content.ormHeroCode.statement,
    content.ormHeroCode.headings,
    content.ormHero.name,
    content.ormHero.headline,
    content.ormStart.prompt.short,
    content.ormLanguage.contract.file,
    content.ormLanguage.query.file,
    content.ormLanguage.query.sql,
    content.ormLanguage.query.sqlHeading,
    content.ormLanguage.change.sqlHeading,
    content.ormLanguage.change.sql,
    content.ormMerging.database,
    content.ormMerging.promise.files,
    content.ormExtensions.example.model.file,
    content.ormExtensions.example.query.file,
    content.ormAgents.titles,
    content.ormAgents.statuses,
    content.ormStart.prompt.label,
    content.ormStart.prompt.copied,
    content.ormAgents.tasks,
    content.ormAgents.database,
    content.ormAgents.feed,
    content.ORM_SUPPORT_LABELS,
  ]);
  const IDENTIFIERS = new Set(["id", "status", "slug", "icon", "account"]);

  const missing: string[] = [];
  let checked = 0;
  const visit = (value: unknown, path: string) => {
    if (VISUAL_ONLY.has(value)) return;
    if (typeof value === "string") {
      checked++;
      if (!document.includes(value)) missing.push(`${path}: ${value}`);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    for (const [key, child] of Object.entries(value)) {
      if (!IDENTIFIERS.has(key)) visit(child, `${path}.${key}`);
    }
  };
  for (const [name, value] of Object.entries(content)) {
    if (name !== "ORM_PAGE_TITLE" && name !== "ORM_PAGE_DESCRIPTION") visit(value, name);
  }

  assert.ok(checked > 100, `only ${checked} strings were checked`);
  assert.deepEqual(missing, [], "/orm.md has fallen behind the page");
});

test("/studio inherits its copy from the page's own content module", async () => {
  // Every heading and line page.tsx renders comes from studio-content.ts, so
  // assert each one reaches the markdown.
  const {
    QUICK_ACCESS,
    STUDIO_COMPARISON,
    STUDIO_EMBED,
    STUDIO_FAQ,
    STUDIO_HERO,
    STUDIO_TOUR,
    OPEN_STUDIO_COMMAND,
  } = await import("@/app/studio/studio-content");
  const document = renderMarkdownDocument(markdownPages["/studio"], baseUrl);
  const expect = (text: string, what: string) =>
    assert.ok(document.includes(text), `/studio: ${what} missing: ${text}`);

  expect(STUDIO_HERO.headline, "hero headline");
  expect(STUDIO_HERO.subheadline, "hero subheadline");
  expect(`## ${QUICK_ACCESS.title}`, "quick access heading");
  expect(`### ${QUICK_ACCESS.local.title}`, "local path heading");
  expect(`### ${QUICK_ACCESS.console.title}`, "console path heading");
  for (const point of QUICK_ACCESS.console.points) expect(point, "console point");
  expect(OPEN_STUDIO_COMMAND, "launch command");
  expect(QUICK_ACCESS.local.description, "local path description");
  expect(`## ${STUDIO_TOUR.title}`, "tour heading");
  for (const stop of STUDIO_TOUR.stops) {
    expect(`### ${stop.title}`, "tour stop heading");
    expect(stop.description, "tour stop description");
  }
  expect(`## ${STUDIO_EMBED.title}`, "embed heading");
  expect(STUDIO_EMBED.intro, "embed intro");
  for (const useCase of STUDIO_EMBED.useCases) expect(useCase, "embed use case");
  expect(STUDIO_EMBED.facts, "embed facts");
  expect(STUDIO_EMBED.code, "embed snippet");
  expect(`## ${STUDIO_COMPARISON.title}`, "comparison heading");
  // The header links, logos and colour logos are parallel arrays to
  // `columns`; a column added, removed or reordered in one but not the others
  // would ship the wrong link or logo with every other check still green.
  const columnCount = STUDIO_COMPARISON.columns.length;
  for (const [name, list] of Object.entries({
    columnLinks: STUDIO_COMPARISON.columnLinks,
    columnLogos: STUDIO_COMPARISON.columnLogos,
    columnLogosDarkMark: STUDIO_COMPARISON.columnLogosDarkMark,
    columnLogosColor: STUDIO_COMPARISON.columnLogosColor,
  })) {
    assert.equal(list.length, columnCount, `/studio: ${name} must have one entry per column`);
  }
  for (const row of STUDIO_COMPARISON.rows) {
    assert.equal(
      row.cells.length,
      columnCount,
      `/studio: "${row.label}" needs one cell per column`,
    );
  }
  for (const src of [...STUDIO_COMPARISON.columnLogos, ...STUDIO_COMPARISON.columnLogosColor]) {
    if (src) assert.ok(existsSync(join(siteRoot, "public", src)), `/studio: logo missing: ${src}`);
  }
  expect(
    `| ${[
      STUDIO_COMPARISON.corner,
      ...STUDIO_COMPARISON.columns.map(
        (column, i) => `[${column}](${STUDIO_COMPARISON.columnLinks[i]})`,
      ),
    ].join(" | ")} |`,
    "comparison header",
  );
  for (const row of STUDIO_COMPARISON.rows) {
    expect(`| ${[row.label, ...row.cells].join(" | ")} |`, "comparison row");
  }
  for (const item of STUDIO_FAQ) {
    expect(`### ${item.question}`, "FAQ question");
    expect(item.answer, "FAQ answer");
  }
});

test("/stack inherits its copy from the page's own content module", async () => {
  // Same idea as the product pages: every string page.tsx hands its sections
  // comes from app/stack/content.ts, so assert each one reaches the markdown.
  const { bestFor, comparison, cta, hero, stack, when } = await import("@/app/stack/content");
  const document = renderMarkdownDocument(markdownPages["/stack"], baseUrl);
  const expect = (text: string, what: string) =>
    assert.ok(document.includes(text), `/stack: ${what} missing: ${text}`);

  expect(hero.headline, "hero headline");
  expect(hero.subheadline, "hero subheadline");
  for (const benefit of hero.benefits ?? []) expect(benefit, "hero benefit");
  for (const link of [hero.primaryCta, hero.secondaryCta]) {
    expect(`[${link.label}](${link.href})`, "hero CTA");
  }

  for (const product of [stack.orm, stack.postgres, stack.compute]) {
    expect(product.body, "stack product lede");
    for (const bullet of product.bullets) expect(bullet, "stack product bullet");
  }
  expect(stack.studio.body, "Studio description");
  expect(stack.cli.body, "CLI description");

  expect(comparison.headline, "comparison headline");
  for (const row of comparison.rows) {
    expect(`| ${row.point} | ${row.assembled} | ${row.prisma} |`, "comparison row");
  }

  expect(when.headline, "when-to-use headline");
  expect(when.intro, "when-to-use intro");
  for (const item of when.items) {
    expect(item.title, "when-to-use card");
    expect(item.body, "when-to-use card copy");
  }

  expect(bestFor.headline, "best-for headline");
  expect(bestFor.intro, "best-for intro");
  for (const item of bestFor.items) {
    expect(item.title, "audience");
    expect(item.body, "audience copy");
  }

  expect(cta.headline, "closing CTA headline");
  expect(cta.body, "closing CTA body");
  for (const check of cta.checks) expect(check.label, "closing CTA check");
});

test("llms.txt lists every rendition and links its .md URL", async () => {
  const { buildLlmsIndexContent, buildLlmsFullContent } = await import("@/app/llms-content");

  const index = buildLlmsIndexContent(baseUrl);
  for (const page of markdownPageList) {
    const markdownUrl = page.path === "/" ? `${baseUrl}/index.md` : `${baseUrl}${page.path}.md`;
    assert.ok(index.includes(page.title), `llms.txt is missing ${page.path}`);
    assert.ok(index.includes(markdownUrl), `llms.txt does not link ${markdownUrl}`);
  }

  const full = buildLlmsFullContent(baseUrl);
  for (const page of markdownPageList) {
    // The whole body, not a summary.
    assert.ok(full.includes(page.h1), `llms-full.txt is missing the ${page.path} H1`);
    assert.ok(
      full.includes(page.renderBody().split("\n")[0]),
      `llms-full.txt does not embed the ${page.path} body`,
    );
  }
});
