import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { createPageMetadata } from "@/lib/page-metadata";
import { createFaqStructuredData } from "@/lib/structured-data";
import {
  ArrowRight,
  Briefcase,
  CheckBold,
  Github,
  GraduationCap,
  Mail,
  Pen,
  Youtube,
} from "@/components/icons/forma";
import { GlassGlide } from "@/components/brand/glass-glide";
import { ProductHero } from "@/components/product/product-hero";
import { CtaBurst } from "@/components/sections/cta-burst";

const PAGE_PATH = "/affiliates";

export const metadata = createPageMetadata({
  title: "Prisma Affiliate Program",
  description:
    "Earn 15% of what every Prisma workspace you refer pays, with no time limit. Paid in cash every month, for as long as you're an affiliate.",
  path: PAGE_PATH,
  ogKicker: "Programs",
});

// The public face of the Prisma Affiliate Program on Tolt, laid out after
// railway.com/affiliate-program: three steps, the requirements, then how
// payment works. Only the affiliate tier is advertised here.
//
// JOIN_URL opens the Tolt portal, on its custom domain partners.prisma.io,
// on the "Affiliate Program" group (15%); the bare portal signs people up
// into the older Default group instead.
const JOIN_URL = "https://partners.prisma.io/?group=affiliate-program";
const PORTAL_URL = "https://partners.prisma.io/";
// The portal's sign-in page. Signed out it shows "Log in or Sign up"; signed
// in it goes straight to the dashboard.
const LOGIN_URL = "https://partners.prisma.io/login";

// The /stack hero layout, copy only: left-aligned, no demo panel (the ray and
// glass prism still cross the empty right side).
const HERO = {
  headline: "Affiliate program",
  subheadline:
    "Earn 15% of what every workspace you refer pays, with no time limit. Share Prisma with your audience and keep earning, in cash every month, for as long as you're an affiliate.",
  benefits: [
    "15% of every invoice, with no time limit",
    "Paid in cash every month",
    "Referrals tracked for 60 days",
  ] as [string, string, string],
  primaryCta: { label: "Apply to join", href: JOIN_URL },
  secondaryCta: { label: "Log in to partner dashboard", href: LOGIN_URL },
};

const STEPS = [
  {
    title: "Apply",
    description:
      "Apply on our affiliate portal. The application asks for details about you and your audience, and we review every application within 5 business days.",
    link: { label: "Apply to join", href: JOIN_URL },
  },
  {
    title: "Share your link",
    description:
      "Write about Prisma, make a video, or recommend it in your course or newsletter. Include your unique link so signups are credited to you.",
    link: { label: "Get your link", href: PORTAL_URL },
  },
  {
    title: "Get paid",
    description:
      "Earn 15% of what each workspace you refer pays, every month they pay, with no time limit. You keep earning for as long as you're an affiliate, paid in cash.",
    link: { label: "View earnings", href: PORTAL_URL },
  },
];

// The light full-width band behind the payment section.
const BAND = "color-mix(in srgb, var(--color-card-wash) 70%, var(--color-background))";

// Who gets approved: affiliates with an existing audience (decided 2026-12-08).
// "Audience" is people who act on your recommendations, so it includes
// agencies and consultants who choose tools for clients, not only followers.
// The Tolt application form asks about the applicant and their audience; no
// numeric threshold.
const AUDIENCES = [
  { label: "Writers and bloggers", icon: Pen },
  { label: "Video creators and streamers", icon: Youtube },
  { label: "Course and workshop authors", icon: GraduationCap },
  { label: "Newsletter editors", icon: Mail },
  { label: "Open-source maintainers", icon: Github },
  { label: "Agencies and consultants", icon: Briefcase },
];

const TERMS_LINK =
  "font-medium text-foreground underline decoration-contrast/20 underline-offset-4 transition-colors hover:decoration-contrast/60";

// Program rules; the binding version is section 23 of the Terms of Service
// (src/lib/legal/terms-affiliate.tsx).
const REQUIREMENTS = [
  {
    title: "Be 18 or older",
    description:
      "You need to be at least 18. Prisma team members and residents of sanctioned countries can't join.",
  },
  {
    title: "Use your own link",
    description:
      "You're only credited for signups that come through your unique link, so use it wherever you mention Prisma.",
  },
  {
    title: "Comply with our terms of service",
    description: (
      <>
        Follow the{" "}
        <a href="/legal/terms#23.-affiliate-program" className={TERMS_LINK}>
          Prisma Terms of Service
        </a>
        , including its affiliate program section, wherever you promote Prisma.
      </>
    ),
  },
  {
    title: "Promote fairly",
    description:
      "No spam, no fraudulent traffic, and no bidding on Prisma keywords in paid search.",
  },
];

// Not alphabetical (the site's usual FAQ rule): this is a two-column grid
// that fills row by row, so questions are paired by answer length to keep
// rows even, roughly in the order an affiliate meets them (user's call,
// 2026-12-08). The 6-month inactivity rule is deliberately not on this page;
// it lives only in section 23 of the Terms of Service. Plain strings so the
// same copy feeds the FAQPage JSON-LD.
const FAQS = [
  {
    question: "What do I need to apply?",
    answer:
      "An existing audience that acts on your recommendations. The application on our affiliate portal asks for details about you and your audience, and we review every application within 5 business days.",
  },
  {
    question: "How long do I earn on a referral?",
    answer:
      "For as long as the workspace pays for Prisma and you remain an affiliate. There's no time limit: a customer you refer this year still earns you 15% years from now. Commission stops when you leave the program.",
  },
  {
    question: "What counts as a referral?",
    answer:
      "A new customer who signs up through your link and pays for Prisma, even if they start paying months later. You earn 15% of what their workspace pays. Your own accounts and workspaces don't count.",
  },
  {
    question: "How long is a referral tracked?",
    answer:
      "60 days. If someone clicks your link and signs up within 60 days, their workspace is credited to you, unless they clicked another affiliate's link first.",
  },
  {
    question: "How do I get my link?",
    answer:
      "Once your application is approved, log in to your partner dashboard. Your unique link is listed there, and Create link adds another.",
  },
  {
    question: "How do I know how much I'm earning?",
    answer:
      "Your affiliate dashboard shows the clicks on your link, the signups you referred, and the commission you've earned.",
  },
  // The link dialog belongs to Tolt and its labels can't be changed, so the
  // guidance for it lives here. Checked 2026-12-09: the short link field takes
  // a name, not a destination, and a short link redirects to the homepage.
  {
    question: "How do I create a short link?",
    answer:
      "In your partner dashboard, select Create link and turn on Generate short link. The field next to tolt.link is your short link name, not a destination URL: enter prisma-ankur and your short link is tolt.link/prisma-ankur. A short link opens the Prisma homepage.",
  },
  // tolt.js reads ?via= on any page that loads it: the site and the docs do,
  // the blog doesn't.
  {
    question: "Can I link to a specific page?",
    answer:
      "Yes. Add ?via= and your link value to the address of any prisma.io page, including the docs but not the blog. For example, prisma.io/pricing?via=ankur credits the same affiliate as prisma.io/?via=ankur. Short links can't point to a specific page.",
  },
  {
    question: "When do I get paid?",
    answer:
      "Every month, on the 15th. Each commission is held for 30 days first, and you're paid once your balance reaches $100, by Wise, PayPal or bank transfer.",
  },
  {
    question: "What happens if I leave the program?",
    answer:
      "Commission stops when you leave. You earn on the workspaces you referred only while you're an affiliate.",
  },
];

const faqStructuredData = createFaqStructuredData(PAGE_PATH, FAQS, "Prisma Affiliate Program FAQ");

export default function AffiliateProgramPage() {
  return (
    <>
      <JsonLd id="affiliate-faq-structured-data" data={faqStructuredData} />

      <ProductHero
        name="Prisma Affiliate Program"
        hideKicker
        hideVisual
        fullHeight
        accent="postgres"
        hero={HERO}
      />

      <section
        aria-labelledby="affiliate-steps"
        className="bg-background px-4 py-20 sm:px-8 sm:py-24"
      >
        <div className="mx-auto max-w-site">
          <h2 id="affiliate-steps" className="sr-only">
            How the program works
          </h2>
          {/* An open sequence, not cards: each step hangs from a neutral
              hairline (coloured rules clashed with the hero's ray). */}
          <ol className="grid gap-x-12 gap-y-12 lg:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col border-t border-contrast/[0.08] pt-7">
                <h3 className="flex items-baseline gap-3 text-[clamp(1.25rem,1.6vw,1.5rem)] leading-[1.2]">
                  {/* the visible number is decoration (muted, but at 5.8:1); screen
                      readers get "Step 1: Apply" instead of "1Apply" */}
                  <span aria-hidden className="tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-3 max-w-[44ch] text-pretty text-base leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
                <a
                  href={step.link.href}
                  className="group mt-auto flex w-fit items-center gap-1.5 pt-6 text-sm font-semibold text-foreground transition-colors hover:text-prism-cyan-700 dark:hover:text-prism-cyan-400"
                >
                  {step.link.label}
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Payment and its FAQ on a very light full-width band (Railway sets
          this area apart; a framed card was too heavy). */}
      <section
        aria-labelledby="affiliate-payment"
        className="px-4 py-20 sm:px-8 sm:py-24"
        style={{ background: BAND }}
      >
        <div className="mx-auto max-w-5xl">
          <h2
            id="affiliate-payment"
            className="scroll-mt-28 text-center text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
          >
            How payment works
          </h2>
          <div className="mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-10">
            {/* the brand's glass light drifts behind the figure: one slow pass
                every few seconds, off on mobile and under reduced motion.
                `isolate` keeps the light behind the letters. */}
            <p
              aria-hidden
              className="isolate shrink-0 text-[clamp(5.5rem,12vw,9rem)] font-semibold leading-none tracking-tight"
            >
              <GlassGlide>15%</GlassGlide>
            </p>
            <p className="max-w-[30ch] text-pretty text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-foreground">
              <span className="sr-only">15% </span>
              of what each workspace you refer pays, every month,{" "}
              <strong className="font-semibold">with no time limit</strong>. You keep earning for as
              long as you&apos;re an affiliate.
            </p>
          </div>

          <dl className="mt-14 grid gap-x-12 gap-y-10 border-t border-contrast/[0.08] pt-12 sm:grid-cols-2">
            {FAQS.map((faq) => (
              <div key={faq.question}>
                <dt className="text-base font-semibold leading-snug">{faq.question}</dt>
                <dd className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Split: heading and intro on the left, the audiences in two columns on
          the right, each with its icon and a hairline underneath. */}
      <section
        aria-labelledby="affiliate-audience"
        className="bg-background px-4 pb-20 sm:px-8 sm:pb-24"
      >
        <div className="mx-auto grid max-w-site gap-12 pt-20 sm:pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-20">
          <div>
            <h2
              id="affiliate-audience"
              className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
            >
              Who we&apos;re looking for
            </h2>
            <p className="mt-5 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted-foreground">
              Not everyone who applies gets in. We approve people who will actively promote Prisma
              to an audience that already acts on their recommendations. The application asks for
              details about you and your audience.
            </p>
          </div>
          <ul className="grid content-start gap-x-12 sm:grid-cols-2">
            {AUDIENCES.map((audience) => {
              const Icon = audience.icon;
              return (
                <li
                  key={audience.label}
                  className="flex items-center gap-4 border-b border-contrast/[0.08] py-5 first:pt-0 sm:[&:nth-child(2)]:pt-0"
                >
                  <Icon className="size-7 shrink-0 text-foreground" aria-hidden />
                  <span className="text-lg font-medium leading-snug">{audience.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Same split as "Who we're looking for" above, set apart by a divider
          and an open check list (no ruled rows) so the two don't read as
          copies. The divider is lg-only: below that the sections stack, and
          the audience list's last hairline already closes the section above,
          so a second full-width rule read as a stray line. */}
      <section
        aria-labelledby="affiliate-requirements"
        className="bg-background px-4 pb-20 sm:px-8 sm:pb-24"
      >
        <div className="mx-auto grid max-w-site gap-12 border-contrast/[0.08] pt-20 sm:pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-20 lg:border-t">
          <h2
            id="affiliate-requirements"
            className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
          >
            Affiliate program requirements
          </h2>
          <ul className="grid content-start gap-x-12 gap-y-10 sm:grid-cols-2">
            {REQUIREMENTS.map((req) => (
              <li key={req.title} className="flex items-start gap-4">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-prism-cyan-400/15">
                  <CheckBold className="size-3.5 text-prism-cyan-ink" aria-hidden />
                </span>
                <div>
                  <h3 className="text-balance text-lg font-medium leading-snug">{req.title}</h3>
                  <p className="mt-1.5 text-pretty text-base leading-relaxed text-muted-foreground">
                    {req.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBurst
        headline="Ready to start earning?"
        body="Share Prisma with your audience and earn 15% of what every workspace you refer pays, with no time limit."
        checks={[
          { label: "15%, no time limit", color: "text-prism-cyan-500" },
          { label: "Paid monthly in cash", color: "text-prism-yellow-400" },
          { label: "60-day referral window", color: "text-prism-red-500" },
        ]}
        primaryCta={{ label: "Apply to join", href: JOIN_URL }}
        secondaryCta={null}
        ctaLocation="affiliate_closing"
      />
    </>
  );
}
