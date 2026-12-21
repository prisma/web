import { splitMicroline } from "@/components/product/microline";
import type { OrmFeatureTile } from "@/components/product/content/orm";
import type { ProductPageContent } from "@/components/product/types";
import { bulletList, ctaList, definitionList, heading, joinBlocks, paragraphs } from "./blocks";
import { renderCompareLinksMarkdown } from "./compare-links";
import { renderTestimonialsMarkdown } from "./testimonials";

/**
 * Markdown rendition of the product page template (src/components/product/*).
 *
 * /orm, /postgres and /compute are all instances of `ProductPageContent`, so
 * their Markdown is generated from the exact object the React page renders
 * from — there is no second copy of the marketing text to drift. Only the
 * template's own framing headings ("Built to work with the rest of Prisma",
 * the swap line, the testimonials heading) are string literals here, because
 * they are literal JSX in the section components; `markdown-parity.test.ts`
 * scans those components and fails if one of them changes.
 */

/** product-platform.tsx renders this h2 above `platform.body` on every page. */
export const PRODUCT_PLATFORM_HEADING = "Built to work with the rest of Prisma";
/** product-platform.tsx: SWAP_LINE, the bolded line under `platform.body`. */
export const PRODUCT_PLATFORM_SWAP_LINE = "Best together. Swappable when needed.";
/** product-page.tsx / app/orm/page.tsx pass this to <TestimonialsReveal />. */
export const PRODUCT_TESTIMONIALS_HEADING = "Trusted by 500K+ TypeScript developers";
/** sections/faq.tsx's default heading, which product-page.tsx renders `content.faq` under. */
export const PRODUCT_FAQ_HEADING = "FAQ";

/** A section rendered between the template's own sections, in page order. */
export type ProductExtraSection =
  | {
      kind: "narrative";
      headline: string;
      paragraphs: string[];
    }
  | {
      kind: "detail-blocks";
      headline: string;
      bridge: string;
      blocks: { name: string; description: string }[];
    }
  | {
      // /orm's walkthrough (app/orm/_components/orm-workflow.tsx). Its tabs
      // show one step at a time; Markdown lists every step with its files.
      kind: "workflow";
      headline: string;
      bridge: string;
      steps: {
        title: string;
        description: string;
        files: { name: string; kind: "prisma" | "ts" | "terminal"; code: string }[];
      }[];
    }
  | {
      // /orm's features (app/orm/_components/orm-features.tsx): each tile's
      // visual is written out as text or code.
      kind: "feature-tiles";
      headline: string;
      bridge: string;
      link: { label: string; href: string };
      tiles: OrmFeatureTile[];
    };

export type ProductMarkdownOptions = {
  content: ProductPageContent;
  /** Sections the page composes between the hero and the problem, in render order. */
  afterHero?: ProductExtraSection[];
  /** Sections the page composes between features and platform, in render order. */
  afterFeatures?: ProductExtraSection[];
  /** A section the page renders in place of product-features.tsx. */
  features?: ProductExtraSection;
  /** Where the page renders product-problem.tsx: after the hero, or just above the closing CTA. */
  problemAt?: "top" | "end";
  /** Whether the page renders <TestimonialsReveal />. /compute does not. */
  testimonials?: boolean;
};

function codeFence(language: string, code: string): string {
  return ["```" + language, code, "```"].join("\n");
}

function renderFeatureVisual(visual: OrmFeatureTile["visual"]): string {
  switch (visual.kind) {
    case "graph":
      return paragraphs(visual.caption);
    case "code":
      return joinBlocks(
        visual.files.map((file) =>
          joinBlocks([`\`${file.name}\`:`, codeFence(file.kind, file.code)]),
        ),
      );
    case "packages":
      return joinBlocks([
        `${visual.caption}:`,
        bulletList(visual.packages.map((pkg) => `[\`${pkg.name}\`](${pkg.href})`)),
      ]);
    case "bars":
      return joinBlocks([
        `${visual.label} (${visual.note.toLowerCase()}):`,
        bulletList(visual.rows.map((row) => `${row.name}: ${row.value.toLocaleString("en-GB")}`)),
      ]);
    case "command":
      return joinBlocks([codeFence("bash", visual.command), paragraphs(visual.note)]);
  }
}

function renderExtraSection(section: ProductExtraSection): string {
  if (section.kind === "feature-tiles") {
    return joinBlocks([
      heading(2, section.headline),
      paragraphs(section.bridge),
      ...section.tiles.map((tile) =>
        joinBlocks([
          heading(3, tile.title),
          paragraphs(tile.description),
          bulletList(tile.points),
          renderFeatureVisual(tile.visual),
          tile.link ? `[${tile.link.label}](${tile.link.href})` : undefined,
        ]),
      ),
      `[${section.link.label}](${section.link.href})`,
    ]);
  }
  if (section.kind === "workflow") {
    return joinBlocks([
      heading(2, section.headline),
      paragraphs(section.bridge),
      ...section.steps.map((step, i) =>
        joinBlocks([
          heading(3, `${i + 1}. ${step.title}`),
          paragraphs(step.description),
          ...step.files.map((file) =>
            joinBlocks([
              `\`${file.name}\`:`,
              codeFence(file.kind === "terminal" ? "text" : file.kind, file.code),
            ]),
          ),
        ]),
      ),
    ]);
  }
  if (section.kind === "narrative") {
    return joinBlocks([heading(2, section.headline), paragraphs(section.paragraphs)]);
  }

  return joinBlocks([
    heading(2, section.headline),
    paragraphs(section.bridge),
    definitionList(section.blocks),
  ]);
}

/** The page's `<h1>`: product-hero.tsx renders `hero.headline` into it. */
export function productH1(content: ProductPageContent): string {
  return content.hero.headline;
}

/** The paragraph directly under the h1. */
export function productSubheadline(content: ProductPageContent): string {
  return content.hero.subheadline;
}

function productMicrolineMarkdown(microline: string, href?: string, linkText?: string): string {
  if (!href) return microline;
  const { before, link, after } = splitMicroline(microline, linkText);
  return `${before}[${link}](${href})${after}`;
}

export function renderProductMarkdown({
  content,
  afterHero = [],
  afterFeatures = [],
  features: featuresSection,
  problemAt = "top",
  testimonials = true,
}: ProductMarkdownOptions): string {
  const { hero, problem, features, platform, cta } = content;
  const problemSection = joinBlocks([
    heading(2, problem.headline),
    paragraphs(problem.body),
    bulletList(problem.outcomes.map((outcome) => outcome.label)),
  ]);

  return joinBlocks([
    // Hero. The h1 and subheadline are emitted by the caller, so this picks up
    // at the announcement, the CTAs, the reassurance microline and the benefits.
    hero.announcement
      ? `${hero.announcement.text}. [${hero.announcement.link}](${hero.announcement.href})`
      : undefined,
    ctaList([hero.primaryCta, hero.secondaryCta]),
    hero.microline
      ? productMicrolineMarkdown(hero.microline, hero.microlineHref, hero.microlineLink)
      : undefined,
    hero.related ? `[${hero.related.label}](${hero.related.href})` : undefined,
    hero.benefits ? bulletList([...hero.benefits]) : undefined,
    // product-tour.tsx shows one stop at a time behind a tab strip. Markdown
    // has no tabs, so every stop is listed.
    hero.tour?.length
      ? joinBlocks([
          heading(3, `${content.name} at a glance`),
          definitionList(
            hero.tour.map((stop) => ({ name: stop.label, description: stop.caption })),
          ),
        ])
      : undefined,

    ...afterHero.map(renderExtraSection),

    // product-problem.tsx
    problemAt === "top" ? problemSection : undefined,

    // product-features.tsx, or the page's own section in its place
    featuresSection
      ? renderExtraSection(featuresSection)
      : joinBlocks([
          heading(2, features.headline),
          paragraphs(features.bridge),
          definitionList(features.items),
        ]),

    ...afterFeatures.map(renderExtraSection),

    // product-platform.tsx
    heading(2, PRODUCT_PLATFORM_HEADING),
    paragraphs(platform.body),
    paragraphs(`**${PRODUCT_PLATFORM_SWAP_LINE}**`),

    // sections/compare-links.tsx, when the page carries it (product-page.tsx)
    content.compare ? renderCompareLinksMarkdown(content.compare.intro) : undefined,

    // sections/faq.tsx, when the page carries one. Only the first accordion
    // item is open in the HTML; every answer is included here because the
    // Markdown has no interaction.
    content.faq
      ? joinBlocks([
          heading(2, PRODUCT_FAQ_HEADING),
          ...content.faq.flatMap((item) => [heading(3, item.question), paragraphs(item.answer)]),
        ])
      : undefined,

    // sections/testimonials-reveal.tsx
    testimonials ? renderTestimonialsMarkdown(PRODUCT_TESTIMONIALS_HEADING) : undefined,

    problemAt === "end" ? problemSection : undefined,

    // product-cta.tsx -> sections/cta-burst.tsx
    heading(2, cta.headline),
    paragraphs(cta.body),
    bulletList(cta.benefits),
    ctaList([cta.primaryCta, cta.secondaryCta]),
  ]);
}
