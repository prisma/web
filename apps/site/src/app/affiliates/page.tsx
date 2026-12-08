import { JsonLd } from "@prisma-docs/ui/components/json-ld";
import { createPageMetadata } from "@/lib/page-metadata";
import { createFaqStructuredData } from "@/lib/structured-data";
import { ArrowRight, CheckBold, CheckCircle, Copy, Plus } from "@/components/icons/forma";
import { IconTile } from "@/components/brand/icon-tile";
import { RoleKicker } from "@/components/brand/role-kicker";
import { Texture } from "@/components/brand/texture";
import { PrismButton } from "@/components/brand/prism-button";
import { CtaBurst } from "@/components/sections/cta-burst";

const PAGE_PATH = "/affiliates";

export const metadata = createPageMetadata({
  title: "Prisma Affiliate Program",
  description:
    "Earn 15% of what every Prisma workspace you refer pays, in cash every month, for as long as you're an affiliate.",
  path: PAGE_PATH,
  ogKicker: "Programs",
});

// The public face of the Prisma Affiliate Program on Tolt, laid out after
// railway.com/affiliate-program: three steps, the requirements, then how
// payment works. Only the affiliate tier is advertised here.
//
// JOIN_URL opens the Tolt portal on the "Affiliate Program" group (15%); the
// bare portal signs people up into the older Default group instead.
const JOIN_URL = "https://prisma.tolt.io/?group=affiliate-program";
const PORTAL_URL = "https://prisma.tolt.io/";

const STEPS = [
  {
    icon: Plus,
    title: "Join the program",
    description:
      "Sign up on our affiliate portal with your email. We review every application within 5 business days.",
    link: { label: "Join the program", href: JOIN_URL },
  },
  {
    icon: Copy,
    title: "Share your link",
    description:
      "Write about Prisma, make a video, or recommend it in your course or newsletter. Include your unique link so signups are credited to you.",
    link: { label: "Get your link", href: PORTAL_URL },
  },
  {
    icon: CheckCircle,
    title: "Get paid",
    description:
      "Earn 15% of what each workspace you refer pays, for as long as you're an affiliate. Commission is paid in cash every month.",
    link: { label: "View earnings", href: PORTAL_URL },
  },
];

// From the program terms (apps/site/src/data/partners-tos.tsx).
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
    title: "Disclose the relationship",
    description:
      "Tell your audience that you earn a commission, in line with FTC disclosure guidelines.",
  },
  {
    title: "Promote fairly",
    description:
      "No spam, no fraudulent traffic, and no bidding on Prisma keywords in paid search.",
  },
];

// Alphabetical, the FAQ rule across the site. Plain strings so the same copy
// feeds the FAQPage JSON-LD.
const FAQS = [
  {
    question: "How do I get my link?",
    answer:
      "Once your application is approved, your unique link is waiting in your affiliate dashboard.",
  },
  {
    question: "How do I know how much I'm earning?",
    answer:
      "Your affiliate dashboard shows the clicks on your link, the signups you referred, and the commission you've earned.",
  },
  {
    question: "How long is a referral tracked?",
    answer:
      "60 days. If someone clicks your link and signs up for Prisma within 60 days, their workspace is credited to you.",
  },
  {
    question: "What counts as a referral?",
    answer:
      "A new customer who signs up through your link and pays for Prisma. You earn 15% of what their workspace pays.",
  },
  {
    question: "What happens if I leave the program?",
    answer:
      "Commission stops when you leave. You earn on the workspaces you referred only while you're an affiliate.",
  },
  {
    question: "When do I get paid?",
    answer:
      "Every month. Each commission is held for 30 days, then paid out in cash once your balance reaches $100. Payouts are handled by Tolt.",
  },
];

const faqStructuredData = createFaqStructuredData(PAGE_PATH, FAQS, "Prisma Affiliate Program FAQ");

export default function AffiliateProgramPage() {
  return (
    <>
      <JsonLd id="affiliate-faq-structured-data" data={faqStructuredData} />

      <section className="bg-white px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="relative mx-auto max-w-[96rem] overflow-hidden rounded-[1.5rem] border border-black/[0.06] bg-white">
          <Texture opacity={0.06} blend="multiply" />
          <div className="relative px-4 sm:px-8">
            <div className="mx-auto flex max-w-site flex-col items-center pb-14 pt-32 text-center md:pb-16 md:pt-44">
              <RoleKicker color="bg-prism-yellow-300" className="justify-center">
                Programs
              </RoleKicker>
              <h1 className="isolate mt-4 max-w-[20ch] text-balance text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.06]">
                Prisma Affiliate Program
              </h1>
              <p className="mt-6 max-w-[50ch] text-pretty text-lg leading-relaxed text-muted-foreground">
                Earn 15% of what every workspace you refer pays. Share Prisma with your audience and
                get paid in cash every month, for as long as you&apos;re an affiliate.
              </p>
              <div className="mt-8">
                <PrismButton href={JOIN_URL} ctaLocation="affiliate_hero">
                  Join the program
                </PrismButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="affiliate-steps" className="bg-white px-4 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-site">
          <h2 id="affiliate-steps" className="sr-only">
            How the program works
          </h2>
          <ol className="grid gap-5 lg:grid-cols-3">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex flex-col rounded-2xl border border-black/[0.06] bg-white p-7 shadow-[0_1px_2px_rgba(21,21,21,0.04)] sm:p-8"
                >
                  <IconTile>
                    <Icon className="size-5 text-foreground" aria-hidden />
                  </IconTile>
                  <p className="mt-6 text-sm font-semibold text-foreground/60">Step {i + 1}</p>
                  <h3 className="mt-1 text-[clamp(1.25rem,1.6vw,1.5rem)] leading-[1.2]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                  <a
                    href={step.link.href}
                    className="group mt-auto flex items-center gap-1.5 pt-6 text-sm font-semibold text-foreground transition-colors hover:text-prism-cyan-700"
                  >
                    {step.link.label}
                    <ArrowRight
                      className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="bg-white px-4 pb-20 sm:px-8 sm:pb-24">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]">
            Affiliate program requirements
          </h2>
          <ul className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {REQUIREMENTS.map((req) => (
              <li key={req.title} className="flex items-start gap-4">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-prism-cyan-400/15">
                  <CheckBold className="size-3.5 text-prism-cyan-600" aria-hidden />
                </span>
                <div>
                  <h3 className="text-base font-semibold leading-snug">{req.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {req.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="affiliate-payment" className="bg-white px-4 sm:px-8">
        <div className="mx-auto max-w-5xl border-t border-black/[0.07] pt-20 sm:pt-24">
          <h2
            id="affiliate-payment"
            className="text-center text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
          >
            How payment works
          </h2>
          <div className="mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-10">
            <p
              aria-hidden
              className="shrink-0 text-[clamp(5.5rem,12vw,9rem)] font-semibold leading-none tracking-tight"
            >
              15%
            </p>
            <p className="max-w-[30ch] text-pretty text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-foreground">
              <span className="sr-only">15% </span>
              of what each workspace you refer pays goes to you, for as long as you&apos;re an
              affiliate.
            </p>
          </div>

          <dl className="mt-14 grid gap-x-12 gap-y-10 border-t border-black/[0.07] pt-12 sm:grid-cols-2">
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

      <CtaBurst
        headline="Ready to start earning?"
        body="Share Prisma with your audience and earn 15% of what every workspace you refer pays."
        checks={[
          { label: "15% commission", color: "text-prism-cyan-500" },
          { label: "Paid monthly in cash", color: "text-prism-yellow-400" },
          { label: "60-day referral window", color: "text-prism-red-500" },
        ]}
        primaryCta={{ label: "Join the program", href: JOIN_URL }}
        secondaryCta={null}
        ctaLocation="affiliate_closing"
      />
    </>
  );
}
