import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAnswerPages } from "@/lib/answer-pages";
import { answerProducts, type AnswerProduct } from "@/lib/answer-products";
import { createPageMetadata } from "@/lib/page-metadata";

/** Build canonical metadata for a registered product's guide directory. */
export function getGuideIndexMetadata(product: AnswerProduct) {
  const config = answerProducts[product];
  return createPageMetadata({
    title: config.guidesTitle,
    description: config.description,
    path: config.guidesPath,
    ogKicker: config.name,
    ogAccent: config.accent,
  });
}

type GuideIndexItem = {
  url: string;
  title: string;
  description: string;
  readingTime?: string;
};

const HIPAA_GUIDE_CARD: GuideIndexItem = {
  url: "/postgres/hipaa",
  title: "HIPAA compliant database and app hosting for healthcare",
  description: "A signed BAA covering Postgres and app hosting on the Business plan.",
};

function getGuideIndexItems(product: AnswerProduct): GuideIndexItem[] {
  const pages = getAnswerPages(product).map((page) => ({
    url: page.url,
    title: page.data.title,
    description: page.data.description,
    readingTime: page.data.readingTime,
  }));
  if (product !== "postgres") return pages;
  const gdprIndex = pages.findIndex((page) => page.url === "/postgres/eu-data-residency");
  const insertAt = gdprIndex === -1 ? 0 : gdprIndex + 1;
  return [...pages.slice(0, insertAt), HIPAA_GUIDE_CARD, ...pages.slice(insertAt)];
}

/** List a product's guide collection using the shared article-directory layout. */
export function GuideIndex({ product }: { product: AnswerProduct }) {
  const config = answerProducts[product];
  return (
    <section className="mx-auto max-w-site px-6 pb-24 pt-36 sm:px-8 sm:pt-44">
      <Link href={config.path} className="text-sm text-muted-foreground hover:text-foreground">
        {config.name}
      </Link>
      <h1 className="mt-6 font-heading text-4xl font-medium tracking-tight sm:text-5xl">
        {config.guidesTitle}
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {config.description}
      </p>
      <ul className="mt-14 max-w-4xl divide-y divide-border border-y border-border">
        {getGuideIndexItems(product).map((page) => (
          <li key={page.url}>
            <Link href={page.url} className="group flex items-start justify-between gap-6 py-8">
              <div>
                <h2 className="text-balance font-heading text-xl font-medium underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color] duration-[120ms] ease-out group-hover:decoration-prism-cyan-400 group-hover:duration-0 motion-reduce:transition-none sm:text-2xl">
                  {page.title}
                </h2>
                <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
                  {page.description}
                </p>
                {page.readingTime ? (
                  <p className="mt-4 text-sm text-muted-foreground">{page.readingTime}</p>
                ) : null}
              </div>
              <ArrowRight
                className="mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
