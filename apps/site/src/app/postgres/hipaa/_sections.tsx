import Link from "next/link";
import { FileText, GitBranch, Lock, RotateCcw } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CheckBold, Shield } from "@/components/icons/forma";
import { GlassGlide } from "@/components/brand/glass-glide";
import { IconTile } from "@/components/brand/icon-tile";
import { PrismaLockup } from "@/components/brand/prisma-lockup";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { PrismRay } from "@/components/brand/prism-ray";
import { RoleKicker } from "@/components/brand/role-kicker";
import { Texture } from "@/components/brand/texture";
import { CtaBurst } from "@/components/sections/cta-burst";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { cn } from "@/lib/utils";
import { GdprMark, HipaaCompliantMark, Iso27001Mark, Soc2TypeIiMark } from "./_cert-marks";
import {
  BAA_COMPLIANCE_EMAIL,
  BAA_HTML_PATH,
  BAA_SAMPLE_PDF,
  BUSINESS_PRICE_USD,
  CONSOLE_SIGN_UP_URL,
  HIPAA_BAA_ANCHOR,
  HIPAA_COMPARE_ANCHOR,
  HIPAA_FAQ,
  HIPAA_RESOURCES,
  TRUST_URL,
  baaComplianceMailto,
} from "./_content";
import { HipaaPriceNudge } from "./_price-nudge";
import { HipaaRegionFlip } from "./_region-flip";

// Prefilled mailto for every link on /postgres/hipaa.
const BAA_MAILTO = baaComplianceMailto("/postgres/hipaa");

const INLINE_LINK =
  "font-medium text-foreground underline underline-offset-4 decoration-contrast/20 transition-colors hover:decoration-contrast/60";

// Mirrors the hero shell from ProductHero: wrapped prismatic panel with the
// spectral bottom wash, PrismRay crossing behind the right-hand visual, and
// the same copy / CTA / benefits rhythm. Copy, CTA and visual are custom to
// this page, so the section is composed directly rather than squeezed into
// ProductHero's content contract.
export function HipaaHero() {
  return (
    <section className="bg-background px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="relative mx-auto max-w-[96rem] overflow-hidden rounded-[1.5rem] border border-contrast/[0.06] bg-background">
        {/* Spectral bottom — matches hero-home.tsx / product-hero.tsx exactly. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
        >
          <div
            className="prism-glow absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
            style={{
              background: [
                "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
                "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
                "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
              ].join(","),
            }}
          />
          <div className="absolute bottom-[-24rem] left-[10%] h-[60rem] w-36 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 dark:bg-prism-cyan-500/30 blur-[64px]" />
          <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-44 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 dark:bg-prism-yellow-600/20 blur-[72px]" />
          <div className="absolute bottom-[-28rem] right-[8%] h-[60rem] w-36 origin-bottom rotate-[28deg] bg-prism-red-300/50 dark:bg-prism-red-500/30 blur-[64px]" />
          <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-background/60 to-background" />
        </div>
        <Texture opacity={0.06} blend="multiply" />

        <div className="relative px-4 sm:px-8">
          <div className="mx-auto grid max-w-site items-center gap-12 pb-20 pt-36 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] md:pb-28 md:pt-48 lg:gap-16">
            <div className="flex flex-col items-start">
              <RoleKicker color="bg-prism-yellow-400">
                Prisma Postgres and Compute for healthcare
              </RoleKicker>
              <h1 className="isolate mt-4 max-w-[min(18ch,100%)] text-balance text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.06]">
                HIPAA compliant database and app hosting for <GlassGlide>healthcare</GlassGlide>
              </h1>
              <p className="mt-6 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted-foreground">
                Your database on Prisma Postgres and your app on Prisma Compute, in one region and
                under one Business Associate Agreement.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                {/* Primary CTA goes to the same console sign-up URL the site
                    header's "Get Started" uses, keeping conversion tracking
                    on the single canonical destination. */}
                <PrismButton href={CONSOLE_SIGN_UP_URL} size="lg">
                  Get started
                </PrismButton>
                <PrismButtonOutline href={BAA_HTML_PATH} size="lg">
                  Read the BAA
                </PrismButtonOutline>
              </div>
              {/* Microline carries the price under the CTAs; the compliance
                  card on the right gives it the gentle visual nudge. */}
              <p className="mt-3.5 text-sm text-muted-foreground">
                Available on the Business plan, ${BUSINESS_PRICE_USD} a month.{" "}
                <Link href="/pricing" className={INLINE_LINK}>
                  Compare plans
                </Link>
              </p>
              <ul className="mt-6 flex flex-col gap-2.5 border-t border-contrast/[0.07] pt-6">
                {[
                  {
                    label: "One signed BAA for your database and your app",
                    color: "text-prism-cyan-500",
                  },
                  {
                    label: "Encrypted databases, connections and app secrets",
                    color: "text-prism-yellow-400",
                  },
                  {
                    label: "SOC 2 Type II and ISO 27001 reports in the Trust Center",
                    color: "text-prism-red-500 dark:text-prism-red-400",
                  },
                ].map(({ label, color }) => (
                  <li
                    key={label}
                    className="flex items-start gap-2 text-[0.9375rem] font-semibold text-foreground"
                  >
                    <CheckBold className={cn("mt-0.5 size-4 shrink-0", color)} aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            {/* Hero visual: a compliance-settings panel, same card shell idiom
                as the /postgres hero tour. */}
            <div className="relative max-md:mt-4 md:flex md:items-center">
              <PrismRay
                className="left-[75%] top-1/2 h-12 w-[32rem] -translate-x-1/2 -translate-y-1/2 md:h-24 md:w-[64rem]"
                angle={-50}
                intensity="hero"
              />
              <div className="relative w-full">
                <ComplianceCard />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ComplianceCard() {
  // Card values mirror live HIPAA / Business facts on this page and pricing:
  // Business-only HIPAA, encryption at rest + in transit, tenant isolation
  // (not a dedicated host), daily backups retained 30 days on Business.
  // Region flips through USA regions only (us-east-1, us-west-1).
  // "Active" illustrates a signed BAA covering Postgres and Compute.
  const rows: {
    label: string;
    value: React.ReactNode;
    mono?: boolean;
  }[] = [
    {
      label: "Plan",
      value: (
        <>
          Business, <HipaaPriceNudge price={BUSINESS_PRICE_USD} />
        </>
      ),
    },
    { label: "Covers", value: "Postgres and Compute" },
    { label: "Database encryption", value: "At rest and in transit" },
    { label: "Database isolation", value: "Isolated per tenant" },
    {
      label: "Two US Regions",
      value: <HipaaRegionFlip className="text-[0.8125rem] font-semibold text-foreground" />,
      mono: true,
    },
    { label: "Database backups", value: "Daily, kept 30 days" },
  ];

  return (
    <div
      role="img"
      aria-label="Illustration of a Prisma Business workspace with a signed BAA covering Prisma Postgres and Prisma Compute for covered entities or business associates, database encryption at rest and in transit, database tenant isolation, two US regions us-east-1 and us-west-1, 30 day daily database backups, and grey HIPAA, SOC 2 Type II, ISO 27001 and GDPR certification marks"
      className="pointer-events-none relative flex w-full select-none flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-[0_1px_2px_rgba(21,21,21,0.04),0_8px_16px_-4px_rgba(21,21,21,0.06),0_32px_64px_-16px_rgba(21,21,21,0.14)]"
    >
      <div className="flex items-center gap-2 border-b border-border/70 px-5 py-3.5">
        <span className="size-2 rounded-full bg-border" />
        <span className="size-2 rounded-full bg-border" />
        <span className="ml-1.5 font-mono text-xs text-foreground">
          acme-health / settings / compliance
        </span>
      </div>
      {/* Height follows content — no h-full/justify-center stretch, which left
          the tall empty band Martin marked between the divider and footer. */}
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl border border-contrast/[0.06] bg-prism-cyan-50 dark:bg-prism-cyan-950/60">
            <Shield className="size-5 text-prism-cyan-800 dark:text-prism-cyan-400" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[0.9375rem] font-semibold text-foreground">HIPAA</p>
            <p className="text-[0.8125rem] leading-snug text-muted-foreground">
              BAA signed with covered entity or business associate
            </p>
          </div>
          <span className="ml-auto shrink-0 rounded-full border border-prism-cyan-300 dark:border-prism-cyan-700 bg-prism-cyan-50 dark:bg-prism-cyan-950/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-prism-cyan-800 dark:text-prism-cyan-400">
            Active
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {rows.map(({ label, value, mono }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-lg border border-border/80 bg-card px-3 py-2.5"
            >
              <span className="size-2 shrink-0 rounded-full bg-prism-cyan-500" />
              <span className="text-[0.8125rem] text-muted-foreground">{label}</span>
              <span
                className={cn(
                  "ml-auto text-right text-[0.8125rem] font-semibold text-foreground",
                  mono && typeof value === "string" && "font-mono",
                )}
              >
                {value}
              </span>
            </div>
          ))}
        </div>
        {/* Cert marks: compact band — small pad under the hairline, flush to
            the footnote. HIPAA leads; companions quieter. No dark box. */}
        <div className="border-t border-contrast/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 sm:gap-x-7 lg:gap-x-8">
            <HipaaCompliantMark className="h-10 sm:h-11" />
            <Soc2TypeIiMark className="h-8 opacity-[0.85] sm:h-9" />
            <Iso27001Mark className="h-8 opacity-[0.85] sm:h-9" />
            <GdprMark className="h-8 opacity-[0.85] sm:h-9" />
          </div>
        </div>
      </div>
      <p className="border-t border-border/70 bg-muted/40 px-5 py-3 text-[0.8125rem] leading-snug text-muted-foreground sm:px-6">
        One BAA for the workspace, covering its databases and apps. Database encryption, tenant
        isolation and daily backups are on by default.
      </p>
    </div>
  );
}

export function HipaaGlance() {
  const cards: {
    heading: string;
    body: React.ReactNode;
  }[] = [
    {
      heading: "Do Prisma Postgres and Prisma Compute support HIPAA?",
      body: (
        <>
          Yes, on the Business plan. Prisma signs a Business Associate Agreement (BAA) with Business
          customers before they store or process protected health information (PHI), and it covers
          both your Prisma Postgres databases and the apps you host on Prisma Compute.
        </>
      ),
    },
    {
      heading: "Which plan includes HIPAA?",
      body: (
        <>
          HIPAA is included in the Business plan at $129 a month, including usage. It is not
          available on the Free, Starter or Pro plans. Business also includes SOC 2 Type II and ISO
          27001.
        </>
      ),
    },
    {
      heading: "How do I get a BAA?",
      body: (
        <>
          Read or download the{" "}
          <Link href={BAA_HTML_PATH} className={INLINE_LINK}>
            BAA
          </Link>
          , sign up and upgrade your workspace to Business, then email{" "}
          <a href={BAA_MAILTO} className={INLINE_LINK}>
            compliance@prisma.io
          </a>{" "}
          from your account email with your company and signatory details. Prisma sends it for
          e-signature.
        </>
      ),
    },
    {
      heading: "What does the BAA cover?",
      body: (
        <>
          The BAA covers Prisma Postgres databases and apps hosted on{" "}
          <Link href="/compute" className={INLINE_LINK}>
            Prisma Compute
          </Link>{" "}
          in a Business workspace. Keep protected health information in services covered by your
          signed BAA. Embeddable{" "}
          <Link href="/studio" className={INLINE_LINK}>
            Prisma Studio
          </Link>{" "}
          is not designed for regulated industries under Prisma&apos;s{" "}
          <Link href="/legal/terms" className={INLINE_LINK}>
            Terms of Service
          </Link>
          .
        </>
      ),
    },
  ];

  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "HIPAA support", value: "Yes, with a signed BAA" },
    {
      label: "Covered products",
      value: "Prisma Postgres databases and Prisma Compute apps",
    },
    { label: "Plan", value: "Business only" },
    {
      label: "Price",
      value: (
        <>
          $129 a month, including usage.{" "}
          <Link href="/pricing" className={INLINE_LINK}>
            See pricing
          </Link>
        </>
      ),
    },
    { label: "Also on Business", value: "SOC 2 Type II, ISO 27001" },
    {
      label: "On every plan",
      value: "GDPR, database encryption at rest and in transit, database tenant isolation",
    },
    {
      label: "App secrets",
      value: (
        <Link href="/docs/compute/environment-variables" className={INLINE_LINK}>
          Encrypted at rest, never read back
        </Link>
      ),
    },
    {
      label: "Backups",
      value: (
        <>
          <Link href="/docs/postgres/database/backups" className={INLINE_LINK}>
            Daily database backups, kept 30 days on Business
          </Link>
        </>
      ),
    },
    { label: "Regions", value: "6 for databases and apps, including 2 in the US" },
    {
      label: "BAA liability cap",
      value: (
        <>
          $250,000 standard. See the{" "}
          <Link href={BAA_HTML_PATH} className={INLINE_LINK}>
            BAA
          </Link>
          .
        </>
      ),
    },
    {
      label: "Audit reports",
      value: (
        <a href={TRUST_URL} className={INLINE_LINK}>
          trust.prisma.io
        </a>
      ),
    },
  ];

  return (
    <section
      className="bg-background px-4 py-24 sm:px-8 sm:py-32"
      aria-labelledby="hipaa-at-a-glance"
    >
      <div className="mx-auto max-w-site">
        <div className="mx-auto max-w-3xl text-center max-md:text-left">
          <h2
            id="hipaa-at-a-glance"
            className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
          >
            HIPAA at a glance
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            The short version, for your security review: what Prisma Postgres and Prisma Compute
            offer for HIPAA, which plan you need, and how the Business Associate Agreement works.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2">
          {cards.map(({ heading, body }) => (
            <div
              key={heading}
              className="flex h-full flex-col gap-3 rounded-xl border border-contrast/[0.06] bg-card p-6 sm:p-7"
            >
              <h3 className="text-xl leading-snug">{heading}</h3>
              <p className="text-pretty leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-4 max-w-5xl overflow-hidden rounded-2xl border border-contrast/[0.08] bg-card shadow-[0_1px_2px_rgba(21,21,21,0.04),0_24px_64px_-32px_rgba(21,21,21,0.2)]">
          <div className="flex items-center gap-4 border-b border-contrast/[0.06] px-5 py-4 sm:px-7">
            <p className="text-[0.8125rem] font-semibold text-foreground">
              Prisma HIPAA facts{" "}
              <span className="font-normal text-muted-foreground">Updated November 2026</span>
            </p>
          </div>
          <table className="w-full border-collapse">
            <tbody>
              {facts.map(({ label, value }) => (
                <tr key={label} className="border-b border-contrast/[0.06] last:border-b-0">
                  <th
                    scope="row"
                    className="w-[38%] px-5 py-3.5 text-left text-[0.9375rem] font-semibold text-foreground sm:px-7"
                  >
                    {label}
                  </th>
                  <td className="px-5 py-3.5 text-[0.9375rem] text-muted-foreground sm:px-7">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function HipaaFoundations() {
  const tiles = [
    {
      icon: <FileText className="size-5 text-foreground" strokeWidth={1.6} aria-hidden />,
      label: "One BAA signed before any PHI is stored or processed",
    },
    {
      icon: <Lock className="size-5 text-foreground" strokeWidth={1.6} aria-hidden />,
      label: "Databases encrypted at rest and in transit, app secrets encrypted at rest",
    },
    {
      icon: <GitBranch className="size-5 text-foreground" strokeWidth={1.6} aria-hidden />,
      label: "Preview deployments that never copy production data",
    },
    {
      icon: <RotateCcw className="size-5 text-foreground" strokeWidth={1.6} aria-hidden />,
      label: "Daily database backups and app rollback without a rebuild",
    },
  ];

  return (
    <section className="bg-background px-4 pb-24 sm:px-8 sm:pb-32">
      <div className="mx-auto max-w-site">
        <div className="mx-auto max-w-3xl text-center max-md:text-left">
          <h2 className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]">
            What makes a database and app host HIPAA compliant
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            HIPAA does not certify databases or hosting platforms. A service is suitable for
            protected health information when the provider signs a BAA with you, protects the data
            with safeguards such as encryption, access controls and backups, and you configure and
            use it correctly.
          </p>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Prisma Postgres and Prisma Compute give you the provider side of that on the Business
            plan, so your team can spend its time on the healthcare product instead of on database
            and server operations.
          </p>
        </div>
        <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map(({ icon, label }) => (
            <div
              key={label}
              className="flex h-full flex-col items-start gap-4 rounded-xl border border-contrast/[0.06] bg-card p-6"
            >
              <IconTile>{icon}</IconTile>
              <p className="font-semibold leading-snug text-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HipaaFeatures() {
  const items: {
    title: string;
    body: React.ReactNode;
    href: string;
    linkLabel: string;
    panel: React.ReactNode;
    photo: string;
    photoPosition: string;
  }[] = [
    {
      title: "Keep patient data and your app in one region",
      body: (
        <>
          Pick a region for each database and each Compute service: two in the US (North Virginia
          and San Francisco), two in the EU and two in Asia. Run the app next to its data, and keep
          US patient data in a US region. Storing or transmitting PHI outside the United States
          needs your advance written consent under the BAA (Section V.O).
        </>
      ),
      href: "/docs/postgres/faq#what-regions-is-prisma-postgres-available-in",
      linkLabel: "See all regions",
      photo: "/brand/feature-postgres.jpg",
      photoPosition: "50% 55%",
      panel: (
        <MiniPanel label="regions">
          <MiniRow active>us-east-1&nbsp;&nbsp;North Virginia</MiniRow>
          <MiniRow active>us-west-1&nbsp;&nbsp;San Francisco</MiniRow>
          <MiniRow active>ap-northeast-1&nbsp;&nbsp;Tokyo</MiniRow>
          <MiniRow active>ap-southeast-1&nbsp;&nbsp;Singapore</MiniRow>
        </MiniPanel>
      ),
    },
    {
      title: "Restore the database from daily backups",
      body: (
        <>
          Business keeps daily backups for 30 days. Restore one from the database&apos;s Backups tab
          in the Console, or take your own copy any time with pg_dump.
        </>
      ),
      href: "/docs/postgres/database/backups",
      linkLabel: "Read the backups docs",
      photo: "/brand/feature-orm.jpg",
      photoPosition: "0% 65%",
      panel: (
        <MiniPanel label="backups">
          <MiniRow active>today 03:00 UTC&nbsp;&nbsp;ready</MiniRow>
          <MiniRow>yesterday&nbsp;&nbsp;ready</MiniRow>
          <MiniRow>30 days retained</MiniRow>
          <MiniRow active>Restore to new database</MiniRow>
        </MiniPanel>
      ),
    },
    {
      title: "Host your app under the same BAA",
      body: (
        <>
          Host your Node.js, Bun or Next.js app on Prisma Compute. One BAA covers the app and its
          database, so it can handle PHI without a separate hosting agreement. Secrets are encrypted
          at rest, and custom domains get TLS automatically.
        </>
      ),
      href: "/compute",
      linkLabel: "Learn more about Compute",
      photo: "/brand/feature-compute.jpg",
      photoPosition: "20% 90%",
      panel: (
        <MiniPanel label="deploy">
          <MiniRow active>api&nbsp;&nbsp;Prisma Compute</MiniRow>
          <MiniRow active>db&nbsp;&nbsp;&nbsp;Prisma Postgres</MiniRow>
          <MiniRow>one plan, one BAA</MiniRow>
          <MiniRow>private connection</MiniRow>
        </MiniPanel>
      ),
    },
    {
      title: "Ship changes without copying PHI",
      body: (
        <>
          Every Git branch gets a preview with its own services, and databases declared in Composer
          start fresh with your migrations and no production data. Promote a version to production,
          or roll back without a rebuild.
        </>
      ),
      href: "/docs/compute/deploy-on-push",
      linkLabel: "Read about deploy on push",
      photo: "/brand/feature-compute.jpg",
      photoPosition: "80% 30%",
      panel: (
        <MiniPanel label="branches">
          <MiniRow active>main&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;production</MiniRow>
          <MiniRow>fix-intake&nbsp;&nbsp;preview</MiniRow>
          <MiniRow>preview db&nbsp;&nbsp;no PHI copied</MiniRow>
          <MiniRow active>Roll back to previous</MiniRow>
        </MiniPanel>
      ),
    },
  ];

  return (
    <section className="bg-background px-3 py-3 sm:px-4">
      <div className="relative mx-auto max-w-[96rem] overflow-hidden rounded-[1.5rem] border border-contrast/[0.06] bg-background">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
        >
          <div
            className="prism-glow absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
            style={{
              background: [
                "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
                "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
                "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
              ].join(","),
            }}
          />
          <div className="absolute bottom-[-24rem] left-[10%] h-[60rem] w-36 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 dark:bg-prism-cyan-500/30 blur-[64px]" />
          <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-44 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 dark:bg-prism-yellow-600/20 blur-[72px]" />
          <div className="absolute bottom-[-28rem] right-[8%] h-[60rem] w-36 origin-bottom rotate-[28deg] bg-prism-red-300/50 dark:bg-prism-red-500/30 blur-[64px]" />
          <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-background/60 to-background" />
        </div>
        <Texture opacity={0.06} blend="multiply" />

        <div className="relative mx-auto max-w-site px-4 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-3xl text-center max-md:text-left">
            <h2 className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]">
              Built for production healthcare workloads
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
              The same{" "}
              <Link href="/postgres" className={INLINE_LINK}>
                Prisma Postgres
              </Link>{" "}
              and{" "}
              <Link href="/compute" className={INLINE_LINK}>
                Prisma Compute
              </Link>{" "}
              teams run in production, with the controls a healthcare app needs. Connect from your
              Compute app, any Postgres client or Prisma ORM, using{" "}
              <Link
                href="/docs/postgres/database/connecting-to-your-database"
                className={INLINE_LINK}
              >
                standard connection strings
              </Link>{" "}
              and{" "}
              <Link href="/docs/postgres/database/connection-pooling" className={INLINE_LINK}>
                built-in connection pooling
              </Link>
              .
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-2">
            {items.map((item) => (
              <div key={item.title} className="h-full">
                <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card">
                  <div className="relative flex h-64 select-none items-center justify-center overflow-hidden p-5">
                    <div
                      aria-hidden
                      className="absolute inset-0 bg-cover [filter:saturate(1.45)_contrast(1.04)] dark:bg-[#9db4e0] dark:bg-blend-multiply dark:[filter:saturate(1.6)_contrast(1.2)_brightness(0.36)]"
                      style={{
                        backgroundImage: `url(${item.photo})`,
                        backgroundPosition: item.photoPosition,
                      }}
                    />
                    <div className="relative size-full">{item.panel}</div>
                  </div>
                  <div className="flex grow flex-col p-7">
                    <h3 className="text-xl">{item.title}</h3>
                    <p className="mt-3 grow text-pretty leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                    <Link
                      href={item.href}
                      className="mt-auto inline-flex items-center gap-1 pt-4 text-[0.9375rem] font-semibold text-foreground hover:underline"
                    >
                      {item.linkLabel}
                      <span aria-hidden>&rarr;</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function MiniPanel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none relative flex h-full w-full select-none flex-col overflow-hidden rounded-xl border border-border bg-card text-left shadow-[0_12px_32px_-14px_rgba(21,21,21,0.18)]"
    >
      <div className="flex items-center gap-2 border-b border-border/70 px-4 py-3">
        <span className="size-2 rounded-full bg-border" />
        <span className="size-2 rounded-full bg-border" />
        <span className="ml-1.5 font-mono text-xs text-foreground">{label}</span>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-2 px-4 py-3 text-[0.6875rem] leading-none">
        {children}
      </div>
    </div>
  );
}

function MiniRow({ children, active }: { children: React.ReactNode; active?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border border-border/80 p-2",
        active ? "bg-card" : "bg-muted/30",
      )}
    >
      <span
        className={cn("size-1.5 shrink-0 rounded-full", active ? "bg-prism-cyan-500" : "bg-border")}
      />
      <span className={cn("font-mono", active ? "text-foreground" : "text-muted-foreground")}>
        {children}
      </span>
    </div>
  );
}

export function HipaaResponsibility() {
  const prisma = [
    "Database encryption at rest and in transit",
    "Isolation between tenants' databases",
    "Encrypted app secrets and automatic TLS for custom domains",
    "Daily automatic database backups, kept 30 days on Business",
    "An internal HIPAA program: policies, risk management and staff training",
    "Signing one BAA that covers your databases and Compute apps",
  ];
  const you = [
    "Who can access your workspace, databases, services and secrets",
    "Keeping PHI out of services and tools the BAA does not cover",
    "Your application code, what it writes to logs, and its integrations",
    "Pointing preview deployments at non-production data",
    "Your own HIPAA policies, risk assessments and access reviews",
    "Keeping the workspace on the Business plan while it stores PHI",
  ];

  return (
    <section
      className="bg-background px-4 py-24 sm:px-8 sm:py-32"
      aria-labelledby="shared-responsibility"
    >
      <div className="mx-auto max-w-site">
        <div className="mx-auto max-w-3xl text-center max-md:text-left">
          <h2
            id="shared-responsibility"
            className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
          >
            Who is responsible for what under HIPAA?
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            HIPAA compliance is shared. Prisma secures the managed database and app hosting
            platform, and you secure how your application and your team use it.
          </p>
        </div>
        <div className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2">
          <ResponsibilityCard
            dot="bg-prism-cyan-500"
            check="text-prism-cyan-500"
            heading="Prisma handles"
            items={prisma}
          />
          <ResponsibilityCard
            dot="bg-prism-red-500"
            check="text-prism-red-500 dark:text-prism-red-400"
            heading="You handle"
            items={you}
          />
        </div>
        <div className="mx-auto mt-4 max-w-5xl rounded-2xl border border-contrast/[0.06] bg-card p-7">
          <p className="font-semibold text-foreground">Which products the BAA covers</p>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            The BAA covers Prisma Postgres databases and apps hosted on Prisma Compute in a Business
            workspace. Keep protected health information in services covered by your signed BAA.
            Prisma&apos;s{" "}
            <Link href="/legal/terms" className={INLINE_LINK}>
              Terms of Service
            </Link>{" "}
            state that Embeddable{" "}
            <Link href="/studio" className={INLINE_LINK}>
              Prisma Studio
            </Link>{" "}
            is not designed for regulated industries such as healthcare.
          </p>
        </div>
      </div>
    </section>
  );
}

function ResponsibilityCard({
  dot,
  check,
  heading,
  items,
}: {
  dot: string;
  check: string;
  heading: string;
  items: readonly string[];
}) {
  return (
    <div className="rounded-2xl border border-contrast/[0.06] bg-card p-7">
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground/70">
        <span className={cn("size-2 rounded-full", dot)} />
        {heading}
      </p>
      <ul className="mt-5 flex flex-col gap-3">
        {items.map((label) => (
          <li
            key={label}
            className="flex items-start gap-2 text-[0.9375rem] leading-relaxed text-foreground"
          >
            <CheckBold className={cn("mt-0.5 size-4 shrink-0", check)} aria-hidden />
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Logos: Prisma uses the same /logo/full-color.svg asset the site header
// renders (see components/logo.tsx). Supabase and Render are the official
// black wordmarks shipped in their public brand kits, committed under
// /public/postgres/hipaa/logos/; the PR body carries the source URLs.
// Supabase SVG: 581x113. Render SVG: 2909x1200. Prisma SVG: 264x67.
const VENDOR_LOGOS = {
  prisma: { src: "/logo/full-color.svg", alt: "Prisma", aspect: 264 / 67 },
  supabase: {
    src: "/postgres/hipaa/logos/supabase-wordmark.svg",
    alt: "Supabase",
    aspect: 581 / 113,
  },
  render: {
    src: "/postgres/hipaa/logos/render-wordmark.svg",
    alt: "Render",
    // The viewBox is tightened to the mark + wordmark bbox (the brand kit
    // ships with ~400px safe-area padding on each side), so the aspect is
    // computed from the trimmed box, not the raw 2909x1200.
    aspect: 2112 / 410,
  },
} as const;

type StartupRow = {
  label: string;
  cells: readonly [React.ReactNode, React.ReactNode, React.ReactNode];
};

const STARTUP_ROWS: StartupRow[] = [
  { label: "Signed BAA", cells: ["Included", "Yes", "Yes"] },
  {
    label: "Plan required",
    cells: ["Business", "Team plus HIPAA add-on", "Scale"],
  },
  { label: "Starting price per month", cells: ["$129", "$599", "$499"] },
  { label: "Extra HIPAA fees", cells: ["None", "HIPAA add-on", "Plus 20% on usage"] },
];

// Builds the "HIPAA without an enterprise budget" section. The structure
// mirrors the comparison table idiom used on /pricing (semantic <table>,
// row-label scope="row", muted-foreground on labels, foreground on values),
// with the Prisma column separated out as a visually emphasised column via
// a cyan top accent bar and a soft tinted background that stops at the panel
// edge.
export function HipaaStartups() {
  const vendors: {
    key: keyof typeof VENDOR_LOGOS;
    name: string;
    accent?: boolean;
  }[] = [
    { key: "prisma", name: "Postgres and Compute", accent: true },
    { key: "supabase", name: "Supabase" },
    { key: "render", name: "Render" },
  ];

  return (
    <section
      id={HIPAA_COMPARE_ANCHOR}
      className="scroll-mt-28 bg-background px-4 pb-24 sm:px-8 sm:pb-32"
      aria-labelledby="compare-heading"
    >
      <div className="mx-auto max-w-site">
        <div className="mx-auto max-w-3xl text-center max-md:text-left">
          <h2
            id="compare-heading"
            className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
          >
            HIPAA without an enterprise budget
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Most database and app hosting providers put HIPAA behind enterprise plans or add-ons.
            Prisma includes one signed BAA for Postgres and app hosting on Business, so early stage
            healthcare startups can be compliant from day one.
          </p>
        </div>

        <div className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-2xl border border-contrast/[0.08] bg-card shadow-[0_1px_2px_rgba(21,21,21,0.04),0_24px_64px_-32px_rgba(21,21,21,0.2)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse" style={{ minWidth: "40rem" }}>
              <thead>
                <tr>
                  <th scope="col" className="w-[26%] px-5 py-7 text-left align-bottom sm:px-7">
                    <span className="sr-only">Feature</span>
                  </th>
                  {vendors.map((v) => {
                    const logo = VENDOR_LOGOS[v.key];
                    return (
                      <th
                        key={v.key}
                        scope="col"
                        className={cn(
                          "relative px-4 py-7 text-center align-bottom sm:px-6",
                          v.accent && "bg-prism-cyan-50/50 dark:bg-prism-cyan-950/50",
                        )}
                      >
                        {v.accent ? (
                          <span
                            aria-hidden
                            className="absolute inset-x-0 top-0 h-1"
                            style={{
                              background:
                                "linear-gradient(90deg, var(--color-prism-cyan-400), var(--color-prism-cyan-500))",
                            }}
                          />
                        ) : null}
                        <span className="mx-auto flex h-8 items-center justify-center">
                          {/* Plain <img>: these are brand wordmarks with
                              very different aspect ratios; next/image's
                              `width`/`height` constraints would scale them
                              inconsistently. The height is driven by CSS and
                              the width follows the file's intrinsic ratio. */}
                          {v.accent ? (
                            <PrismaLockup className="h-7 w-auto" />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logo.src}
                              alt={logo.alt}
                              style={{ height: 28, width: 28 * logo.aspect }}
                              className="opacity-80 [filter:grayscale(1)] dark:[filter:grayscale(1)_invert(1)]"
                            />
                          )}
                        </span>
                        <span
                          className={cn(
                            "mt-2 block text-[0.75rem] font-semibold uppercase tracking-[0.08em]",
                            v.accent
                              ? "text-prism-cyan-800 dark:text-prism-cyan-400"
                              : "text-muted-foreground",
                          )}
                        >
                          {v.name}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {STARTUP_ROWS.map((row, i) => (
                  <tr
                    key={row.label}
                    className={
                      i === 0
                        ? "border-t border-contrast/[0.08]"
                        : "border-t border-contrast/[0.06]"
                    }
                  >
                    <th
                      scope="row"
                      className="px-5 py-5 text-left text-[0.9375rem] font-semibold text-foreground sm:px-7"
                    >
                      {row.label}
                    </th>
                    {row.cells.map((cell, j) => {
                      const vendor = vendors[j];
                      const accent = vendor?.accent;
                      return (
                        <td
                          key={j}
                          className={cn(
                            "px-4 py-5 text-center text-[0.9375rem] sm:px-6",
                            accent
                              ? "bg-prism-cyan-50/50 dark:bg-prism-cyan-950/50 font-semibold text-foreground"
                              : "text-muted-foreground",
                          )}
                        >
                          {cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-start gap-4 border-t border-contrast/[0.08] bg-card px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground">
              Start on the Business plan, get your BAA and ship to patients, without an enterprise
              contract.
            </p>
            <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
              <PrismButton href={CONSOLE_SIGN_UP_URL}>Get started</PrismButton>
              <PrismButtonOutline href={BAA_HTML_PATH}>Read the BAA</PrismButtonOutline>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HipaaBaaSteps() {
  // The BAA request flow is email based: customers write to compliance@prisma.io
  // from their account email with their company and signatory details, and
  // Prisma sends the agreement for e-signature. The marketing page does not
  // take requests.
  const steps: {
    title: string;
    body: React.ReactNode;
  }[] = [
    {
      title: "Read or download the BAA",
      body: (
        <>
          Open the{" "}
          <Link href={BAA_HTML_PATH} className={INLINE_LINK}>
            standard BAA
          </Link>{" "}
          or{" "}
          <a href={BAA_SAMPLE_PDF} className={INLINE_LINK}>
            download the PDF
          </a>{" "}
          and share it with your legal and compliance team so you know what you are agreeing to
          before you sign.
        </>
      ),
    },
    {
      title: "Sign up and upgrade to Business",
      body: (
        <>
          Create a Prisma account from the Console and upgrade your workspace to the Business plan.
        </>
      ),
    },
    {
      title: "Email compliance@prisma.io",
      body: (
        <>
          Write to{" "}
          <a href={BAA_MAILTO} className={INLINE_LINK}>
            compliance@prisma.io
          </a>{" "}
          from your account email with your company name, address, workspace, and signatory name and
          email.
        </>
      ),
    },
    {
      title: "Sign the BAA",
      body: <>Prisma sends the agreement for e-signature.</>,
    },
  ];

  return (
    <section id={HIPAA_BAA_ANCHOR} className="bg-background px-3 py-3 sm:px-4">
      <div className="relative mx-auto max-w-[96rem] overflow-hidden rounded-[1.5rem] border border-contrast/[0.06] bg-[#F8F8F7] dark:bg-surface">
        <div className="relative mx-auto max-w-site px-4 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-3xl text-center max-md:text-left">
            <h2 className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]">
              How do I get a BAA from Prisma?
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
              A Business Associate Agreement is the contract HIPAA requires before a vendor handles
              PHI for you. With Prisma it takes four steps and a few minutes of your time.
            </p>
          </div>

          {/* Callout: the single sentence that answers "where do I actually
              do this?" for a reader who skimmed the four cards. Styled as a
              quiet info bar rather than a card so it reads as orientation,
              not as a fifth step. */}
          <div className="mx-auto mt-10 flex max-w-3xl items-start gap-3 rounded-xl border border-prism-cyan-300/60 dark:border-prism-cyan-700/60 bg-prism-cyan-50/60 dark:bg-prism-cyan-950/60 px-4 py-3.5 text-[0.9375rem] leading-relaxed text-foreground sm:px-5">
            <Shield
              className="mt-0.5 size-4 shrink-0 text-prism-cyan-700 dark:text-prism-cyan-400"
              aria-hidden
            />
            <p>
              <span className="font-semibold">After you sign up and upgrade to Business,</span>{" "}
              email{" "}
              <a href={BAA_MAILTO} className={INLINE_LINK}>
                {BAA_COMPLIANCE_EMAIL}
              </a>{" "}
              from your account email with your company and signatory details to request your BAA.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <div key={step.title} className="h-full">
                <div className="flex h-full flex-col items-start gap-4 rounded-xl border border-contrast/[0.06] bg-card p-6">
                  <span className="flex size-9 items-center justify-center rounded-full bg-contrast text-sm font-semibold text-background">
                    {i + 1}
                  </span>
                  <h3 className="text-lg leading-snug">{step.title}</h3>
                  <p className="text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-start gap-3 sm:justify-center">
            <PrismButton href={CONSOLE_SIGN_UP_URL}>Get started</PrismButton>
            <PrismButtonOutline href={BAA_HTML_PATH}>Read the BAA</PrismButtonOutline>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HipaaResources() {
  return (
    <section className="bg-background px-4 pt-24 sm:px-8 sm:pt-32">
      <div className="mx-auto max-w-site">
        <div className="mx-auto max-w-3xl text-center max-md:text-left">
          <h2 className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]">
            Build your healthcare app with Prisma
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Guides for setting up, protecting and operating your database and your app. For
            field-level encryption of the most sensitive columns, CipherStash works with Prisma ORM.
          </p>
        </div>
        <div className="mx-auto mt-14 grid max-w-5xl gap-3 md:grid-cols-2">
          {HIPAA_RESOURCES.map((r) => (
            <Link
              key={r.href}
              href={r.href}
              className="group flex items-center gap-4 rounded-xl border border-contrast/[0.06] bg-card p-5 transition-colors hover:border-contrast/20"
            >
              <span className="rounded-full border border-contrast/[0.08] px-2.5 py-0.5 text-[0.75rem] font-semibold text-foreground/70">
                {r.kind}
              </span>
              <span className="font-semibold leading-snug text-foreground">{r.title}</span>
              <span
                aria-hidden
                className="ml-auto text-muted-foreground transition-transform group-hover:translate-x-0.5"
              >
                &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HipaaFaq() {
  return (
    <section id="faq" className="px-6 py-24 lg:px-8">
      <div className="mx-auto max-w-site">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">FAQ</h2>
        </div>
        <div className="mx-auto mt-16 max-w-3xl">
          {/* Reused shared accordion so answers are present in the server HTML
              (forceMount + inert on closed items, see ui/accordion.tsx). */}
          <Accordion type="single" collapsible defaultValue="item-0">
            {HIPAA_FAQ.map((faq, i) => (
              <AccordionItem key={faq.question} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-base hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                  {renderFaqAnswer(faq.answer)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}

export function HipaaTrustStrip() {
  return (
    <section className="bg-background px-4 pb-8 sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-6 rounded-2xl border border-contrast/[0.06] bg-card p-7 sm:flex-row sm:items-center sm:p-9">
        <IconTile>
          <Shield className="size-5 text-foreground" aria-hidden />
        </IconTile>
        <div>
          <p
            className="text-xl font-semibold text-foreground"
            style={{ fontFamily: "var(--font-display, inherit)" }}
          >
            Audit reports in the Trust Center
          </p>
          <p className="mt-1.5 leading-relaxed text-muted-foreground">
            SOC 2 Type II and ISO 27001 reports, policies and control details for your security
            review. Plan-by-plan coverage is also on the{" "}
            <Link href="/legal/security-and-compliance" className={INLINE_LINK}>
              Security and compliance
            </Link>{" "}
            page.
          </p>
        </div>
        <div className="sm:ml-auto">
          <PrismButtonOutline href={TRUST_URL}>Visit the Trust Center</PrismButtonOutline>
        </div>
      </div>
    </section>
  );
}

export function HipaaCloser() {
  return (
    <CtaBurst
      headline="Build and host your healthcare app on Prisma"
      headlineMaxWidth="max-w-[30ch]"
      body="Move to the Business plan, sign one BAA, and ship your app on Prisma Compute and its data on Prisma Postgres, both ready for protected health information."
      bodyMaxWidth="max-w-[78ch]"
      checks={[
        { label: "One signed BAA for database and app", color: "text-prism-cyan-500" },
        { label: "Databases encrypted, isolated, backed up daily", color: "text-prism-yellow-400" },
        {
          label: "Standard Postgres and TypeScript, no lock-in",
          color: "text-prism-red-500 dark:text-prism-red-400",
        },
      ]}
      // Headline, body and primary CTA deliberately avoid the price — see the
      // SEO brief: price is kept out of the title, meta, H1 and closer.
      primaryCta={{ label: "Get started", href: CONSOLE_SIGN_UP_URL }}
      secondaryCta={{ label: "Read the BAA", href: BAA_HTML_PATH }}
    />
  );
}
