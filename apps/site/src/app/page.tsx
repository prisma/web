import { HomePage, homePageMetadata } from "@/components/homepage/home-page";

export const metadata = homePageMetadata;

/**
 * The homepage as it is today: version A (`control`) of the hero A/B test.
 * Version B is `app/variants/[variant]/page.tsx`, served at `/` by the proxy
 * (see lib/homepage-experiment.ts).
 */
export default function Page() {
  return <HomePage variant="control" />;
}
