import { createPageMetadata } from "@/lib/page-metadata";
import Image from "next/image";
import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { ProductHero } from "@/components/product/product-hero";
import { Github } from "@/components/icons/forma";
import { Faq } from "@/components/sections/faq";
import {
  createFaqStructuredData,
  createSoftwareApplicationStructuredData,
} from "@/lib/structured-data";
import { CompareTable } from "@/app/compare/compare-table";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { ArrowLink } from "./_components/arrow-link";
import { CopyCommand } from "./_components/copy-command";
import { HeroScene, StudioFrame } from "./_components/studio-ui";
import { StudioTour } from "./_components/studio-tour";
import {
  OPEN_STUDIO_COMMAND,
  QUICK_ACCESS,
  STUDIO_COMPARISON,
  STUDIO_EMBED,
  STUDIO_FAQ,
  STUDIO_HERO,
  STUDIO_TOUR,
} from "./studio-content";

// Rebuilt in the 2026 redesign language: the shared ProductHero, paper surfaces,
// hairline borders, one accent (yellow: Studio ships with Prisma Postgres).
// Every screenshot is captured from one local instance of the latest Studio
// at the same size: the hero in a light browser frame, the feature tour
// cropped to Studio's panel and flat on the page. The released CLI can trail that build by a version, so small UI
// details, such as the logo, may differ from what a visitor's command opens.

const studioFaqStructuredData = createFaqStructuredData(
  "/studio",
  [...STUDIO_FAQ],
  "Prisma Studio FAQ",
);

export const metadata = createPageMetadata({
  title: "Prisma Studio | Free Postgres GUI to View and Edit Data",
  description:
    "Prisma Studio is a PostgreSQL GUI that opens in your browser. Browse and edit rows, run SQL, map your schema and find slow queries, locally or in Prisma Console.",
  path: "/studio",
  ogKicker: "Prisma Studio",
});

// The structured data reads the meta description, so search engines, AI tools
// and the share card all get the same text. (The metadata call keeps it as a
// literal: scripts/seo-page-metadata.test.ts reads it from this file.)
const studioStructuredData = createSoftwareApplicationStructuredData({
  path: "/studio",
  name: "Prisma Studio",
  description: String(metadata.description),
});

export default function StudioPage() {
  return (
    <>
      <JsonLd id="studio-software-application" data={studioStructuredData} />
      <JsonLd id="studio-faq" data={studioFaqStructuredData} />

      {/* The first screen, from lg: the hero fills whatever the Quick access
          table leaves, so both columns of the table sit on the bottom edge
          of the screen. Capped at 72rem (1152px, past a 1080px screen): the
          cap is in rem so it holds when the visitor zooms out (a taller
          viewport in CSS px) instead of stretching the hero into empty
          space. Below lg the two simply stack. */}
      <div data-page="studio" className="lg:flex lg:min-h-[min(100svh,72rem)] lg:flex-col">
        {/* Hero: the shared product-page hero, copy left and Studio right,
            with its textured background running the full width (no card).
            The visual is Studio rebuilt in HTML
            (studio-ui.tsx), the team_members table with a cell open in the
            editor, fading out at the bottom. */}
        <ProductHero
          bleed
          // The grain and the coloured bloom at half the shared hero's strength.
          textureOpacity={0.03}
          bloomOpacity={0.5}
          fillFold
          secondaryAsLink
          primaryStill
          ctaSize="default"
          name="Database GUI"
          accent="postgres"
          hero={STUDIO_HERO}
          // The h1 opens with "Prisma Studio", so the "Database GUI" tagline and
          // its dot would only repeat it.
          hideKicker
          visualAspect={false}
          // The product carries this page, so the visual gets the larger share
          // of the split from xl up; an even split at lg keeps both CTAs on one
          // line. Below lg the hero stacks.
          columns="lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] xl:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]"
          visual={
            <div className="w-full">
              <p className="sr-only">
                Prisma Studio showing the team_members table: names, on-call status, skills and job
                titles across 400 rows, with one title cell open for editing.
              </p>
              {/* Studio at the column's width, running off the bottom of a
                frame whose height follows the screen (so the hero never grows
                past what the Quick access table leaves), with only its last
                strip fading out. The frame reaches into the page's side
                padding so the clip never slices the panel's edge or shadow. */}
              <div
                className="relative -mx-4 h-[22rem] overflow-hidden sm:-mx-8 lg:h-[clamp(16rem,calc(100svh-25.25rem),34rem)]"
                style={{
                  maskImage: "linear-gradient(to bottom, #000 85%, transparent)",
                  WebkitMaskImage: "linear-gradient(to bottom, #000 85%, transparent)",
                }}
              >
                <StudioFrame className="absolute inset-y-0 left-4 right-4 sm:left-8 sm:right-8">
                  <HeroScene />
                </StudioFrame>
              </div>
            </div>
          }
        />

        {/* Every content section from here to the FAQ ends in a full-width
          hairline, so the page reads as a stack of bands. */}
        {/* Quick access: a one-row, two-column table. Its top and bottom rules
          run the full width of the page; a vertical rule splits the two ways
          to open Studio. The h2 is for screen readers and the hero's "Get
          started" anchor. */}
        <section
          aria-labelledby="quick-access"
          className="border-b border-contrast/[0.08] bg-background px-4 sm:px-8"
        >
          <h2 id="quick-access" className="sr-only scroll-mt-28">
            {QUICK_ACCESS.title}
          </h2>
          <div className="mx-auto grid max-w-site divide-y divide-contrast/[0.08] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="flex min-w-0 flex-col items-start py-12 lg:py-10 lg:pr-12">
              <h3 className="text-lg leading-snug">{QUICK_ACCESS.local.title}</h3>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
                {QUICK_ACCESS.local.description}
              </p>
              <div className="mt-6 flex w-full min-w-0 max-w-[32rem] items-center gap-3 border-b border-contrast/[0.12] pb-2 studio-mono text-sm text-foreground">
                <span aria-hidden className="select-none text-muted-foreground">
                  $
                </span>
                <code className="min-w-0 flex-1 truncate">{OPEN_STUDIO_COMMAND}</code>
                <CopyCommand text={OPEN_STUDIO_COMMAND} />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {QUICK_ACCESS.local.note}
              </p>
            </div>
            <div className="flex min-w-0 flex-col items-start py-12 lg:py-10 lg:pl-12">
              <h3 className="text-lg leading-snug">{QUICK_ACCESS.console.title}</h3>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
                {renderFaqAnswer(QUICK_ACCESS.console.description)}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ArrowLink href={QUICK_ACCESS.console.cta.href}>
                  {QUICK_ACCESS.console.cta.label}
                </ArrowLink>
                <ArrowLink href={QUICK_ACCESS.console.secondaryCta.href}>
                  {QUICK_ACCESS.console.secondaryCta.label}
                </ArrowLink>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Feature tour: two-line heading, pill tabs and one wide screenshot
          (lg+), with no bottom padding so the shot is cut off by the
          section's full-width hairline; a plain stack below lg. */}
      <section
        aria-labelledby="studio-tour"
        className="border-b border-contrast/[0.08] bg-background px-4 py-24 sm:px-8 sm:py-32 lg:pb-0"
      >
        <div className="mx-auto max-w-site">
          <StudioTour
            heading={STUDIO_TOUR.title}
            headingMuted={STUDIO_TOUR.titleMuted}
            headingId="studio-tour"
            stops={STUDIO_TOUR.stops}
          />
        </div>
      </section>

      {/* Embed: Studio as a React component in your own app, closed by a
          full-width hairline like the tour above. Copy, the
          install line and links on the left; the use cases as numbered rows
          on the right, in the feature tour's list style, so the section adds
          no third screenshot. A stack below lg. Sits before the comparison,
          whose last row is embedding. */}
      <section
        aria-labelledby="studio-embed"
        className="border-b border-contrast/[0.08] bg-background px-4 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto grid max-w-site gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 xl:gap-20">
          <div className="flex flex-col items-start">
            <h2
              id="studio-embed"
              className="text-balance text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.1]"
            >
              {STUDIO_EMBED.title}
            </h2>
            <p className="mt-4 max-w-[48ch] text-pretty leading-relaxed text-muted-foreground">
              {renderFaqAnswer(STUDIO_EMBED.intro)}
            </p>
            <div className="mt-6 flex items-center gap-3 studio-mono text-sm text-foreground">
              <span aria-hidden className="select-none text-muted-foreground">
                $
              </span>
              {STUDIO_EMBED.install}
              <CopyCommand text={STUDIO_EMBED.install} />
            </div>
            <p className="mt-6 max-w-[48ch] text-pretty text-sm leading-relaxed text-muted-foreground">
              {STUDIO_EMBED.facts}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <ArrowLink href={STUDIO_EMBED.cta.href}>{STUDIO_EMBED.cta.label}</ArrowLink>
              <ArrowLink
                href={STUDIO_EMBED.demo.href}
                icon={<Github className="size-4" aria-hidden />}
              >
                {STUDIO_EMBED.demo.label}
              </ArrowLink>
            </div>
          </div>
          {/* Lines only between rows: the section's own full-width hairline
              closes the list. From lg the rows share the left column's
              height, so the first lines up with the heading and the last
              with the links; numbers sit on their title's baseline. */}
          <ol className="flex flex-col divide-y divide-contrast/[0.08] lg:self-stretch">
            {STUDIO_EMBED.useCases.map((useCase, i) => (
              <li
                key={useCase}
                className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline py-6 first:pt-0 last:pb-0 lg:flex-1"
              >
                <span
                  aria-hidden
                  className="studio-mono text-sm leading-snug text-muted-foreground"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="block text-[1.0625rem] font-medium leading-snug text-foreground">
                    {useCase}
                  </span>
                  <span className="mt-2 block text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {STUDIO_EMBED.useCaseDetails[i]}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Comparison: Studio next to the database GUIs people search it
          against. Every cell is a checked fact (see STUDIO_COMPARISON). The
          answer-prose wrapper only lends the table its cell padding and the
          card stacking below 640px, same as the /compare pages. */}
      <section
        aria-labelledby="studio-compare"
        className="border-b border-contrast/[0.08] bg-background px-4 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-site">
          <h2
            id="studio-compare"
            className="text-balance text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.1]"
          >
            {STUDIO_COMPARISON.title}
          </h2>
          <p className="mt-4 max-w-[60ch] text-pretty leading-relaxed text-muted-foreground">
            {STUDIO_COMPARISON.intro}
          </p>
          <div className="answer-prose mt-10" data-tables="roomy">
            <CompareTable
              labelledBy="studio-compare"
              corner={STUDIO_COMPARISON.corner}
              columns={STUDIO_COMPARISON.columns}
              columnHrefs={STUDIO_COMPARISON.columnLinks}
              // Monochrome at rest so the brand colours don't fight the page's
              // one accent; each mark colours in when its header link is
              // hovered or focused. Only the colour layer fades: the grey mark
              // stays put underneath and drops out once the colour is fully
              // in (delay-200), so the mark never dims mid-fade, and comes
              // back at once on leave while the colour fades out over it. The
              // colour layer loads eagerly so a first hover never finds it
              // missing.
              columnIcons={STUDIO_COMPARISON.columnLogos.map((src, i) => {
                const colorSrc = STUDIO_COMPARISON.columnLogosColor[i];
                return (
                  <span key={src} className="relative size-5 shrink-0">
                    <Image
                      src={src}
                      alt=""
                      width={20}
                      height={20}
                      className={`size-5 object-contain opacity-85 ${STUDIO_COMPARISON.columnLogosDarkMark[i] ? "dark:invert" : ""} ${
                        colorSrc
                          ? "transition-opacity duration-0 group-hover:opacity-0 group-hover:delay-200 group-focus-visible:opacity-0 group-focus-visible:delay-200 motion-reduce:delay-0"
                          : ""
                      }`}
                    />
                    {colorSrc ? (
                      <Image
                        src={colorSrc}
                        alt=""
                        width={20}
                        height={20}
                        loading="eager"
                        className="absolute inset-0 size-5 object-contain opacity-0 dark:rounded-[3px] dark:bg-white dark:p-0.5 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                      />
                    ) : null}
                  </span>
                );
              })}
              rows={STUDIO_COMPARISON.rows}
              minWidth="72rem"
              // Row labels are one to four words, so their column gives width
              // back to the six tool columns (default 22%).
              labelWidth={14}
            />
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {STUDIO_COMPARISON.note} Sources:{" "}
            {STUDIO_COMPARISON.sources.map((source, i) => (
              <span key={source.href}>
                {i > 0 ? ", " : null}
                <a
                  href={source.href}
                  className="underline decoration-contrast/25 underline-offset-4 transition-colors hover:text-foreground hover:decoration-contrast/50"
                >
                  {source.label}
                </a>
              </span>
            ))}
            .
          </p>
        </div>
      </section>

      <div className="bg-background">
        <Faq heading="Prisma Studio FAQ" items={STUDIO_FAQ} id="faq" />
      </div>
    </>
  );
}
