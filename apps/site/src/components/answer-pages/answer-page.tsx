import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Clock, Text as TextIcon } from "lucide-react";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { createFaqStructuredData } from "@/lib/structured-data";
import { getBaseUrl } from "@/lib/url";
import { formatAnswerDate, type AnswerPage as AnswerPageContent } from "@/lib/answer-pages";
import { getMDXComponents } from "@/mdx-components";
import { ConnectionPoolingDiagram } from "./connection-pooling-diagram";
import { ConnectionStringDiagram } from "./connection-string-diagram";
import { EnvironmentDiagram } from "./environment-diagram";
import { AgentsSnippet } from "./agents-snippet";
import { AnswerCta } from "./answer-cta";
import { AnswerQuestions } from "./answer-questions";
import { GuideShareList } from "./guide-share-list";
import { GuideToc } from "./guide-toc";
import { HeaderBeams } from "./header-beams";
import { HeaderDatabases } from "./header-databases";
import { HeaderRipple } from "./header-ripple";
import { ProviderLogo } from "./provider-logo";
import { ScopeScoreChart } from "./scope-score-chart";
import { PitrRestoreDiagram } from "./pitr-restore-diagram";
import { ServerlessPathsDiagram } from "./serverless-paths-diagram";
import { XPost, XPosts } from "./x-post";
import { getAnswerProduct } from "@/lib/answer-products";
import { getAnswerAuthorImage } from "@/lib/answer-authors";

// The docs' code face, so guide code blocks match apps/docs.
const monaSansMono = localFont({
  src: "../../../../../packages/eclipse/src/static/fonts/MonaSansMonoVF.woff2",
  variable: "--font-code",
  display: "swap",
  weight: "200 900",
});

// Conversion Factory's article structure, using the site's brand components.
// The reference's empty header image is deliberately absent.
/** Render a guide with article metadata, heading navigation and server-rendered FAQ answers. */
export function AnswerPage({ page }: { page: AnswerPageContent }) {
  const { data } = page;
  const product = getAnswerProduct(page.slugs[0]);
  const authorImage = getAnswerAuthorImage(data.author);
  const Body = data.body;
  const url = new URL(page.url, getBaseUrl()).toString();
  // Code-first pages show the FAQ inline, under a body heading, so the TOC
  // already lists it and the accordion at the end is left out.
  const codeFirst = data.format === "code-first";
  const toc = [
    ...data.toc.filter((item) => item.depth === 2),
    ...(codeFirst ? [] : [{ title: "Frequently asked questions", url: "#faq" }]),
  ].map(({ url, title }) => ({ url, title: data.tocLabels?.[url.slice(1)] ?? title }));

  return (
    <article
      className={`${monaSansMono.variable} overflow-x-clip bg-background pb-24 pt-32 sm:pt-40`}
    >
      <JsonLd
        id="answer-article-structured-data"
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: data.title,
          description: data.description,
          url,
          mainEntityOfPage: url,
          datePublished: data.date,
          dateModified: data.updatedAt,
          author: { "@type": "Person", name: data.author, url: data.authorUrl },
          publisher: { "@id": `${getBaseUrl()}#organization` },
        }}
      />
      <JsonLd
        id="answer-faq-structured-data"
        data={createFaqStructuredData(page.url, data.faq, data.title)}
      />
      <JsonLd
        id="answer-breadcrumb-structured-data"
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: product.name, item: new URL(product.path, getBaseUrl()).toString() },
            { name: "Guides", item: new URL(product.guidesPath, getBaseUrl()).toString() },
            { name: data.title, item: url },
          ].map((item, index) => ({ "@type": "ListItem", position: index + 1, ...item })),
        }}
      />

      {/* Laid out like a blog post's header (apps/blog/src/app/(blog)/[slug]/page.tsx):
          a quiet breadcrumb, the title across the column, the summary, then
          a byline of portrait, name, one date and the reading time, closed
          by a hairline. The optional header art sits behind it on the right. */}
      <header className="relative mx-auto max-w-site px-6 pt-4 sm:px-8 md:pt-8">
        {data.headerArt ? (
          // The art runs from the header's left edge to the right edge of the
          // screen, stops a pixel above the closing hairline and fades out
          // toward it, so it never touches the line. The page clips sideways
          // overflow (overflow-x-clip on <article>), so the bleed adds no
          // horizontal scroll.
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 bottom-px left-0 right-[calc(50%-50vw)] [mask-image:linear-gradient(to_bottom,black_55%,transparent_94%)]"
          >
            {data.headerArt === "ripple" ? <HeaderRipple /> : null}
            {data.headerArt === "beams" ? <HeaderBeams /> : null}
            {data.headerArt === "databases" ? <HeaderDatabases /> : null}
          </div>
        ) : null}
        <div className="relative border-b border-stroke-neutral pb-10 md:pb-12">
          <div className="relative">
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm text-foreground-neutral-weak"
            >
              <Link
                href={product.path}
                className="font-medium text-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
              >
                {product.name}
              </Link>
              <span aria-hidden className="text-foreground-neutral-weak/70">
                /
              </span>
              <Link
                href={product.guidesPath}
                className="transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
              >
                Guides
              </Link>
            </nav>
            <h1 className="mt-10 max-w-5xl text-balance break-words font-heading text-[clamp(1.875rem,1rem+3vw,3.25rem)] leading-[1.1] font-medium tracking-[-0.01em] text-foreground md:mt-14">
              {data.title}
            </h1>
            <div className="mt-5 max-w-[44rem] text-pretty text-lg leading-relaxed text-foreground-neutral-weak [&_code]:[overflow-wrap:anywhere]">
              {renderFaqAnswer(data.summary)}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-foreground-neutral-weak tabular-nums">
              <span className="flex items-center gap-2.5">
                {authorImage ? (
                  <Image
                    src={authorImage}
                    alt=""
                    width={28}
                    height={28}
                    priority
                    className="size-7 rounded-full object-cover ring-2 ring-background"
                  />
                ) : null}
                <a
                  href={data.authorUrl}
                  className="font-medium text-foreground no-underline underline-offset-4 hover:underline"
                >
                  {data.author}
                </a>
              </span>
              {/* One date, as on the blog: "Updated" when the guide changed
                  after it was published, otherwise the publish date. */}
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden className="size-3.5 text-foreground-neutral-weak/70" />
                {data.updatedAt !== data.date ? (
                  <span title={`Published ${formatAnswerDate(data.date)}`}>
                    Updated{" "}
                    <time dateTime={data.updatedAt}>{formatAnswerDate(data.updatedAt)}</time>
                  </span>
                ) : (
                  <time dateTime={data.date}>{formatAnswerDate(data.date)}</time>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock aria-hidden className="size-3.5 text-foreground-neutral-weak/70" />
                {data.readingTime}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* "On this page" in a right-hand rail, as on blog posts: the reading
          column first, then the contents, starting level with the body. */}
      <div className="mx-auto mt-12 grid max-w-site gap-10 px-6 sm:px-8 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_260px] xl:gap-24">
        <div className="min-w-0 max-w-3xl">
          {/* Below lg the right-hand rail is hidden, so phones and tablets get
              the same contents as a collapsed list above the body. */}
          <details className="group mb-10 rounded-lg border border-stroke-neutral lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 px-4 py-3 text-sm font-medium text-fd-muted-foreground transition-colors duration-[120ms] ease-out hover:text-fd-foreground motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
              <TextIcon aria-hidden className="size-4" />
              On this page
              <ChevronDown
                aria-hidden
                className="ml-auto size-4 transition-transform duration-150 ease-out group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="border-t border-stroke-neutral px-4 py-3">
              <GuideToc items={toc} />
            </div>
          </details>
          <div
            data-tables={data.tables}
            className="answer-prose prose max-w-none text-foreground prose-headings:scroll-mt-28 prose-headings:font-heading prose-headings:font-medium prose-headings:text-balance prose-h2:mt-14 prose-h2:text-2xl prose-h3:mt-8 prose-h3:text-xl prose-p:text-pretty prose-p:leading-[1.8] prose-strong:font-semibold prose-li:leading-[1.8] prose-li:text-pretty prose-code:break-words prose-th:text-left"
          >
            <Body
              components={getMDXComponents({
                ConnectionPoolingDiagram,
                ConnectionStringDiagram,
                EnvironmentDiagram,
                ServerlessPathsDiagram,
                PitrRestoreDiagram,
                XPost,
                XPosts,
                ProviderLogo,
                ScopeScoreChart,
                AgentsSnippet,
                AnswerQuestions: () => <AnswerQuestions faq={data.faq} />,
              })}
            />
          </div>

          {codeFirst ? null : (
            <section id="faq" aria-labelledby="faq-heading" className="mt-16 scroll-mt-28">
              <h2 id="faq-heading" className="font-heading text-2xl font-medium">
                Frequently asked questions
              </h2>
              <Accordion type="single" collapsible className="mt-6">
                {data.faq.map(({ question, answer }, index) => (
                  <AccordionItem key={question} value={`faq-${index}`}>
                    <AccordionTrigger className="text-base">{question}</AccordionTrigger>
                    <AccordionContent className="max-w-[70ch] text-base leading-relaxed text-foreground">
                      {renderFaqAnswer(answer)}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>
          )}

          <AnswerCta
            title={data.cta.title}
            description={data.cta.description}
            label={data.cta.label}
            href={data.cta.href}
            command={data.cta.command}
          />

          <nav aria-labelledby="related-guides-heading" className="mt-14">
            <h2 id="related-guides-heading" className="font-heading text-xl font-medium">
              Related guides
            </h2>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {data.related.map(({ title, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex items-center justify-between gap-4 py-4 text-sm"
                  >
                    <span className="underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color] duration-[120ms] ease-out group-hover:decoration-prism-cyan-400 group-hover:duration-0 motion-reduce:transition-none">
                      {title}
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <aside className="hidden lg:block">
          <nav
            aria-label="On this page"
            data-toc-rail
            className="sticky top-28 -ml-2 max-h-[calc(100vh-8rem)] overflow-y-auto pr-3 pl-2 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]"
          >
            {/* Share links, then a hairline, then the contents, as in the
                blog's rail (no theme switch: the site has no dark mode). */}
            <div className="mb-5 border-b border-stroke-neutral pb-4">
              <GuideShareList url={url} text={data.description} />
            </div>
            <p className="m-0 mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-fd-muted-foreground">
              <TextIcon aria-hidden className="size-4" />
              On this page
            </p>
            <GuideToc items={toc} />
          </nav>
        </aside>
      </div>
    </article>
  );
}
