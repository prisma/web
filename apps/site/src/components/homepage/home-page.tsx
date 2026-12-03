import type { Metadata } from "next";
import { AgentLoop } from "@/components/sections/agent-loop";
import { Comparison } from "@/components/sections/comparison";
import { CtaBurst } from "@/components/sections/cta-burst";
import { Faq } from "@/components/sections/faq";
import { HeroHome } from "@/components/sections/hero-home";
import { HeroHomeB } from "@/components/sections/hero-home-b";
import { HowItWorks } from "@/components/sections/how-it-works";
import { LogoCloud } from "@/components/sections/logo-cloud";
import { PricingScale } from "@/components/sections/pricing-scale";
import { StackBento } from "@/components/sections/stack-bento";
import { TestimonialsReveal } from "@/components/sections/testimonials-reveal";
import { isExperimentEnabled, type Variant } from "@/lib/homepage-experiment";
import { ExperimentExposure } from "./experiment-exposure";

/**
 * Both builds of the homepage share this metadata: the test version is served
 * at `/` too (see lib/homepage-experiment.ts), so it must say it is `/`.
 */
export const homePageMetadata: Metadata = {
  // The homepage's Markdown rendition is /index.md, as in next.config.mjs's
  // Link header.
  alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
};

/** The homepage. Only the hero differs between the two versions of the A/B test. */
export function HomePage({ variant }: { variant: Variant }) {
  return (
    <>
      {variant === "test" ? <HeroHomeB /> : <HeroHome />}
      {/* Version B shows the customer logos inside its hero instead. */}
      {variant === "test" ? null : <LogoCloud />}
      <Comparison />
      <HowItWorks />
      <StackBento />
      <AgentLoop />
      <PricingScale />
      <TestimonialsReveal />
      <Faq />
      <CtaBurst ctaLocation="closing" />
      {/* Same condition as the proxy's assignment: no assignment, no exposure. */}
      {isExperimentEnabled() && <ExperimentExposure variant={variant} />}
    </>
  );
}
