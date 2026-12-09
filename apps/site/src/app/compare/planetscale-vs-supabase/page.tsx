import localFont from "next/font/local";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import {
  getComparisonMetadata,
  getComparisonOgImageUrl,
  getComparisonStructuredData,
} from "@/lib/comparison-metadata";
import { createFaqStructuredData } from "@/lib/structured-data";
import { getBaseUrl } from "@/lib/url";
import { comparisonAuthorPerson } from "../byline";
import { RIVAL_AUTHOR } from "../rival";
import { FAQ, PLANETSCALE_VS_SUPABASE_PATH, PLANETSCALE_VS_SUPABASE_TITLE } from "./_content";
import { getPlanetscaleVsSupabaseArticleFields } from "./facts";
import { PlanetscaleVsSupabasePage } from "./_sections";

/** The docs' code face, shared with the other comparisons (one copy of the file). */
const monaSansMono = localFont({
  src: "../kysely/mona-sans-mono.woff2",
  variable: "--font-code",
  display: "swap",
  weight: "200 900",
});

export const metadata = getComparisonMetadata("planetscale-vs-supabase");

const faqStructuredData = createFaqStructuredData(
  PLANETSCALE_VS_SUPABASE_PATH,
  [...FAQ],
  PLANETSCALE_VS_SUPABASE_TITLE,
);

/** The shared comparison graph, with this page's author, dates, image, and tool entities. */
function articleStructuredData() {
  const base = getComparisonStructuredData("planetscale-vs-supabase");
  const [article, ...rest] = base["@graph"];
  return {
    ...base,
    "@graph": [
      {
        ...article,
        ...getPlanetscaleVsSupabaseArticleFields(),
        image: getComparisonOgImageUrl("planetscale-vs-supabase"),
        author: comparisonAuthorPerson(RIVAL_AUTHOR, getBaseUrl()),
      },
      ...rest,
    ],
  };
}

/** Render the comparison and its article, breadcrumb and FAQ structured data. */
export default function Page() {
  return (
    <>
      <JsonLd id="compare-planetscale-vs-supabase-article" data={articleStructuredData()} />
      <JsonLd id="compare-planetscale-vs-supabase-faq" data={faqStructuredData} />
      <div className={`${monaSansMono.variable} contents`}>
        <PlanetscaleVsSupabasePage />
      </div>
    </>
  );
}
