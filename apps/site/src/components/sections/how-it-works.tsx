import { Fragment, type ReactNode } from "react";
import { PrismButtonOutline } from "@/components/brand/prism-button";
import { Reveal } from "@/components/motion/reveal";
import { STEPS } from "./how-it-works-content";
import { StepDrawing } from "./how-it-works-drawings";

// `contract.prisma`-style backticks in the step copy become inline code.
function withInlineCode(text: string): ReactNode {
  return text.split("`").map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.8125em]">
        {part}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function HowItWorks() {
  return (
    <section className="bg-background px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-site">
        <Reveal className="flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-[24ch] text-balance text-[clamp(2.125rem,3.5vw,3rem)] leading-[1.1]">
            Ship a production TypeScript app in three steps
          </h2>
          <PrismButtonOutline href="https://console.prisma.io/sign-up" ctaLocation="how_it_works">
            Get started free
          </PrismButtonOutline>
        </Reveal>

        <ol className="mt-14 grid gap-12 md:gap-10 lg:grid-cols-3 lg:gap-14">
          {STEPS.map((step, i) => (
            <li key={step.number}>
              <Reveal
                delay={i * 0.08}
                className="block md:grid md:grid-cols-2 md:items-center md:gap-10 lg:block"
              >
                {/* The drawings are 2:1 and never narrower than ~330px, so the
                    floor lettering stays legible: stacked on phones, a row per
                    step on tablets, three columns from lg. */}
                <StepDrawing
                  index={i}
                  className="block h-auto w-full max-w-[26rem] lg:max-w-none"
                />
                <div className="mt-4 md:mt-0 lg:mt-6">
                  <div className="flex items-center gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-card-wash dark:bg-muted text-[0.8125rem] font-semibold text-foreground">
                      {step.number}
                    </span>
                    <h3 className="text-xl">{step.title}</h3>
                  </div>
                  <p className="mt-2.5 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {withInlineCode(step.body)}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
