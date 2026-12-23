import { Reveal } from "@/components/motion/reveal";

type CompanyLogo = {
  name: string;
  /** File in /public/logos/companies, in its brand colours; the line renders
      every mark as one ink silhouette. */
  src: string;
  /** Rendered height in px (before the responsive scale below). Every file's
      viewBox is cropped to its ink (Accenture's is extended below the
      wordmark so the wordmark, not the ">" above it, sits on the centre line),
      so height alone sets optical size. Heights were measured, not eyeballed:
      each mark's ink coverage was sampled, and the height blends 60% equal ink
      area with 40% equal footprint, so dense wordmarks (Cursor, Lush, Reddit)
      come down and light ones (Rapha, Elsevier, Accenture) come up without
      any one turning into a wide banner. Then trimmed by eye: the boldest
      wordmarks (Reddit, Lush) down a pixel, the ones whose words are small
      beside their symbol (Elsevier, Okta, Accenture) up a few. */
  height: number;
};

// Companies verified as Prisma users: customer stories on /blog and the
// showcase (Elsevier, Rapha), confirmed in Slack (Cursor, ClickHouse), and the
// customer wall of the previous prisma.io homepage (Accenture, Reddit, Okta,
// Lush). The eight biggest names, ordered so wide wordmarks alternate with
// compact marks, in one line and in each row of the 4×2 and 2×4 grids.
const companies: CompanyLogo[] = [
  { name: "Accenture", src: "/logos/companies/accenture.svg", height: 34 },
  { name: "Reddit", src: "/logos/companies/reddit.svg", height: 21 },
  { name: "ClickHouse", src: "/logos/companies/clickhouse.svg", height: 21 },
  { name: "Okta", src: "/logos/companies/okta.svg", height: 30 },
  { name: "Lush", src: "/logos/companies/lush.svg", height: 20 },
  { name: "Cursor", src: "/logos/companies/cursor.svg", height: 17 },
  { name: "Elsevier", src: "/logos/companies/elsevier.svg", height: 34 },
  { name: "Rapha", src: "/logos/companies/rapha.svg", height: 36 },
];

// /orm's line (2026-12-20): teams building on Prisma ORM, from the list the
// team has confirmed (Cal.com left out at their request). Trigger.dev,
// Langfuse and Hoppscotch are their official SVG wordmarks from each
// project's own repository, cropped to their ink. Wasp and AnythingLLM
// publish no wordmark file, so theirs are the lockups from their sites'
// headers, outlined: Wasp's "=}" mark (wasp-lang/wasp,
// web/static/img/wasp-logo.svg) without the yellow, in its 2px frame, with
// "wasp" in JetBrains Mono ExtraBold; AnythingLLM's mark
// (anythingllm.com/images/brand/logo-mark.svg) with "AnythingLLM" in Clash
// Display Medium (Fontshare, whose licence allows wordmarks). Heights follow
// the rule above, calibrated on the homepage's eight so the two lines carry
// the same weight, then the boldest (Formbricks) down a pixel. The line needs
// about 1,170px and holds one row only from xl.
export const ormCompanies: CompanyLogo[] = [
  { name: "Gamma", src: "/logos/companies/gamma.svg", height: 17 },
  { name: "Hoppscotch", src: "/logos/companies/hoppscotch.svg", height: 18 },
  { name: "Wasp", src: "/logos/companies/wasp.svg", height: 36 },
  { name: "Langfuse", src: "/logos/companies/langfuse.svg", height: 21 },
  { name: "Documenso", src: "/logos/companies/documenso.svg", height: 18 },
  { name: "Trigger.dev", src: "/logos/companies/trigger-dev.svg", height: 20 },
  { name: "AnythingLLM", src: "/logos/companies/anythingllm.svg", height: 16 },
  { name: "Formbricks", src: "/logos/companies/formbricks.svg", height: 18 },
];

/**
 * The logos on their own: one still line spread edge to edge across the
 * content width from lg up; below that eight can't share a line, so they sit
 * in a 4×2 grid (2×4 on phones). Logos run a little larger than their base
 * heights from sm. Used by the logo section below and, above the fold, by
 * version B of the homepage hero.
 */
export function LogoList({
  className,
  label,
  logos = companies,
  lineFrom = "lg",
}: {
  className?: string;
  label?: string;
  /** Another set of logos, such as /orm's (ormCompanies). */
  logos?: CompanyLogo[];
  /** Where the grid becomes one line: wider sets need xl. */
  lineFrom?: "lg" | "xl";
}) {
  return (
    <ul
      // Named only where the list stands alone; inside LogoCloud the section
      // already carries the name, and a second one would be announced twice.
      aria-label={label}
      className={`grid grid-cols-2 items-center justify-items-center gap-x-6 gap-y-10 sm:grid-cols-4 ${
        lineFrom === "xl"
          ? "xl:flex xl:justify-between xl:gap-6"
          : "lg:flex lg:justify-between lg:gap-8"
      } ${className ?? ""}`}
    >
      {logos.map((company) => (
        <li key={company.name} className="flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={company.src}
            alt={company.name}
            // One shade for every mark: brightness(0) turns each file
            // into a solid silhouette whatever its brand colours, and 77%
            // of black over white lands on the body text colour (#3a3b3c).
            // On dark the silhouettes are inverted to white.
            className="h-[calc(var(--logo-h)*0.85)] w-auto opacity-[0.77] brightness-0 dark:invert sm:h-[calc(var(--logo-h)*1.1)]"
            style={{ "--logo-h": `${company.height}px` } as React.CSSProperties}
            decoding="async"
            draggable={false}
          />
        </li>
      ))}
    </ul>
  );
}

export function LogoCloud() {
  return (
    <section aria-label="Companies that use Prisma" className="px-4 py-16 sm:px-8 lg:py-20">
      <Reveal className="mx-auto max-w-site">
        <LogoList />
      </Reveal>
    </section>
  );
}
