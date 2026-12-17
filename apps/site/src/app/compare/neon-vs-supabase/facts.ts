import { rivalFacts } from "../rival";
import {
  COMPARE_ROWS,
  NEON_VS_SUPABASE_PATH,
  NEON_VS_SUPABASE_PUBLISHED,
  NEON_VS_SUPABASE_UPDATED,
  PRICING,
  TOOLS,
} from "./_content";
import { getNeonVsSupabaseReadingStats } from "./_sections";

/** Machine-readable feature and pricing cells with a source on every value. */
export function getNeonVsSupabaseFacts() {
  return rivalFacts({
    path: NEON_VS_SUPABASE_PATH,
    dateChecked: NEON_VS_SUPABASE_UPDATED.iso,
    keys: ["neon", "prisma", "supabase"] as const,
    tools: TOOLS,
    features: COMPARE_ROWS,
    pricing: PRICING,
  });
}

/** Article JSON-LD fields that sit on top of the shared comparison graph. */
export function getNeonVsSupabaseArticleFields() {
  const { wordCount, timeRequired } = getNeonVsSupabaseReadingStats();
  return {
    datePublished: NEON_VS_SUPABASE_PUBLISHED.iso,
    dateModified: NEON_VS_SUPABASE_UPDATED.iso,
    wordCount,
    timeRequired,
    about: [TOOLS.neon, TOOLS.supabase, TOOLS.prisma].map((tool) => ({
      "@type": "SoftwareApplication" as const,
      ...tool,
    })),
  };
}
