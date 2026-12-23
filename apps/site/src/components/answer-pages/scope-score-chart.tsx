import Image from "next/image";
import { SCOPE_AVERAGE, SCOPE_SCORES } from "@/lib/scope-scores";
import styles from "./diagram.module.css";
import { ProviderLogo } from "./provider-logo";

/**
 * Overall success in Scope's database benchmark (runs 10 November to
 * 3 December 2026, https://tryscope.com/leaderboard/databases, checked
 * 2026-12-09) for the AI agent benchmark guide: `<ScopeScoreChart />`.
 *
 * The result leads as one number and one short line, then the ranking: Prisma Postgres as a solid
 * bar in the brand cyan, the other providers as fine grey lines that
 * end in a dot at their score. Lengths share one 0 to 100% scale. A labelled
 * hairline marks the average across all 42 providers. Every value is printed,
 * so nothing depends on colour, and the table under it is the full data view.
 * The data and the guide's Markdown text live in src/lib/scope-scores.ts.
 */
// One brand colour for the leader: the cyan of the Prisma mark. Not red (it
// reads as a warning in a chart) and never the dark teal, cyan-700.
const LEAD = "var(--color-prism-cyan-400)";
const LINE = "var(--diagram-chart-line)";

export function ScopeScoreChart() {
  const [first] = SCOPE_SCORES;

  return (
    <figure
      className={`${styles.palette} not-prose my-10 rounded-2xl border border-border px-5 py-6 sm:px-8 sm:py-8`}
    >
      <div>
        <p className="m-0 font-heading text-5xl leading-none font-medium tracking-[-0.02em] text-foreground tabular-nums">
          {first.value.toFixed(1)}%
        </p>
        <p className="m-0 mt-2 text-sm text-foreground-neutral-weak">
          {first.name}, first of 42 providers
        </p>
      </div>
      <div
        role="img"
        aria-label={`Overall success in Scope's benchmark: ${SCOPE_SCORES.map(
          ({ name, value }) => `${name} ${value.toFixed(1)}%`,
        ).join(", ")}. Average across all 42 providers ${SCOPE_AVERAGE}%.`}
        className="relative mt-10 grid grid-cols-1 gap-y-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-6"
      >
        {SCOPE_SCORES.map(({ name, logo, value, highlight }, index) => (
          <div key={name} className="contents">
            <div
              className={`flex min-w-0 items-center text-sm ${highlight ? "font-medium text-foreground" : "text-foreground-neutral-weak"}`}
            >
              <ProviderLogo id={logo} />
              <span className="truncate">{name}</span>
            </div>
            {/* The plot leaves room on the right for the value, so every
                length is exactly its share of the same scale. */}
            <div className="relative mr-14 h-5" title={`${name}: ${value.toFixed(1)}%`}>
              {/* average across all 42 providers, labelled above the first row */}
              <div
                aria-hidden
                className="absolute -inset-y-2 w-px bg-foreground/30"
                style={{ left: `${SCOPE_AVERAGE}%` }}
              />
              {/* The average's label: above the first row where names sit in
                  their own column, under the last row on phones, where each
                  name sits above its line and would collide with it. */}
              {index === 0 ? (
                <span
                  aria-hidden
                  className="absolute bottom-full mb-2.5 hidden -translate-x-1/2 whitespace-nowrap text-xs text-foreground-neutral-weak sm:block"
                  style={{ left: `${SCOPE_AVERAGE}%` }}
                >
                  Average {SCOPE_AVERAGE}%
                </span>
              ) : null}
              {index === SCOPE_SCORES.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute top-full mt-2.5 -translate-x-1/2 whitespace-nowrap text-xs text-foreground-neutral-weak sm:hidden"
                  style={{ left: `${SCOPE_AVERAGE}%` }}
                >
                  Average {SCOPE_AVERAGE}%
                </span>
              ) : null}
              {highlight ? (
                <div
                  className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full"
                  style={{ width: `${value}%`, background: LEAD }}
                />
              ) : (
                <>
                  <div
                    className="absolute top-1/2 left-0 h-px -translate-y-1/2"
                    style={{ width: `${value}%`, background: LINE }}
                  />
                  <div
                    className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{ left: `${value}%`, background: LINE }}
                  />
                </>
              )}
              <span
                className={`absolute top-1/2 -translate-y-1/2 pl-3 text-sm whitespace-nowrap tabular-nums ${highlight ? "font-medium text-foreground" : "text-foreground-neutral-weak"}`}
                style={{ left: `${value}%` }}
              >
                {value.toFixed(1)}%
              </span>
            </div>
          </div>
        ))}
      </div>

      <figcaption className="mt-12 text-[13px] leading-relaxed text-foreground-neutral-weak sm:mt-8">
        Overall success is the average of sign-up, migration and payment. Top six of 42 providers.
        Source:{" "}
        <a
          href="https://tryscope.com/"
          target="_blank"
          rel="noopener"
          className="doc-link inline-flex items-center gap-1 align-bottom"
        >
          <Image
            src="/logos/providers/scope.svg"
            alt=""
            width={13}
            height={13}
            unoptimized
            className="inline-block size-[13px] dark:hidden"
          />
          <Image
            src="/logos/providers/scope-on-dark.svg"
            alt=""
            width={13}
            height={13}
            unoptimized
            className="hidden size-[13px] dark:inline-block"
          />
          Scope
        </a>
        , runs from 10 November to 3 December 2026.
      </figcaption>
    </figure>
  );
}
