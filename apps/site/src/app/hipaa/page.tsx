import type { Metadata } from "next";
import { ProductNarrative } from "@/components/product/product-narrative";
import { CtaBurst } from "@/components/sections/cta-burst";
import { Faq } from "@/components/sections/faq";
import { IconCards } from "@/components/use-case/segment/sections";
import { closer, faqs, hero, migrate, security } from "./_content";
import { HipaaHero } from "./_hero";
import { HipaaPlan } from "./_plan";
import { HipaaResponsibilities } from "./_sections";
import { HipaaSteps } from "./_steps";
import { HipaaMigrateVisual } from "./_visuals";

// `/hipaa` — paid-traffic ad landing page for Business-plan HIPAA with a
// signed BAA. Ported from the conversionfactory fork (prisma-web#31), which
// built it inside the standalone `apps/site-redesign` preview. Here it lives
// in the live `apps/site` and is served at the same `/hipaa` URL.
//
// Copy is the Notion card "HIPAA Ad Landing Page - Copy" (V1), verbatim, in
// `_content.tsx`. Hero, plan and steps are the options picked from the
// 2026-12-17 exploration (C, B, B); the rest reuses live site sections
// (IconCards, ProductNarrative, Faq, CtaBurst).
//
// Chrome is stripped down: no site navigation and no site footer (dropped by
// `SiteChrome` via `isLandingPath`), and a HIPAA-specific header and footer
// from this route's `layout.tsx`. Kept out of search: `/postgres/hipaa` is
// the organic entry point and owns the ranking.
export const metadata: Metadata = {
  title: "HIPAA Compliant Postgres With a Signed BAA",
  description: hero.subheadline,
  robots: { index: false, follow: false },
};

export default function HipaaPage() {
  return (
    <>
      <HipaaHero />
      <HipaaPlan />
      <HipaaSteps />
      <IconCards
        headline={security.headline}
        intro={[security.intro]}
        items={security.items.map((item) => ({ ...item }))}
        columns="three"
      />
      <HipaaResponsibilities />
      <ProductNarrative
        headline={migrate.headline}
        paragraphs={[migrate.lede]}
        points={migrate.points}
        centerText
        illustration={<HipaaMigrateVisual />}
      />
      <Faq heading="FAQ" items={faqs} />
      <CtaBurst
        headline={closer.headline}
        headlineMaxWidth="max-w-[24ch]"
        body={closer.body}
        bodyMaxWidth="max-w-[62ch]"
        checks={[]}
        primaryCta={closer.primaryCta}
        secondaryCta={closer.secondaryCta}
        ctaLocation="hipaa_closer"
        wrapLabels
      />
    </>
  );
}
