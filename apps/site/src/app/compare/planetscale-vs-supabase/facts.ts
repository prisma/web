import { rivalFacts } from "../rival";
import {
  COMPARE_ROWS,
  PLANETSCALE_VS_SUPABASE_PATH,
  PLANETSCALE_VS_SUPABASE_PUBLISHED,
  PLANETSCALE_VS_SUPABASE_UPDATED,
  PRICING,
  TOOLS,
} from "./_content";
import { getPlanetscaleVsSupabaseReadingStats } from "./_sections";

/** Machine-readable feature and pricing cells with a source on every value. */
export function getPlanetscaleVsSupabaseFacts() {
  return rivalFacts({
    path: PLANETSCALE_VS_SUPABASE_PATH,
    dateChecked: PLANETSCALE_VS_SUPABASE_UPDATED.iso,
    keys: ["planetscale", "prisma", "supabase"] as const,
    tools: TOOLS,
    features: COMPARE_ROWS,
    pricing: PRICING,
  });
}

/** Article JSON-LD fields that sit on top of the shared comparison graph. */
export function getPlanetscaleVsSupabaseArticleFields() {
  const { wordCount, timeRequired } = getPlanetscaleVsSupabaseReadingStats();
  return {
    datePublished: PLANETSCALE_VS_SUPABASE_PUBLISHED.iso,
    dateModified: PLANETSCALE_VS_SUPABASE_UPDATED.iso,
    wordCount,
    timeRequired,
    about: [TOOLS.planetscale, TOOLS.supabase, TOOLS.prisma].map((tool) => ({
      "@type": "SoftwareApplication" as const,
      ...tool,
    })),
  };
}
