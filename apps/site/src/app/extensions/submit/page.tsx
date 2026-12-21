import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  UTILITY_HEADER_ACTION,
  UTILITY_HEADER_ARROW,
  UtilityPageHeader,
} from "@/components/brand/utility-page-header";
import { SubmitExtensionForm } from "@/components/extensions/submit-form";
import { createPageMetadata } from "@/lib/page-metadata";

const DOCS_PUBLISH = "https://www.prisma.io/docs/orm/extensions#publish-your-own";

export const metadata = createPageMetadata({
  title: "Submit a Prisma 8 extension",
  description:
    "List your Prisma ORM 8 extension in the Prisma extensions directory, where developers find packages that add databases, column types, indexes, and middleware. Submit with your coding agent or a short form.",
  path: "/extensions/submit",
  ogKicker: "Prisma 8 Extensions",
});

// /extensions/submit: the utility page header over the form and its live card preview.
export default function SubmitExtensionPage() {
  return (
    <>
      <UtilityPageHeader
        bloom="offset"
        title="Submit an extension"
        lead="The Prisma extensions directory is where developers find packages that add to Prisma ORM 8: support for a database, new column types and indexes, middleware, and more. List yours here so they can find and install it."
      >
        <Link href="/extensions" className={UTILITY_HEADER_ACTION}>
          <ArrowLeft
            aria-hidden
            className="size-4 transition-transform group-hover/action:-translate-x-0.5"
          />
          All extensions
        </Link>
        <a href={DOCS_PUBLISH} className={UTILITY_HEADER_ACTION}>
          How to build an extension
          <ArrowRight aria-hidden className={UTILITY_HEADER_ARROW} />
        </a>
      </UtilityPageHeader>

      <section className="bg-white pb-20 pt-8 lg:pb-24 lg:pt-12">
        <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
          <SubmitExtensionForm />
        </div>
      </section>
    </>
  );
}
