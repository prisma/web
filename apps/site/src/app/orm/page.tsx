import { createPageMetadata } from "@/lib/page-metadata";
import { LogoList, ormCompanies } from "@/components/sections/logo-cloud";
import { TestimonialsReveal } from "@/components/sections/testimonials-reveal";
import {
  ormContent,
  ormFeatures,
  ormFeedback,
  ormMigrations,
  ormWorkflow,
} from "@/components/product/content/orm";
import { FeedbackLoop } from "@/components/product/illustrations/feedback-loop";
import { MigrationGraph } from "@/components/product/illustrations/migration-graph";
import { ProductCta } from "@/components/product/product-cta";
import { ProductDetailBlocks } from "@/components/product/product-detail-blocks";
import { ProductHero } from "@/components/product/product-hero";
import { getLiveProof } from "@/lib/github-stars";
import { ProductNarrative } from "@/components/product/product-narrative";
import { ProductPlatform } from "@/components/product/product-platform";
import { ProductProblem } from "@/components/product/product-problem";
import { OrmFeatures } from "./_components/orm-features";
import { OrmFieldTrace } from "./_components/orm-field-trace";
import { OrmWorkflow } from "./_components/orm-workflow";

export const metadata = createPageMetadata({
  title: "Prisma ORM | Type-Safe ORM for TypeScript and Node.js",
  description:
    "Prisma ORM is a type-safe ORM for TypeScript and Node.js. Model your data, run migrations, and query your database, with access your agent can't get wrong.",
  path: "/orm",
  ogKicker: "Prisma ORM",
  ogAccent: "cyan",
});

// /orm composes the product sections directly rather than going through
// ProductPage: V4 puts two extra top-level sections on this page — the
// migrations argument and the feedback blocks.
//
// Order changed on 2026-08-06. V4 ran the migrations argument between the
// problem and the features, so the page spent its first three sections on
// agent safety before it had said what the ORM is. Client review asked for the
// core value first, so Features (declarative schema, typed client) now follows
// the problem directly and the migrations argument comes after it.
export default async function OrmPage() {
  // The trust line under the hero's buttons: siteConfig.proof with the live
  // GitHub star count (lib/github-stars.ts), as on the homepage.
  const proof = await getLiveProof();
  return (
    <>
      {/* The background matches /studio's hero (2026-12-20): no card, the
          textured background running the full width, with the grain and the
          coloured bloom at half the shared hero's strength. The "Prisma ORM"
          kicker above the headline is left out, and the CTAs are /studio's:
          homepage-sized, the primary's halo held still, and the secondary a
          text link with an arrow. */}
      {/* The first screen, from lg, as on /studio: the hero fills whatever
          the logo band leaves, so the logos sit on the bottom edge of the
          screen. Capped at 72rem so zooming out doesn't stretch the hero.
          Below lg the two simply stack. */}
      <div className="lg:flex lg:min-h-[min(100svh,72rem)] lg:flex-col">
        <ProductHero
          proof={proof}
          bleed
          textureOpacity={0.03}
          bloomOpacity={0.5}
          // Trial of the Paper Shaders mesh gradient for the bloom
          // (2026-12-20); every other hero keeps the CSS bloom.
          bloom="mesh"
          // No striped prism ray behind the tour (2026-12-20).
          hideRay
          fillFold
          // Copy and visual side by side only from 1280px, where the field
          // trace lays itself out side by side; below that they stack.
          splitFrom="xl"
          hideKicker
          ctaSize="default"
          primaryStill
          secondaryAsLink
          name={ormContent.name}
          accent={ormContent.accent}
          hero={ormContent.hero}
          // The visual follows one field of the contract to everywhere it is
          // used (2026-12-20), in place of the shared product tour card.
          visualAspect={false}
          visual={
            // Short laptop screens (1366x768, 1280x800 and the like, under
            // 740px of window): the trace at 80%, so the logo band still
            // makes the first screen.
            <div className="xl:[@media(max-height:740px)]:[zoom:0.8]">
              <OrmFieldTrace />
            </div>
          }
        />
        {/* Social proof between the hero and the fold: a line of teams that
            build on Prisma ORM, in a band ruled like /studio's Quick access. */}
        <section
          aria-label="Companies that use Prisma"
          className="border-y border-black/[0.08] bg-white px-4 py-10 sm:px-8 lg:py-8"
        >
          <div className="mx-auto max-w-site">
            {/* Teams building on Prisma ORM (2026-12-20), in place of the
                homepage's companies. */}
            <LogoList logos={ormCompanies} lineFrom="xl" />
          </div>
        </section>
      </div>
      {/* Show, don't tell (2026-12-20): the workflow itself, with the real
          commands and output, before any marketing copy. */}
      <OrmWorkflow {...ormWorkflow} />
      {/* What's new in Prisma ORM 8 (2026-12-21), in place of the shared
          feature cards: six tiles from the launch post. */}
      <OrmFeatures {...ormFeatures} />
      <ProductNarrative
        headline={ormMigrations.headline}
        paragraphs={ormMigrations.paragraphs}
        illustration={<MigrationGraph />}
      />
      <ProductDetailBlocks
        headline={ormFeedback.headline}
        bridge={ormFeedback.bridge}
        blocks={ormFeedback.blocks}
        visual={<FeedbackLoop />}
      />
      <ProductPlatform platform={ormContent.platform} />
      <TestimonialsReveal heading="Trusted by 500K+ TypeScript developers" />
      {/* The problem statement closes the page (2026-12-21), just above
          the final call to action, instead of following the walkthrough. */}
      <ProductProblem problem={ormContent.problem} />
      <ProductCta cta={ormContent.cta} />
    </>
  );
}
