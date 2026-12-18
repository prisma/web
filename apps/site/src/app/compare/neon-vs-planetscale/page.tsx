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
import { FAQ, NEON_VS_PLANETSCALE_PATH, NEON_VS_PLANETSCALE_TITLE } from "./_content";
import { getNeonVsPlanetscaleArticleFields } from "./facts";
import { NeonVsPlanetscalePage } from "./_sections";

/** The docs' code face, shared with the other comparisons (one copy of the file). */
const monaSansMono = localFont({
  src: "../kysely/mona-sans-mono.woff2",
  variable: "--font-code",
  display: "swap",
  weight: "200 900",
});

export const metadata = getComparisonMetadata("neon-vs-planetscale");

const faqStructuredData = createFaqStructuredData(
  NEON_VS_PLANETSCALE_PATH,
  [...FAQ],
  NEON_VS_PLANETSCALE_TITLE,
);

/** The shared comparison graph, with this page's author, dates, image, and tool entities. */
function articleStructuredData() {
  const base = getComparisonStructuredData("neon-vs-planetscale");
  const [article, ...rest] = base["@graph"];
  return {
    ...base,
    "@graph": [
      {
        ...article,
        ...getNeonVsPlanetscaleArticleFields(),
        image: getComparisonOgImageUrl("neon-vs-planetscale"),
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
      <JsonLd id="compare-neon-vs-planetscale-article" data={articleStructuredData()} />
      <JsonLd id="compare-neon-vs-planetscale-faq" data={faqStructuredData} />
      <div className={`${monaSansMono.variable} contents`}>
        <NeonVsPlanetscalePage />
      </div>
    </>
  );
}
