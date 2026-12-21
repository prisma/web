import type { ProductAccentName, ProductIconName } from "./icons";
import type { ProductIllustrationName } from "./illustrations";

type Cta = { label: string; href: string };
type Icon = ProductIconName;
type Illustration = ProductIllustrationName;

/**
 * One stop on the hero's product tour (see product-tour.tsx). Four per page —
 * enough to answer "what is this, and why this one" without the tab strip
 * wrapping to two lines inside the hero column.
 */
export type ProductTourStop = {
  /** Tab label. One or two words; the strip has to fit the hero column. */
  label: string;
  /** The claim this panel is evidence for, in one short sentence. */
  caption: string;
  illustration: Illustration;
};

// Content contract for the product page template. Copy source is the Notion
// request card "Product Page Batch One (3-5) - Copy", toggle **V4** — the final
// approved version. Earlier drafts (V1–V3) differ in headlines, CTAs and
// section count; don't copy from them. Standing guardrails live in the Notion
// page "Prisma — Context & Source of Truth".
//
// Client review on 2026-08-06 asked the pages to show the product before
// explaining it, and granted permission to rewrite copy where that requires it.
// Deviations from V4 are marked at the point they occur in content/.
//
// Each Platform page (/postgres, /compute, /orm) is an instance of this shape —
// see content/.
export type ProductPageContent = {
  /** Product name, prefixed ("Prisma ORM"). Either all three pages prefix or none do. */
  name: string;
  /**
   * Which product's canonical colour the hero tagline dot carries. Resolved
   * through PLATFORM_PRODUCT_ACCENTS so it matches the homepage and /brand.
   */
  accent: ProductAccentName;
  hero: {
    /** Outcome-focused, 6–10 words. */
    headline: string;
    /**
     * Substring of the headline that gets the glass-light glide (the phrase
     * that matters most). Keep it short — GlassGlide is deliberately
     * whitespace-nowrap from md up so the light travels an unbroken phrase, so
     * a long emphasis becomes one unbreakable token and overflows the column.
     * Roughly three words at the top of the headline clamp.
     */
    headlineEmphasis?: string;
    /**
     * One sentence: what it does, who it's for. Deliberately shorter than V4's
     * two — the second sentence pushed the primary CTA to ~700px, below the
     * fold on a 1440x800 laptop, and every page's second sentence was already
     * restated by the section under the hero.
     */
    subheadline: string;
    /**
     * Three specific benefits, or four when a page needs one for a named
     * audience (/postgres adds one for Prisma ORM users). Sit under the CTA,
     * not above it. Omit them when a custom visual already shows those steps.
     * Pages that pass them still render the same list. They render below
     * the CTA, so a fourth does not push it down.
     */
    benefits?: [string, string, string] | [string, string, string, string];
    primaryCta: Cta;
    secondaryCta: Cta;
    /**
     * A launch announcement above the headline: an Eclipse Badge, the news,
     * and a link (2026-12-20, for Prisma ORM 8 going GA).
     */
    announcement?: { badge: string; text: string; link: string; href: string };
    /** Reassurance directly under the CTA — price, licence or reach. */
    microline?: string;
    /** When set, the microline is a text link with this href. */
    microlineHref?: string;
    /**
     * Anchor text inside the microline. Defaults to the full microline.
     * Located with `indexOf`, so it can sit anywhere in the line.
     */
    microlineLink?: string;
    /** Optional in-page link under the microline, for a related comparison. */
    related?: { label: string; href: string };
    /**
     * The tour beside the copy (product-tour.tsx). Four stops. Pages still
     * carrying a single still frame fall back to `illustration`.
     */
    tour?: ProductTourStop[];
    /** The abstraction beside the copy. Falls back to a reserved placeholder. */
    illustration?: Illustration;
  };
  problem: {
    /** Names the friction. */
    headline: string;
    /**
     * The pain state before this product, one entry per paragraph. V4 sets the
     * closing "<Product> exists to change that." on its own line.
     */
    body: string[];
    /** Four outcome labels. */
    outcomes: { icon: Icon; label: string }[];
  };
  features: {
    /** States the outcome. */
    headline: string;
    /** 1–2 sentence bridge to the Prisma platform. */
    bridge: string;
    /** V4 ships 3 (ORM), 4 (Compute) and 5 (Postgres) — not a fixed four. */
    items: {
      name: string;
      description: string;
      /** Omitted where the approved copy carries no "Learn more" destination. */
      href?: string;
      illustration?: Illustration;
    }[];
  };
  platform: {
    /**
     * How this product shares a common layer with the rest of Prisma. The only
     * per-page copy in this section now — the layers, their alternatives and
     * the trade-off each swap carries are page-independent and live in
     * platform-stack.tsx.
     */
    body: string;
  };
  /**
   * The shared "Compare Prisma" reading list (sections/compare-links.tsx),
   * rendered after the platform section, with this page's own one-sentence
   * intro above it: the list repeats across pages, the sentence does not.
   * Added 2026-09-30 for /postgres. /compute carries it too and renders it
   * from app/compute/page.tsx, since that page does not go through ProductPage.
   */
  compare?: { intro: string };
  /**
   * A visible FAQ (sections/faq.tsx) after the platform section, in the words
   * people ask answer engines. Plain strings; the section recognises a tiny
   * inline syntax (`[text](/path)` for links, backticks for inline code) so
   * answers can carry real links and code chips without JSX in a .ts content
   * file. See `lib/faq-answer.tsx`.
   *
   * The Markdown rendition prints the raw strings. A FAQPage JSON-LD block is
   * added page-by-page where the SEO brief asks for it (see
   * `app/postgres/page.tsx`), generated from the same strings with the inline
   * markup stripped back to plain text, so visible and structured copy cannot
   * drift. /compute still ships without a FAQ schema; add one there only when
   * its brief asks for it.
   */
  faq?: { question: string; answer: string; group?: string }[];
  cta: {
    /**
     * The closer is deliberately per-page. Review feedback flagged all three
     * pages ending on an identical paragraph as reading templated, so the
     * headline and body are content — don't hoist them into a shared default.
     */
    headline: string;
    body: string;
    /** Three in V4. The trust line is spelled out here, not appended by the section. */
    benefits: string[];
    primaryCta: Cta;
    secondaryCta: Cta;
  };
};
