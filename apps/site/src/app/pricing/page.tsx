import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { StaticReveals } from "@/components/motion/reveal";
import { createPageMetadata } from "@/lib/page-metadata";
import { CompareLinks } from "@/components/sections/compare-links";
import { PRICING_COMPARE_INTRO } from "@/components/sections/compare-links-data";
import { CtaBurst } from "@/components/sections/cta-burst";
import { PricingCostControls } from "@/components/sections/pricing-cost-controls";
import { PricingAtAGlance } from "@/components/sections/pricing-at-a-glance";
import { PricingComparison } from "@/components/sections/pricing-comparison";
import { PRICING_FAQS, PricingFaq } from "@/components/sections/pricing-faq";
import { PricingHero } from "@/components/sections/pricing-hero";
import { PricingPlans } from "@/components/sections/pricing-plans";
import { PricingSpecTable } from "@/components/sections/pricing-spec-table";
import { TestimonialsReveal } from "@/components/sections/testimonials-reveal";
import { createBreadcrumbStructuredData, createFaqStructuredData } from "@/lib/structured-data";

export const metadata = createPageMetadata({
  title: "Prisma Pricing | Usage-Based Plans for Postgres and Compute",
  description:
    "Usage-based pricing for your whole stack — Prisma Compute app hosting and Prisma Postgres databases. Pay for the work your app does, not seats or deploys. Free tier with no time limit, hard spend limits on every paid plan.",
  path: "/pricing",
  ogKicker: "Pricing",
});

// Built from the approved V2 pricing copy, in V2's order (CTA then FAQs).
// Compute GA launch (Shane, 2026-08-24): Compute pricing lives inside the
// existing structures — included allowances on the plan cards, rates and
// allowances as a group in the spec table — NOT as a separate section, hero
// subhead, or strip (all three were tried and removed on Shane's feedback:
// "we already have a table for these things").
// What's never billed is the list in PricingCostControls' third card ("Free
// on every plan"); the calculator has its own page, /pricing/calculator.
//
// Order: the plans table inside the hero panel (the client, 2026-07-30:
// reachable without scrolling), then PricingCostControls, PricingComparison,
// PricingSpecTable ("Compare plans") and the FAQ.
// Still to come: the full limits table Ankur asked for — blocked on the
// unanswered rows (Free-tier backups, compliance on Free/Starter, support).
// FAQPage JSON-LD from the same PRICING_FAQS strings the visible FAQ renders,
// with link and code markup reduced to plain text by the helper. The create-db
// answer is left out: create-db's lifetime is whatever the tool prints when it
// creates the database, and the structured data does not repeat a fixed figure
// for it. The entry is matched on its answer naming create-db, not on the
// question text, so rewording the question does not bring it back.
// No Product or Offer markup: the plan prices live in the tables above.
const pricingFaqStructuredData = createFaqStructuredData(
  "/pricing",
  PRICING_FAQS.filter(({ answer }) => !/create-db/.test(answer)).map(({ question, answer }) => ({
    question,
    answer,
  })),
  "Prisma pricing FAQ",
);
const pricingBreadcrumbStructuredData = createBreadcrumbStructuredData([
  { name: "Prisma", path: "/" },
  { name: "Pricing", path: "/pricing" },
]);

export default function PricingPage() {
  return (
    // No scroll-in animation on this page: everything is in place when you
    // get to it (client, 2026-11-22). See StaticReveals in motion/reveal.tsx.
    <StaticReveals>
      <JsonLd id="pricing-faq-structured-data" data={pricingFaqStructuredData} />
      <JsonLd id="pricing-breadcrumb-structured-data" data={pricingBreadcrumbStructuredData} />
      {/* The headline and the plans table share the hero's wrapped panel, per
          the client (2026-07-30); the page resumes outside it from the cost
          controls on. */}
      <PricingHero>
        <PricingPlans />
      </PricingHero>
      {/* Right under the plan cards, where Vercel puts its "No idle, no waste" /
          "Control your spending" pair (client, 2026-11-22): the worry about a
          runaway bill is answered next to the prices that raise it. */}
      <PricingCostControls />
      <PricingComparison />
      {/* One row per plan in plain cells (price, credit card, included
          operations and storage, databases, backups, point-in-time recovery),
          read from the hero table's data; see pricing-at-a-glance.tsx. */}
      <PricingAtAGlance />
      <PricingSpecTable />
      <TestimonialsReveal />
      {/* V2's closing CTA, copy verbatim. CtaBurst is the site's CTA idiom —
          fully parameterised, so this is copy only, no new component. */}
      <CtaBurst
        headline="Start building on Prisma today"
        headlineMaxWidth="max-w-[24ch]"
        body="Prisma ORM is free and always will be. Spin up a Prisma Postgres database and deploy your first app in minutes."
        checks={[
          {
            label: "No credit card required to start",
            color: "text-prism-cyan-500",
          },
          {
            label: "Free tier with no time limit",
            color: "text-prism-yellow-400",
            href: "/postgres/free-postgresql-hosting",
          },
          {
            label: "Upgrade or downgrade anytime",
            color: "text-prism-red-500",
          },
        ]}
        primaryCta={{
          label: "Get started free",
          href: "https://console.prisma.io/sign-up",
        }}
        secondaryCta={{ label: "Talk to us", href: "/contact" }}
      />
      <PricingFaq />
      {/* The "Compare Prisma" reading list (2026-09-30): the comparison posts
          and the import guide, for readers weighing Prisma against other
          options. The list is shared with /postgres, the sentence above it
          is this page's own; see sections/compare-links.tsx. */}
      <CompareLinks intro={PRICING_COMPARE_INTRO} />
    </StaticReveals>
  );
}
