import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Small provider icons for guide tables: `| <ProviderLogo id="neon" />Neon |`.
 * The provider's name stays in the cell as text, so the icon is decorative
 * (empty alt), and the guide's Markdown rendition drops the tag.
 *
 * Icons in public/logos/providers are each vendor's own site icon, downloaded
 * from their website on 2026-12-09: motherduck.com, pingcap.com (TiDB),
 * upstash.com, thenile.dev and render.com. The others were already in the repo,
 * including PlanetScale under public/icons. aws.svg and digitalocean.svg are copies of
 * the repo's public/icons files with a viewBox added, so they scale to 20 px.
 * scope.svg (the Scope benchmark's own site icon, tryscope.com) is used by
 * <ScopeScoreChart /> for its source line.
 */
export const PROVIDER_LOGOS = {
  "prisma-postgres": "/logos/prisma-logo-mark.svg",
  motherduck: "/logos/providers/motherduck.png",
  neon: "/icons/companies/neon.svg",
  "tidb-cloud": "/logos/providers/tidb.png",
  "upstash-redis": "/logos/providers/upstash.png",
  nile: "/logos/providers/nile.png",
  "railway-postgres": "/icons/companies/railway.svg",
  supabase: "/icons/companies/supabase.svg",
  "render-postgres": "/logos/providers/render.svg",
  "amazon-rds": "/logos/providers/aws.svg",
  digitalocean: "/logos/providers/digitalocean.svg",
  "planetscale-postgres": "/icons/companies/planetscale.svg",
} as const;

/** Logos in a single dark colour, or best shown as one (AWS): white on dark pages. */
const DARK_MARKS: ReadonlySet<ProviderLogoId> = new Set([
  "amazon-rds",
  "planetscale-postgres",
  "render-postgres",
]);

/** Dark logos with a light detail inside, which one flat colour would hide. */
const DARK_WITH_DETAIL: Partial<Record<ProviderLogoId, string>> = {
  "railway-postgres": "dark:grayscale dark:invert",
};

export type ProviderLogoId = keyof typeof PROVIDER_LOGOS;

export function ProviderLogo({ id }: { id: ProviderLogoId }) {
  const src = PROVIDER_LOGOS[id];
  if (!src) return null;
  return (
    <Image
      src={src}
      alt=""
      width={20}
      height={20}
      unoptimized
      className={cn(
        "not-prose mr-2 inline-block size-5 rounded-[4px] object-contain align-[-5px]",
        DARK_MARKS.has(id) ? "dark:brightness-0 dark:invert" : DARK_WITH_DETAIL[id],
      )}
    />
  );
}
