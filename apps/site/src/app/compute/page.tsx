import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { createPageMetadata } from "@/lib/page-metadata";
import {
  createBreadcrumbStructuredData,
  createFaqStructuredData,
  createSoftwareApplicationStructuredData,
} from "@/lib/structured-data";
import { computeContent } from "@/components/product/content/compute";
import { ProductCta } from "@/components/product/product-cta";
import { ProductFeatures } from "@/components/product/product-features";
import { ProductHero } from "@/components/product/product-hero";
import { ProductPlatform } from "@/components/product/product-platform";
import { ProductProblem } from "@/components/product/product-problem";
import { CompareLinks } from "@/components/sections/compare-links";
import { Faq } from "@/components/sections/faq";

export const metadata = createPageMetadata({
  title: "Prisma Compute | Host TypeScript apps (Node.js, Bun or Next.js) next to Postgres",
  // The entity wording shared with the homepage, /postgres and the docs, except
  // that the first sentence defines Compute as a platform-as-a-service (PaaS)
  // and leaves out "in one project". It dropped "on one plan" on 2026-10-07,
  // which read as one flat price: Starter is a $10 base and Compute usage is
  // metered on top. lib/markdown-pages.ts repeats it verbatim for the .md
  // rendition.
  description:
    "Prisma Compute is a platform-as-a-service (PaaS) for TypeScript apps (Node.js, Bun or Next.js) that runs them next to Prisma Postgres. Generally available since August 2026. Free plan, no credit card. Any Postgres client works; Prisma ORM is optional.",
  path: "/compute",
  ogKicker: "Prisma Compute",
  ogAccent: "red",
});

// /compute composes the product sections directly, like /orm: V4 gives this page
// no testimonial section, so it can't go through ProductPage. Apart from that
// it is the template's shape, including the two optional sections ProductPage
// renders for /postgres: the shared "Compare Prisma" list and a visible FAQ,
// both read from computeContent so lib/markdown/product.ts prints them in the
// same order.
// Structured data from the copy this page shows: the product name and hero
// subheadline (SoftwareApplication, with no operatingSystem or offers, since
// the page states neither), the path, and the visible FAQ, whose strings feed
// both the accordion and the FAQPage JSON-LD.
const computeStructuredData = [
  createSoftwareApplicationStructuredData({
    path: "/compute",
    name: computeContent.name,
    description: computeContent.hero.subheadline,
    operatingSystem: null,
    offers: null,
  }),
  createBreadcrumbStructuredData([
    { name: "Prisma", path: "/" },
    { name: computeContent.name, path: "/compute" },
  ]),
  ...(computeContent.faq
    ? [
        createFaqStructuredData(
          "/compute",
          computeContent.faq.map(({ question, answer }) => ({ question, answer })),
          "Prisma Compute FAQ",
        ),
      ]
    : []),
];

export default function ComputePage() {
  return (
    <>
      <JsonLd id="compute-structured-data" data={computeStructuredData} />
      <ProductHero
        name={computeContent.name}
        accent={computeContent.accent}
        hero={computeContent.hero}
      />
      <ProductProblem problem={computeContent.problem} />
      <ProductFeatures features={computeContent.features} />
      <ProductPlatform platform={computeContent.platform} />
      {computeContent.compare ? <CompareLinks intro={computeContent.compare.intro} /> : null}
      {computeContent.faq ? <Faq items={computeContent.faq} /> : null}
      <ProductCta cta={computeContent.cta} />
    </>
  );
}
