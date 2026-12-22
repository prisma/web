"use client";

import { NightSky } from "@/components/brand/night-sky";
import { trackCTA } from "@prisma-docs/ui/lib/analytics";
import { DeferredVideo } from "@/components/brand/deferred-video";
import { GlassPrismSpin } from "@/components/brand/glass-prism-spin";
import { Texture } from "@/components/brand/texture";
import { CommandPill } from "./command-pill";

const CTA_LOCATION = "answer-page";

// Spectrum bloom behind the glass prisms (same as the blog's BlogCTA and the
// site's closing CTA).
const SPECTRUM =
  "conic-gradient(var(--color-prism-yellow-300), var(--color-prism-red-500) 32%, var(--color-prism-cyan-400) 64%, var(--color-prism-yellow-300))";

type AnswerCtaProps = {
  title: string;
  description: string;
  label: string;
  href: string;
  command?: string;
};

/**
 * The end-of-guide conversion panel, styled as the blog's end-of-post panel
 * (apps/blog/src/components/BlogCTA.tsx), which is itself the site's closing
 * CTA (sections/cta-burst.tsx) scaled down for a reading column: drifting
 * clouds holding a frosted glass card with the spectral wash, two slowly
 * turning glass prisms in opposite corners and the brand grain. Heading and
 * copy on the left, a filled pill and the copyable command on the right once
 * the column is wide enough; stacked below that. Keep it in step with BlogCTA.
 */
export function AnswerCta({ title, description, label, href, command }: AnswerCtaProps) {
  return (
    <section
      aria-labelledby="answer-cta-heading"
      className="brand-agent-loop @container relative mt-16 overflow-hidden rounded-[1.25rem] border border-contrast/[0.06] bg-cover bg-center p-2 sm:p-3 dark:bg-none!"
    >
      <NightSky className="bg-cover bg-center" />
      <DeferredVideo
        src="/brand/cta-clouds-loop.mp4"
        className="pointer-events-none absolute inset-0 size-full object-cover motion-reduce:hidden dark:mix-blend-screen dark:brightness-[0.1]"
      />
      {/* translucent over the clouds: the video ghosts through the glass */}
      <div className="relative isolate overflow-hidden rounded-xl border border-border bg-card/70 shadow-[0_12px_32px_-14px_rgba(21,21,21,0.18)] backdrop-blur-lg">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          {/* the spectral bottom: wash and beam fan, dispersing upward */}
          <div
            className="prism-glow absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
            style={{
              background: [
                "radial-gradient(64% 52% at 26% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 72%)",
                "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 22%, transparent), transparent 66%)",
                "radial-gradient(60% 48% at 76% 100%, color-mix(in srgb, var(--color-prism-red-400) 30%, transparent), transparent 72%)",
              ].join(","),
            }}
          />
          <div className="absolute bottom-[-24rem] left-[16%] h-[60rem] w-52 origin-bottom rotate-[-24deg] bg-prism-cyan-300/50 blur-[96px] dark:bg-prism-cyan-500/30" />
          <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-40 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/50 blur-[72px] dark:bg-prism-yellow-600/20" />
          <div className="absolute bottom-[-28rem] right-[14%] h-[60rem] w-52 origin-bottom rotate-[24deg] bg-prism-red-300/50 blur-[96px] dark:bg-prism-red-500/30" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-t from-transparent via-card/30 to-card/50" />

          {/* glass prisms breaking opposite corners, light behind them */}
          <div
            className="absolute bottom-[-4rem] right-[-3rem] h-[10rem] w-[16rem] rounded-full opacity-25 blur-[56px]"
            style={{ backgroundImage: SPECTRUM }}
          />
          <GlassPrismSpin
            shape="hexagon"
            period={21}
            initialAngle={0.9}
            className="bottom-[-2.75rem] right-[-1.75rem] w-[6.5rem]"
          />
          <div
            className="absolute left-[-3.5rem] top-[-2rem] h-[10rem] w-[16rem] rounded-full opacity-20 blur-[48px]"
            style={{ backgroundImage: SPECTRUM }}
          />
          <GlassPrismSpin
            shape="rect"
            period={32}
            initialAngle={2.2}
            className="left-[-2.25rem] top-[-1rem] w-[6.5rem]"
          />

          <Texture className="absolute inset-0" opacity={0.06} blend="multiply" />
        </div>

        <div className="relative z-10 flex flex-col gap-5 px-6 py-7 sm:px-8 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:gap-8">
          <div className="min-w-0">
            <h2
              id="answer-cta-heading"
              className="m-0 max-w-[24ch] text-balance font-heading text-[clamp(1.375rem,1.15rem+0.7vw,1.625rem)] leading-[1.2] font-medium text-foreground"
            >
              {title}
            </h2>
            <p className="mt-2 mb-0 max-w-[46ch] text-pretty text-sm leading-relaxed text-foreground-neutral-weak">
              {description}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <a
              href={href}
              data-cta-location={CTA_LOCATION}
              onClick={(event) =>
                trackCTA({
                  cta_text: label,
                  cta_location: CTA_LOCATION,
                  cta_destination: event.currentTarget.href,
                  section: "website",
                })
              }
              className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-foreground px-5 text-sm font-semibold text-background no-underline shadow-box-low transition-transform duration-150 ease-out hover:scale-[1.03] motion-reduce:transition-none motion-reduce:hover:scale-100"
            >
              {label}
            </a>
            {command ? (
              <CommandPill
                command={command}
                className="h-10 border-foreground/30 dark:border-foreground/30 bg-transparent pr-3.5 pl-4 text-[0.8125rem] hover:border-foreground/60 dark:hover:border-foreground/60 hover:bg-card/60"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
