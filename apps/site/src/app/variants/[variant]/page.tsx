import { HomePage, homePageMetadata } from "@/components/homepage/home-page";
import { TEST_PATH, TEST_PATH_PREFIX } from "@/lib/homepage-experiment";

/**
 * Version B (`test`) of the homepage hero A/B test, built statically like the
 * homepage. This path is never public: `src/proxy.ts` rewrites `/` here for
 * visitors in the test group and redirects any direct request for it to `/`.
 * The dynamic segment keeps it out of the sitemap, and the metadata is the
 * homepage's, canonical `/` included, because `/` is where it is seen.
 *
 * It must not set a robots noindex tag: that tag would be served at `/`.
 */
type Params = { variant: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return [{ variant: TEST_PATH.slice(TEST_PATH_PREFIX.length) }];
}

export const metadata = homePageMetadata;

export default function Page() {
  return <HomePage variant="test" />;
}
