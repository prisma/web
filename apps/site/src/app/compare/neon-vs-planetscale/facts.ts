import { rivalFacts } from "../rival";
import {
  COMPARE_ROWS,
  NEON_VS_PLANETSCALE_PATH,
  NEON_VS_PLANETSCALE_PUBLISHED,
  NEON_VS_PLANETSCALE_UPDATED,
  PRICING,
  TOOLS,
} from "./_content";
import { getNeonVsPlanetscaleReadingStats } from "./_sections";

/** Machine-readable feature and pricing cells with a source on every value. */
export function getNeonVsPlanetscaleFacts() {
  return rivalFacts({
    path: NEON_VS_PLANETSCALE_PATH,
    dateChecked: NEON_VS_PLANETSCALE_UPDATED.iso,
    keys: ["neon", "planetscale", "prisma"] as const,
    tools: TOOLS,
    features: COMPARE_ROWS,
    pricing: PRICING,
  });
}

/** Article JSON-LD fields that sit on top of the shared comparison graph. */
export function getNeonVsPlanetscaleArticleFields() {
  const { wordCount, timeRequired } = getNeonVsPlanetscaleReadingStats();
  return {
    datePublished: NEON_VS_PLANETSCALE_PUBLISHED.iso,
    dateModified: NEON_VS_PLANETSCALE_UPDATED.iso,
    wordCount,
    timeRequired,
    about: [TOOLS.neon, TOOLS.planetscale, TOOLS.prisma].map((tool) => ({
      "@type": "SoftwareApplication" as const,
      ...tool,
    })),
  };
}
