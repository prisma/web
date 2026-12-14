import { CommandCard } from "@/components/landing/command-card";
import { startLanding } from "@/components/landing/content";
import { LandingPage, landingMetadata } from "@/components/landing/landing-page";

// The short page offered to visitors who arrive from a ChatGPT answer
// (utm_source=chatgpt.com) by the bar in @prisma-docs/ui. Not an ad page:
// the visitor's own campaign tags, stored on landing, go to the Console
// sign-up as on any other page.
export const metadata = landingMetadata(startLanding);

export default function StartLandingPage() {
  return <LandingPage content={startLanding} heroVisual={<CommandCard />} />;
}
