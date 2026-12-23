import { PrismButton } from "@/components/brand/prism-button";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { steps } from "./_content";

// The rail between two chips runs from one chip's hue to the next — the
// cyan → yellow → red cycle the chips themselves use.
const RAIL_HUES = ["#01d7e4", "#f3c306", "#f43531"];
const rail = (i: number) =>
  `linear-gradient(180deg, ${RAIL_HUES[i % 3]}, ${RAIL_HUES[(i + 1) % 3]})`;

// The squared step chip — the use-case steps recipe (50 fill, 200 hairline,
// 700 ink), cycling cyan → yellow → red. Squared, never a pill: rounded-full
// belongs to buttons.
const STEP_HUES = [
  "border-prism-cyan-200 dark:border-prism-cyan-800 bg-prism-cyan-50 dark:bg-prism-cyan-950/60 text-prism-cyan-700 dark:text-prism-cyan-400",
  "border-prism-yellow-200 dark:border-prism-yellow-800 bg-prism-yellow-50 dark:bg-prism-yellow-950/60 text-prism-yellow-700 dark:text-prism-yellow-400",
  "border-prism-red-200 dark:border-prism-red-800 bg-prism-red-50 dark:bg-prism-red-950/60 text-prism-red-700 dark:text-prism-red-400",
];

function StepChip({ step, index, className }: { step: string; index: number; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg border bg-card text-lg font-semibold",
        STEP_HUES[index % STEP_HUES.length],
        className,
      )}
    >
      {step}
    </span>
  );
}

const HEADING = "text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]";
const BODY = "text-pretty leading-relaxed text-muted-foreground";

function Intro({ center = false }: { center?: boolean }) {
  return (
    <>
      <Reveal>
        <h2 className={cn("max-w-[24ch]", HEADING, center && "mx-auto")}>{steps.headline}</h2>
      </Reveal>
      <Reveal delay={0.05}>
        <p className={cn("mt-5 max-w-[62ch] text-lg", BODY, center && "mx-auto")}>{steps.intro}</p>
      </Reveal>
    </>
  );
}

// Sticky split (option B from the 2026-12-17 exploration): headline, intro and
// CTA hold on the left while the four steps run down a spectrum rail.
export function HipaaSteps() {
  return (
    // overflow-x-clip: a safety net for the clamp()-sized heading on viewports
    // narrower than the headings were designed for (<360px); the implicit
    // auto grid track picks up its children's preferred widths, so without a
    // clip the heading's measure can spill past the viewport gutter.
    <section className="overflow-x-clip bg-background px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto grid max-w-site gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-20">
        <div className="min-w-0 lg:sticky lg:top-32 lg:self-start">
          <Intro />
          <Reveal delay={0.1} className="mt-8 flex">
            {/* `wrapLabel` for the same reason the hero, header, plan and
                closer CTAs opt in: the long branded label
                ("Sign Up for Business (HIPAA)") is wider than the sticky
                column at 320px, so without it the pill clips the end. */}
            <PrismButton href={steps.cta.href} ctaLocation="hipaa_steps" wrapLabel>
              {steps.cta.label}
            </PrismButton>
          </Reveal>
        </div>

        <ol className="min-w-0">
          {steps.items.map(({ step, name, body }, i) => (
            <li key={step} className="relative pb-12 last:pb-0">
              {/* chip to next chip; the last step has no rail below it */}
              {i < steps.items.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute bottom-1 left-5 top-12 w-0.5 -translate-x-1/2 rounded-full opacity-70"
                  style={{ backgroundImage: rail(i) }}
                />
              ) : null}
              <Reveal delay={i * 0.06} className="flex gap-6">
                <StepChip step={step} index={i} />
                {/* min-w-0: a flex item defaults to its min-content width,
                    so without it step 3's email CTA (a nowrap pill wider
                    than the card's content column) pushes the card past
                    the viewport on phones. */}
                <div className="min-w-0 flex-1 rounded-2xl border border-contrast/[0.06] bg-card p-6 sm:p-7">
                  <h3 className="text-xl">{name}</h3>
                  <div className={cn("mt-3", BODY)}>{body}</div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
