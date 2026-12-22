import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { createPageMetadata } from "@/lib/page-metadata";
import { postgresContent } from "@/components/product/content/postgres";
import { ProductPage } from "@/components/product/product-page";
import {
  createBreadcrumbStructuredData,
  createFaqStructuredData,
  createSoftwareApplicationStructuredData,
} from "@/lib/structured-data";

export const metadata = createPageMetadata({
  title: "Prisma Postgres | Serverless PostgreSQL database for TypeScript apps",
  description:
    "Managed PostgreSQL hosting from Prisma: a cloud PostgreSQL database with instant setup, connection pooling, automated backups, and usage-based pricing.",
  path: "/postgres",
  ogKicker: "Prisma Postgres",
  ogAccent: "yellow",
});

// FAQPage JSON-LD is deliberately page-scoped (2026-10-08 /postgres SEO pass).
// The same strings feed the visible accordion (sections/faq.tsx) and the
// structured data below, with inline link and code markup stripped back to
// plain text by `createFaqStructuredData` so the two copies cannot drift.
// Only /postgres carries one today; add others page by page as their briefs
// ask for it.
const postgresFaqStructuredData = postgresContent.faq
  ? createFaqStructuredData(
      "/postgres",
      postgresContent.faq.map(({ question, answer }) => ({ question, answer })),
      "Prisma Postgres FAQ",
    )
  : null;

// The product and its place on the site, from the copy this page shows: the
// product name and hero subheadline. No operatingSystem or offers: the page
// states neither, and the plan prices live on /pricing.
const postgresProductStructuredData = [
  createSoftwareApplicationStructuredData({
    path: "/postgres",
    name: postgresContent.name,
    description: postgresContent.hero.subheadline,
    operatingSystem: null,
    offers: null,
  }),
  createBreadcrumbStructuredData([
    { name: "Prisma", path: "/" },
    { name: postgresContent.name, path: "/postgres" },
  ]),
];

// /postgres uses the standard product-page shape (hero, problem, features,
// cross-sell, testimonials, closer), so it goes through ProductPage rather
// than composing the sections itself.
export default function PostgresPage() {
  return (
    <>
      <JsonLd id="postgres-structured-data" data={postgresProductStructuredData} />
      {postgresFaqStructuredData ? (
        <JsonLd id="postgres-faq-structured-data" data={postgresFaqStructuredData} />
      ) : null}
      <ProductPage content={postgresContent} faqId="faq" />
    </>
  );
}
