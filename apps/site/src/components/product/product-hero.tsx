import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CheckBold } from "@/components/icons/forma";
import { GlassGlide } from "@/components/brand/glass-glide";
import { GlassPrismSpin } from "@/components/brand/glass-prism-spin";
import { MeshBloom } from "@/components/brand/mesh-bloom";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { PrismRay } from "@/components/brand/prism-ray";
import { RoleKicker } from "@/components/brand/role-kicker";
import { Texture } from "@/components/brand/texture";
import { cn } from "@/lib/utils";
import { PLATFORM_PRODUCT_ACCENTS } from "./icons";
import { PRODUCT_ILLUSTRATIONS } from "./illustrations";
import { splitMicroline } from "./microline";
import { ProductTour } from "./product-tour";
import type { ProductPageContent } from "./types";

// Spectral bloom behind the copy-only hero's glass prism (as on the homepage).
const PRISM_SPECTRUM =
  "conic-gradient(var(--color-prism-yellow-300), var(--color-prism-red-500) 32%, var(--color-prism-cyan-400) 64%, var(--color-prism-yellow-300))";

const CHECK_COLORS = ["text-prism-cyan-500", "text-prism-yellow-400", "text-prism-red-500"];

function HeroChecks({ labels, className }: { labels: readonly string[]; className: string }) {
  return (
    <ul className={className}>
      {labels.map((label, i) => (
        <li
          key={label}
          className="flex items-start gap-2 text-[0.9375rem] font-semibold text-foreground"
        >
          <CheckBold className={cn("mt-0.5 size-4 shrink-0", CHECK_COLORS[i % 3])} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

// Wraps the emphasized phrase in the glass-light glide (homepage hero idiom).
// Falls back to the plain headline when the phrase isn't found.
function Headline({ headline, emphasis }: { headline: string; emphasis?: string }) {
  const at = emphasis ? headline.indexOf(emphasis) : -1;
  if (!emphasis || at === -1) return headline;
  return (
    <>
      {headline.slice(0, at)}
      <GlassGlide>{emphasis}</GlassGlide>
      {headline.slice(at + emphasis.length)}
    </>
  );
}

// The launch announcement above the headline (2026-12-20), built only from
// Eclipse parts with their values written out, because the site does not load
// Eclipse's tokens: a 32px element (h-element-xl) with Eclipse's square radius
// (0.625rem), a md Badge in the ORM yellow, the text in type-text-sm-strong and
// foreground-neutral, a vertical separator, and the link in the same text
// colour (2026-12-20). Flat on the page with no background (2026-12-20): no
// fill, outline, shadow or glow, so the badge lines up with the headline's
// left edge (2026-12-20). On a phone only the badge and the news
// show. From lg it sits on the top edge of the hero visual (see the copy
// column below).
function HeroAnnouncement({
  badge,
  text,
  link,
  href,
  className,
}: {
  badge: string;
  text: string;
  link: string;
  href: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group/announcement inline-flex h-8 max-w-full items-center gap-3 rounded-[0.625rem] text-sm font-medium text-[#3a3b3c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a3b3c]",
        className,
      )}
    >
      {/* The badge in the ORM's colour (2026-12-20): Eclipse's orm-reverse
          Badge background (background-orm, #fff7e0) with foreground-orm-strong
          (#965100) for the text, 5.7:1. Eclipse's own orm-reverse text
          (#b46700) is 4.0:1, under the 4.5:1 small text needs. */}
      <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[0.625rem] bg-[#fff7e0] px-2 text-xs font-medium text-[#965100]">
        {badge}
      </span>
      <span className="truncate">{text}</span>
      <span aria-hidden className="hidden h-4 w-px shrink-0 bg-[#e5e5e4] sm:block" />
      <span className="hidden shrink-0 items-center gap-1 sm:inline-flex">
        {link}
        <ArrowRight
          className="size-3.5 transition-transform duration-200 group-hover/announcement:translate-x-0.5 motion-reduce:transition-none"
          aria-hidden
        />
      </span>
    </Link>
  );
}

// GitHub's own mark (Octicons mark-github), solid as GitHub's brand rules
// ask: the outline icons in the site's sets go thin and grey at 14px.
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.37A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

function HeroMicroline({
  microline,
  href,
  linkText,
}: {
  microline: string;
  href: string;
  linkText?: string;
}) {
  const { before, link, after } = splitMicroline(microline, linkText);
  return (
    <>
      {before}
      <Link
        href={href}
        className="underline underline-offset-4 decoration-black/20 transition-colors hover:decoration-black/60"
      >
        {link}
      </Link>
      {after}
    </>
  );
}

// Product hero: the homepage hero's wrapped prismatic panel in a split
// layout — copy on the left, the product demo on the right with the crisp
// triple-band ray crossing behind it (light passing through the product, same
// idiom as the homepage console).
//
// Two things the 2026-08-06 client review changed here:
//  - The CTA used to come last, under the subheadline AND three benefit lines,
//    which put it at 675–757px. On /orm that is below the fold at 1440x800,
//    and at any size it read as a repeat of the identical black pill in the
//    navbar. It now follows the subheadline directly, at lg size, with the
//    benefits demoted underneath it.
//  - The visual takes the larger half of the split and runs the product tour,
//    so the first screen demonstrates the product instead of describing it.
export function ProductHero({
  name,
  accent,
  hero,
  visual,
  visualAspect = true,
  headlineMeasure = "max-w-[min(16ch,100%)]",
  columns,
  splitFrom = "md",
  belowBenefits,
  subheadline,
  checks,
  hideKicker = false,
  hideVisual = false,
  fullHeight = false,
  fillFold = false,
  secondaryAsLink = false,
  bleed = false,
  textureOpacity = 0.06,
  bloomOpacity = 1,
  bloom = "css",
  hideRay = false,
  primaryStill = false,
  ctaSize = "lg",
  proof,
}: Pick<ProductPageContent, "name" | "accent" | "hero"> & {
  /**
   * The trust line under the buttons (/orm): siteConfig.proof with the live
   * GitHub star count swapped in (getLiveProof in lib/github-stars.ts, which
   * refreshes from GitHub at most once an hour). Omit it for no line.
   */
  proof?: readonly { id: string; stat: string; label: string }[];
  /**
   * How the coloured bloom is drawn: "css", stacked radial gradients and
   * blurred beams (default), or "mesh", a WebGL mesh gradient that fades in
   * over the CSS bloom once it has mounted (/orm, as a trial).
   */
  bloom?: "css" | "mesh";
  /** Leave out the striped prism ray that crosses behind the visual (/orm). */
  hideRay?: boolean;
  /** Leave out the tagline above the headline, for a page whose h1 is its name. */
  hideKicker?: boolean;
  /** Copy only: no visual column; the ray and glass prism still cross the empty right side. */
  hideVisual?: boolean;
  /** Fill the viewport height (less the gutters) and centre the copy. */
  fullHeight?: boolean;
  /**
   * From lg: stretch to fill a flex-column parent and centre the content,
   * with tighter padding, so the parent can share the first screen between
   * the hero and a band below it (/studio's Quick access).
   */
  fillFold?: boolean;
  /**
   * Show the secondary CTA as a plain text link with an arrow instead of an
   * outlined button. On hover the text keeps its colour and the arrow moves
   * right (/studio, /orm; it faded to ink at 55% until 2026-12-20).
   */
  secondaryAsLink?: boolean;
  /** No card: the textured background runs the full width of the page (/studio). */
  bleed?: boolean;
  /** Strength of the grain texture over the background (default 0.06). */
  textureOpacity?: number;
  /** Strength of the coloured bloom at the bottom, wash and beams (default 1). */
  bloomOpacity?: number;
  /** Hold the primary CTA's halo still: no drift, hover burst or lift (/studio). */
  primaryStill?: boolean;
  /** Size of the hero's CTA buttons; "default" matches the homepage hero. */
  ctaSize?: "default" | "lg";
  // Optional custom hero visual. When provided, it replaces the illustration /
  // product tour / placeholder in the visual slot. `visualAspect={false}` lets
  // the visual set its own height instead of the default 4:3 mobile aspect.
  visual?: ReactNode;
  visualAspect?: boolean;
  /**
   * Headline measure. 16ch is the default so a nowrap glass phrase cannot run
   * into the illustration. Pass a wider measure when the approved emphasis is
   * itself longer than 16ch.
   */
  headlineMeasure?: string;
  /**
   * Split between copy and the visual. The default gives the demo the larger
   * half. A page whose nowrap glass phrase is longer than that column can
   * pass a wider copy track so the phrase clears the visual.
   */
  columns?: string;
  /**
   * Where copy and visual go side by side. "xl" keeps them stacked until
   * 1280px, for a visual that only lays itself out side by side from there
   * (/orm's field trace); below that it would stand beside the copy as a tall
   * column. The announcement's spacing follows the same breakpoint.
   */
  splitFrom?: "md" | "xl";
  /**
   * Extra hero content under the benefit list. It cannot sit above the CTA:
   * the CTA follows the subheadline so it clears the fold at 1440x800.
   */
  belowBenefits?: ReactNode;
  /**
   * Replaces `hero.subheadline` when a page needs emphasis inside the
   * sentence. Pages that omit it, including /postgres, render the string.
   */
  subheadline?: ReactNode;
  /**
   * Check lines under the buttons. Omit it and the CTA still follows the
   * subtitle. /postgres keeps its three benefits and does not pass this.
   */
  checks?: readonly string[];
}) {
  const Illustration = hero.illustration ? PRODUCT_ILLUSTRATIONS[hero.illustration] : null;
  const wide = splitFrom === "xl";
  const gridColumns =
    columns ??
    (wide
      ? "xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]"
      : "md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]");

  return (
    <section
      className={cn(
        "bg-white",
        !bleed && "px-3 pt-3 sm:px-4 sm:pt-4",
        fillFold && "lg:flex lg:flex-1 lg:flex-col",
      )}
    >
      {/* `fullHeight`: the card fills the screen, ending one gutter above the
          fold, with the copy centred in it, up to 56rem. The cap is in rem so
          it holds when the visitor zooms out (a taller viewport in CSS px)
          instead of stretching the card around the copy. It grows past the
          fold only when the content is taller than the screen. */}
      <div
        className={cn(
          "relative overflow-hidden bg-white",
          !bleed && "mx-auto max-w-[96rem] rounded-[1.5rem] border border-black/[0.06]",
          fullHeight &&
            "flex min-h-[min(calc(100svh-1.5rem),56rem)] flex-col justify-center sm:min-h-[min(calc(100svh-2rem),56rem)]",
          fillFold && "lg:flex lg:w-full lg:flex-1 lg:flex-col lg:justify-center",
        )}
      >
        {/* spectral bottom — wash + beam fan dispersing to white above,
            same values as hero-home.tsx */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
          style={bloomOpacity === 1 ? undefined : { opacity: bloomOpacity }}
        >
          <div
            className="absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
            style={{
              background: [
                "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
                "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
                "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
              ].join(","),
            }}
          />
          <div className="absolute bottom-[-24rem] left-[10%] h-[60rem] w-36 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 blur-[64px]" />
          <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-44 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 blur-[72px]" />
          <div className="absolute bottom-[-28rem] right-[8%] h-[60rem] w-36 origin-bottom rotate-[28deg] bg-prism-red-300/50 blur-[64px]" />
          <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-white/60 to-white" />
        </div>
        {/* The mesh bloom covers the CSS one once it paints, and dissolves
            into white towards the top of the hero rather than ending on a
            line. */}
        {bloom === "mesh" ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[22rem]"
            style={{
              maskImage: "linear-gradient(to top, #000 35%, transparent)",
              WebkitMaskImage: "linear-gradient(to top, #000 35%, transparent)",
            }}
          >
            <MeshBloom opacity={bloomOpacity} />
          </div>
        ) : null}
        {/* copy-only heroes keep the ray, crossing the empty right side
            where the demo would sit (lg up, so it never runs behind the copy) */}
        {hideVisual ? (
          // Copy-only heroes keep the ray and the glass prism it passes through,
          // in the space the demo would take (lg up, so neither runs behind the
          // copy). Placed on the content column, not the card, so the gaps hold
          // from 1024 to 1920: centred between the copy's measure (~32.5rem)
          // and the column's right edge, and level with the copy block, which
          // sits 2rem below the card's middle (pt-28/pb-12 to clear the header).
          // The visible glass (~70% of the SVG box) matches the copy block's
          // height, so its top and bottom line up with the headline and the
          // last check: a counterweight, not a widget. xl up only: at lg the
          // free space leaves ~60px either side and the prism crowds the copy,
          // so lg keeps the ray alone. The turn is 50s so its edges, which
          // travel further at this size, still move slowly beside the text;
          // it pauses off-screen and under reduced motion.
          <div aria-hidden className="pointer-events-none absolute inset-0 px-8 max-lg:hidden">
            <div className="relative mx-auto h-full max-w-site [--px:calc((100%_+_32.5rem)/2)] [--py:calc(50%_+_2rem)]">
              <PrismRay
                className="left-[var(--px)] top-[var(--py)] h-24 w-[64rem] -translate-x-1/2 -translate-y-1/2"
                angle={-50}
                intensity="hero"
              />
              <div
                className="absolute left-[var(--px)] top-[var(--py)] aspect-[4/3] w-[clamp(30rem,46vw,42rem)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-[72px] max-xl:hidden"
                style={{ backgroundImage: PRISM_SPECTRUM }}
              />
              <GlassPrismSpin
                shape="pentagon"
                period={50}
                className="left-[var(--px)] top-[var(--py)] w-[clamp(26rem,40vw,36rem)] -translate-x-1/2 -translate-y-1/2 max-xl:hidden"
              />
            </div>
          </div>
        ) : null}
        <Texture opacity={textureOpacity} blend="multiply" />
        {/* Full-bleed heroes fade their background into white along the right
            edge, so where a classic scrollbar takes its gutter the texture and
            wash dissolve instead of stopping at a hard line. Under the
            content, which paints above it. */}
        {bleed ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent"
          />
        ) : null}

        <div className="relative px-4 sm:px-8">
          {/* top padding = bottom padding + the fixed header's footprint,
              so the gap under the navbar matches the wrapper's bottom */}
          {/* the demo takes the larger half — the copy column is short enough
              now that an even split left it stranded beside a tall panel */}
          <div
            className={cn(
              "mx-auto grid max-w-site items-center gap-12 lg:gap-16",
              // full height: clear the fixed header, then let centring set the rest
              fullHeight ? "pb-12 pt-28 md:pb-16 md:pt-32" : "pb-20 pt-36 md:pb-28 md:pt-48",
              // fill the fold: clear the fixed header and no more
              fillFold && "lg:w-full lg:pb-8 lg:pt-24",
              // An announcement adds a line above the headline, so on phones
              // the space above it gives that back (iPhone SE keeps the
              // buttons on its first screen). Only /orm has one.
              hero.announcement && "max-md:pt-28",
              // With the split from xl (/orm), pt-24 only just clears the
              // fixed nav where the announcement leads the column: stacked
              // between lg and xl, and on short screens from xl.
              fillFold && wide && "lg:pt-28 xl:pt-24 xl:[@media(max-height:740px)]:pt-28",
              hideVisual ? undefined : gridColumns,
            )}
          >
            {/* copy */}
            {/* With an announcement, from lg (xl with splitFrom="xl") the column stretches to the
                visual's height: the pill sits on the visual's top edge, which
                puts it midway between the nav and the headline (about 90px
                each side at 1440x900), and two equal spacers centre the rest
                of the copy in the space below it. */}
            <div
              className={cn(
                "flex flex-col items-start",
                hero.announcement && !hideVisual && (wide ? "xl:self-stretch" : "lg:self-stretch"),
              )}
            >
              {/* the site's standard tagline: sentence case, ink at 70%, colour
                  carried by the dot — never uppercase, letter-spaced or grey
                  (documented on /brand) */}
              {/* `hideKicker` drops the tagline where the headline is the name
                  itself (/affiliates) */}
              {hideKicker ? null : (
                <RoleKicker color={PLATFORM_PRODUCT_ACCENTS[accent]}>{name}</RoleKicker>
              )}
              {hero.announcement ? (
                <HeroAnnouncement
                  {...hero.announcement}
                  className={wide ? "mb-7 xl:mb-0" : "mb-7 lg:mb-0"}
                />
              ) : null}
              {hero.announcement && !hideVisual ? (
                <div
                  aria-hidden
                  className={wide ? "hidden xl:block xl:flex-1" : "hidden lg:block lg:flex-1"}
                />
              ) : null}
              {/* 16ch is the intended measure, but at the top of the clamp it
                  resolves wider than this column, so the column has to be the
                  hard limit — otherwise a headline with a long nowrap emphasis
                  runs into the illustration beside it. */}
              <h1
                className={cn(
                  "isolate text-balance text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.06]",
                  !hideKicker && "mt-4",
                  headlineMeasure,
                )}
              >
                <Headline headline={hero.headline} emphasis={hero.headlineEmphasis} />
              </h1>
              <p className="mt-6 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted-foreground">
                {subheadline ?? hero.subheadline}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <PrismButton href={hero.primaryCta.href} size={ctaSize} still={primaryStill}>
                  {hero.primaryCta.label}
                </PrismButton>
                {secondaryAsLink ? (
                  <a
                    href={hero.secondaryCta.href}
                    className="group/secondary inline-flex items-center gap-1.5 px-2 text-base font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
                  >
                    {hero.secondaryCta.label}
                    <ArrowRight
                      className="size-4 transition-transform duration-200 ease-out group-hover/secondary:translate-x-1 group-focus-visible/secondary:translate-x-1 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </a>
                ) : (
                  <PrismButtonOutline href={hero.secondaryCta.href} size={ctaSize}>
                    {hero.secondaryCta.label}
                  </PrismButtonOutline>
                )}
              </div>
              {/* The trust line (2026-12-20, /orm), as under the homepage's
                  buttons. Spacing: 28px under the buttons, which their glow
                  (about 8px) brings to about 20px to the eye, and still less
                  than the 32px above them, so it reads as part of the button
                  group rather than a new paragraph; it starts on the copy's left edge; 6px
                  from the GitHub mark to its number and 10px either side of
                  the dot. Numbers in ink at semibold, words in grey. On a
                  phone the two facts stack and the dot goes, so it never
                  hangs at the end of a line. */}
              {proof && proof.length > 0 ? (
                <p className="mt-7 flex flex-col gap-1 text-sm leading-5 text-muted-foreground sm:flex-row sm:items-center sm:gap-2.5">
                  {proof.map(({ id, stat, label }, i) => (
                    <span key={id} className="contents">
                      {i > 0 ? (
                        <span aria-hidden className="hidden text-foreground/20 sm:inline">
                          ·
                        </span>
                      ) : null}
                      <span className="inline-flex items-center whitespace-nowrap">
                        {i === 0 ? "Trusted by\u00a0" : null}
                        {id === "github-stars" ? (
                          <GitHubMark className="mr-1.5 size-[1.05em] shrink-0 text-foreground" />
                        ) : null}
                        <span className="font-semibold text-foreground">{stat}</span>
                        &nbsp;{label}
                      </span>
                    </span>
                  ))}
                </p>
              ) : null}
              {checks && checks.length > 0 ? (
                <HeroChecks labels={checks} className="mt-8 flex flex-col gap-2.5" />
              ) : null}
              {hero.microline ? (
                <p className="mt-3.5 text-sm text-muted-foreground">
                  {hero.microlineHref ? (
                    <HeroMicroline
                      microline={hero.microline}
                      href={hero.microlineHref}
                      linkText={hero.microlineLink}
                    />
                  ) : (
                    hero.microline
                  )}
                </p>
              ) : null}
              {hero.related ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  <Link
                    href={hero.related.href}
                    className="font-medium text-foreground underline underline-offset-4 decoration-black/20 transition-colors hover:decoration-black/60"
                  >
                    {hero.related.label}
                  </Link>
                </p>
              ) : null}
              {/* Benefits support the CTA rather than delaying it. They sit
                  below it now, so they can carry their original weight without
                  competing — it's the position that was pushing the CTA down,
                  not the type. Omitted entirely when the page has no benefits,
                  so the list and its rule are not an empty band. */}
              {hero.benefits ? (
                <HeroChecks
                  labels={hero.benefits}
                  className="mt-8 flex flex-col gap-2.5 border-t border-black/[0.07] pt-7"
                />
              ) : null}
              {belowBenefits ? <div className="mt-8 w-full">{belowBenefits}</div> : null}
              {hero.announcement && !hideVisual ? (
                <div
                  aria-hidden
                  className={wide ? "hidden xl:block xl:flex-1" : "hidden lg:block lg:flex-1"}
                />
              ) : null}
            </div>

            {/* the demo: the ray crosses the panel behind it — light passing
                through the product. `hideVisual` leaves the copy on its own. */}
            {hideVisual ? null : (
              <div className="relative max-md:mt-4 md:self-stretch">
                {/* slimmer on mobile so the tails don't dominate the panel */}
                {/* Full-bleed heroes have no card edge to hide the ray's far
                    end, so it fades out sooner and is gone before the edge of
                    the screen. */}
                {hideRay ? null : (
                  <PrismRay
                    className="left-[75%] top-1/2 h-12 w-[32rem] -translate-x-1/2 -translate-y-1/2 md:h-24 md:w-[64rem]"
                    mask={bleed ? "short-end" : "both"}
                    angle={-50}
                    intensity="hero"
                  />
                )}
                <div className="relative md:h-full">
                  {/* length, not truthiness: `tour: []` is a plausible
                    intermediate state while editing content, and it is truthy —
                    it would render a tour whose `% stops.length` is NaN, giving
                    an empty card with no tabs instead of falling through here */}
                  {visual ? (
                    <div className={cn("md:h-full", visualAspect && "max-md:aspect-[4/3]")}>
                      {visual}
                    </div>
                  ) : hero.tour?.length ? (
                    <ProductTour stops={hero.tour} />
                  ) : Illustration ? (
                    <div className="max-md:aspect-[4/3] md:h-full">
                      <Illustration />
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-black/20 bg-white/70 backdrop-blur-sm max-md:aspect-[4/3]">
                      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        [Product abstraction]
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
