import type { ProviderLogoId } from "@/components/answer-pages/provider-logo";

/**
 * Overall success in Scope's database benchmark (runs 10 November to
 * 3 December 2026, https://tryscope.com/leaderboard/databases, checked
 * 2026-12-09): the top six providers and the average across all 42. Drawn by
 * <ScopeScoreChart /> and written out as text in the guide's Markdown.
 */
export const SCOPE_SCORES: ReadonlyArray<{
  name: string;
  logo: ProviderLogoId;
  value: number;
  highlight?: boolean;
}> = [
  { name: "Prisma Postgres", logo: "prisma-postgres", value: 83.1, highlight: true },
  { name: "MotherDuck", logo: "motherduck", value: 53.0 },
  { name: "Neon", logo: "neon", value: 44.1 },
  { name: "TiDB Cloud", logo: "tidb-cloud", value: 43.1 },
  { name: "Upstash Redis", logo: "upstash-redis", value: 42.0 },
  { name: "Nile", logo: "nile", value: 41.3 },
];

export const SCOPE_AVERAGE = 12.8;

export const SCOPE_SCORE_CHART_MARKDOWN = [
  "Overall success in Scope's benchmark, top six of 42 providers:",
  "",
  ...SCOPE_SCORES.map(({ name, value }) => `- ${name}: ${value.toFixed(1)}%`),
  `- Average across all 42 providers: ${SCOPE_AVERAGE}%`,
].join("\n");
