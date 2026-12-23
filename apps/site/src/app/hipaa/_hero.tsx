import { GlassGlide } from "@/components/brand/glass-glide";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { PrismRay } from "@/components/brand/prism-ray";
import { Texture } from "@/components/brand/texture";
import { CheckBold, Shield } from "@/components/icons/forma";
import { Bar, CardChrome, SectionLabel } from "@/components/product/illustrations/parts";
import { cn } from "@/lib/utils";
import { hero, plan } from "./_content";

// /hipaa hero (option C from the 2026-12-17 exploration). The panel is
// ProductHero's wrapped prismatic shell — same wash, beam fan and grain.

const CHECK_COLORS = ["text-prism-cyan-500", "text-prism-yellow-400", "text-prism-red-500"];

function HeroPanel({
  children,
  className,
  beams = true,
}: {
  children: React.ReactNode;
  className?: string;
  beams?: boolean;
}) {
  return (
    <section className="bg-background px-3 pt-3 sm:px-4 sm:pt-4">
      <div
        className={cn(
          "relative mx-auto max-w-[96rem] overflow-hidden rounded-[1.5rem] border border-contrast/[0.06] bg-background",
          className,
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
        >
          <div
            className="absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
            style={{
              background: [
                "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
                "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--glow-yellow) 26%, transparent), transparent 66%)",
                "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
              ].join(","),
            }}
          />
          {beams ? (
            <>
              <div className="absolute bottom-[-24rem] left-[10%] h-[60rem] w-36 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 dark:bg-prism-cyan-500/30 blur-[64px]" />
              <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-44 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 dark:bg-glow-yellow/15 blur-[72px]" />
              <div className="absolute bottom-[-28rem] right-[8%] h-[60rem] w-36 origin-bottom rotate-[28deg] bg-prism-red-300/50 dark:bg-prism-red-500/30 blur-[64px]" />
            </>
          ) : null}
          <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-background/60 to-background" />
        </div>
        <Texture opacity={0.06} blend="multiply" />
        <div className="relative">{children}</div>
      </div>
    </section>
  );
}

// The headline with the emphasised phrase in the glass-light glide.
function HeroHeadline({ className }: { className?: string }) {
  const { headline, headlineEmphasis: emphasis } = hero;
  const at = headline.indexOf(emphasis);
  return (
    <h1 className={cn("isolate text-balance", className)}>
      {at === -1 ? (
        headline
      ) : (
        <>
          {headline.slice(0, at)}
          <GlassGlide>{emphasis}</GlassGlide>
          {headline.slice(at + emphasis.length)}
        </>
      )}
    </h1>
  );
}

function HeroCtas({ className, size = "lg" }: { className?: string; size?: "default" | "lg" }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-4", className)}>
      {/* `wrapLabel` lets the long branded label ("Sign Up for Business
          (HIPAA)") break onto two lines on a 320px viewport rather than
          overflowing the hero gutter and being clipped by the panel. */}
      <PrismButton href={hero.primaryCta.href} size={size} ctaLocation="hipaa_hero" wrapLabel>
        {hero.primaryCta.label}
      </PrismButton>
      <PrismButtonOutline
        href={hero.secondaryCta.href}
        size={size}
        ctaLocation="hipaa_hero"
        wrapLabel
      >
        {hero.secondaryCta.label}
      </PrismButtonOutline>
    </div>
  );
}

function HeroChecks({ className, inline = false }: { className?: string; inline?: boolean }) {
  return (
    <ul
      className={cn(
        inline ? "flex flex-wrap gap-x-6 gap-y-2.5" : "flex flex-col gap-2.5",
        className,
      )}
    >
      {hero.benefits.map((label, i) => (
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

// Every label below is a phrase from the page's copy.
const FIELDS = ["Company name and address", "Workspace name", "Signatory's name and email"];
const TERMS = [plan.card.name, "US region", "$250,000 liability cap"];

function BaaDocument() {
  return (
    <div
      role="img"
      aria-label="Illustration of a signed BAA: the standard BAA with company, workspace and signatory details, Business plan, US region and a $250,000 liability cap, signed electronically"
      className="pointer-events-none flex h-full select-none flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-[0_1px_2px_rgba(21,21,21,0.04),0_8px_16px_-4px_rgba(21,21,21,0.06),0_32px_64px_-16px_rgba(21,21,21,0.14)]"
    >
      <CardChrome
        file="BAA"
        right={
          <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-prism-cyan-700 dark:text-prism-cyan-400">
            <CheckBold className="size-3 text-prism-cyan-500" />
            Signed BAA
          </span>
        }
      />
      <div className="flex flex-1 flex-col justify-between gap-7 px-7 py-7">
        <div className="flex flex-col gap-3">
          <SectionLabel>Standard BAA</SectionLabel>
          <Bar className="h-2.5 w-2/3 bg-foreground/15" />
          <div className="mt-2 flex flex-col gap-2">
            <Bar className="w-full" />
            <Bar className="w-11/12" />
            <Bar className="w-full" />
            <Bar className="w-3/4" />
          </div>
        </div>

        <dl className="flex flex-col rounded-xl border border-border/80 bg-muted/30 px-4">
          {FIELDS.map((label) => (
            <div
              key={label}
              className="flex items-center gap-3 border-t border-border/60 py-3.5 text-[0.8125rem] first:border-t-0"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="ml-auto">
                <Bar className="w-20" />
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-1.5">
          {TERMS.map((t) => (
            <span
              key={t}
              className="rounded border border-border bg-card px-2 py-1 font-mono text-xs font-semibold text-muted-foreground"
            >
              {t}
            </span>
          ))}
        </div>

        <div className="flex flex-col gap-2 border-t border-border/60 pt-5">
          <div className="flex items-center gap-2">
            <Shield className="size-3.5 shrink-0 text-foreground/60" />
            <SectionLabel>Sign electronically</SectionLabel>
          </div>
          {/* a hand-drawn signature stroke over the signing line */}
          <div className="relative h-16 border-b border-dashed border-foreground/25">
            <svg
              viewBox="0 0 220 60"
              fill="none"
              aria-hidden
              className="absolute bottom-1 left-2 h-14 w-auto text-foreground"
            >
              <path
                d="M6 42c10-18 20-30 26-28 7 2-6 30-2 32 5 2 14-26 22-26 6 0-2 22 3 22 6 0 10-16 16-16 5 0 2 13 7 13 7 0 12-12 20-12 6 0 4 9 10 9 10 0 24-8 40-10 16-2 34-2 58 0"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

// The hero: copy on the left, the deliverable itself on the right — a signed
// BAA drawn with the product-page illustration parts.
export function HipaaHero() {
  return (
    <HeroPanel>
      <div className="px-4 sm:px-8">
        <div className="mx-auto grid max-w-site grid-cols-1 items-stretch gap-12 pb-20 pt-36 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:pb-28 md:pt-48 lg:gap-16">
          <div className="flex flex-col items-start justify-center">
            <HeroHeadline className="max-w-[16ch] text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.06]" />
            <p className="mt-6 max-w-[48ch] text-pretty text-lg leading-relaxed text-muted-foreground">
              {hero.subheadline}
            </p>
            <HeroCtas className="mt-8" />
            <p className="mt-3.5 max-w-[56ch] text-sm text-muted-foreground">{hero.microline}</p>
            <HeroChecks inline className="mt-8 border-t border-contrast/[0.07] pt-7" />
          </div>
          <div className="relative">
            <PrismRay
              className="left-[60%] top-1/2 h-12 w-[32rem] -translate-x-1/2 -translate-y-1/2 md:h-24 md:w-[60rem]"
              angle={-50}
              intensity="hero"
            />
            <div className="relative h-full">
              <BaaDocument />
            </div>
          </div>
        </div>
      </div>
    </HeroPanel>
  );
}
