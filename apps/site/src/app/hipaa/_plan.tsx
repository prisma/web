import { PrismButton } from "@/components/brand/prism-button";
import { CheckBold } from "@/components/icons/forma";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { type HipaaPlanCard, plan, providers } from "./_content";

const HEADING = "text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]";
const SUBHEADING = "text-balance text-[clamp(1.375rem,2vw,1.75rem)] leading-[1.15]";

const SPECTRUM =
  "linear-gradient(85deg, #01d7e4 0%, #f3c306 25%, #f37a03 50%, #f43531 74%, #f00e5c 100%)";
const HALO =
  "conic-gradient(var(--color-prism-yellow-300), var(--color-prism-red-500) 32%, var(--color-prism-cyan-400) 64%, var(--color-prism-yellow-300))";

function Section({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("overflow-x-clip bg-background px-4 py-24 sm:px-8 sm:py-32", className)}>
      <div className="mx-auto max-w-site">{children}</div>
    </section>
  );
}

// The Business plan card, standalone. `/hipaa` shows one plan, so this is a
// local component rather than a reuse of the live site's `PricingPlans`: that
// section is a four-plan comparison table with its own feature matrix, and
// its card layout is intentionally compact for the table.
function HipaaBusinessCard({ card }: { card: HipaaPlanCard }) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border bg-card p-6 sm:p-7",
        card.popular
          ? "spectrum-border spectrum-border-on border-transparent shadow-[0_1px_2px_rgba(21,21,21,0.04),0_24px_48px_-24px_rgba(21,21,21,0.25)]"
          : "border-contrast/[0.06]",
      )}
    >
      <p className="text-sm font-semibold text-foreground">{card.name}</p>
      <p className="mt-4 font-heading text-4xl font-medium tracking-tight text-foreground">
        {card.price}
        <span className="ml-1 text-base font-normal text-muted-foreground">/ month</span>
      </p>
      {card.note && <p className="mt-2.5 text-sm text-muted-foreground">{card.note}</p>}
      <ul className="mt-6 space-y-3 border-t border-contrast/[0.06] pt-6">
        {card.features.map((feature) => (
          <li key={feature} className="flex gap-2.5 text-sm leading-relaxed text-foreground">
            <CheckBold className="mt-0.5 size-4 shrink-0 text-prism-cyan-500" aria-hidden />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-1 items-end">
        {/* `wrapLabel` for the same reason the hero, header and closer CTAs
            opt in: the long branded label ("Sign Up for Business (HIPAA)")
            is wider than the card column at 320px, so without it the pill's
            `overflow-hidden` clips the end. */}
        <PrismButton href={card.href} fullWidth ctaLocation="hipaa_plan" wrapLabel>
          {card.cta}
        </PrismButton>
      </div>
    </div>
  );
}

/** The pricing spec table's prismatic halo — inner edge plus a soft bloom. */
function Halo() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-20 blur-[20px]"
        style={{ background: HALO }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-4 rounded-3xl opacity-10 blur-[56px]"
        style={{ background: HALO }}
      />
    </>
  );
}

function SpectrumCap({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("absolute inset-x-0 top-0 h-[3px]", className)}
      style={{ backgroundImage: SPECTRUM }}
    />
  );
}

function Footnote({ className }: { className?: string }) {
  return <p className={cn("text-sm text-muted-foreground", className)}>{providers.footnote}</p>;
}

/**
 * The provider table: Prisma Postgres lit with the spectrum cap, a mobile pivot
 * below md.
 */
function ProviderTable({
  className,
  compact = false,
}: {
  className?: string;
  /** Tighter cell padding, for a table sharing its row with a card. */
  compact?: boolean;
}) {
  const [prisma, ...others] = providers.columns;
  const cell = compact ? "px-4 py-3.5" : "px-6 py-4";
  return (
    <div className={cn("relative", className)}>
      <Halo />

      <div className="relative overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card md:hidden">
        {providers.rows.map((row) => (
          <div key={row.label} className="border-t border-contrast/[0.06] p-5 first:border-t-0">
            <p className="text-sm font-semibold text-foreground">{row.label}</p>
            <div className="mt-3 grid gap-2">
              <div className="relative overflow-hidden rounded-lg bg-paper p-3 ring-1 ring-contrast/[0.08]">
                <SpectrumCap />
                <p className="text-[0.6875rem] font-semibold text-foreground">{prisma}</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{row.values[0]}</p>
              </div>
              {others.map((name, i) => (
                <div key={name} className="rounded-lg bg-foreground/[0.03] p-3">
                  <p className="text-[0.6875rem] font-medium text-muted-foreground">{name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{row.values[i + 1]}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="relative hidden overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card md:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">{providers.headline}</caption>
          <colgroup>
            <col className={compact ? "w-[30%]" : "w-[28%]"} />
            <col className="bg-paper" />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr>
              <td className={cell} />
              <th scope="col" className={cn("relative align-bottom", cell)}>
                <SpectrumCap />
                <span className="text-sm font-semibold text-foreground">{prisma}</span>
              </th>
              {others.map((name) => (
                <th key={name} scope="col" className={cn("align-bottom", cell)}>
                  <span className="text-sm font-semibold text-muted-foreground">{name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {providers.rows.map((row) => {
              return (
                <tr key={row.label} className="border-t border-contrast/[0.06]">
                  <th
                    scope="row"
                    className={cn("align-top text-sm font-semibold text-foreground", cell)}
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, i) => (
                    <td
                      key={i}
                      className={cn(
                        "align-top text-sm leading-relaxed",
                        cell,
                        i === 0 ? "font-semibold text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Card and evidence side by side (option B from the 2026-12-17 exploration).
// Headline and intro split across the top (the /orm detail-block opener);
// below, the Business plan card on the left and the provider table on the
// right, so the price and the reason it's low are read together. The note
// closes the table's panel.
export function HipaaPlan() {
  return (
    <Section>
      <div className="grid items-end gap-6 md:grid-cols-2 md:gap-16">
        <Reveal>
          <h2 className={cn("max-w-[20ch]", HEADING)}>{plan.headline}</h2>
        </Reveal>
        <Reveal delay={0.05}>
          <p className="text-pretty text-lg leading-relaxed text-muted-foreground">{plan.intro}</p>
        </Reveal>
      </div>

      <div className="mt-14 grid items-stretch gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-10">
        <Reveal delay={0.1} className="h-full [&>div]:h-full">
          <HipaaBusinessCard card={plan.card} />
        </Reveal>

        <Reveal
          delay={0.15}
          className="flex h-full flex-col rounded-[1.25rem] border border-contrast/[0.06] bg-paper p-6 sm:p-8"
        >
          <h3 className={SUBHEADING}>{providers.headline}</h3>
          <ProviderTable compact className="mt-8" />
          <Footnote className="mt-5" />
          {/* the note closes the evidence panel, level with the card's CTA */}
          <p className="mt-auto max-w-[70ch] border-t border-contrast/[0.06] pt-6 text-pretty text-sm leading-relaxed text-muted-foreground">
            {plan.note}
          </p>
        </Reveal>
      </div>
    </Section>
  );
}
