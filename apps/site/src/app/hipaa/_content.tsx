import { PrismButtonOutline } from "@/components/brand/prism-button";
import type { FaqItem } from "@/components/sections/faq";

// Copy for the /hipaa ad landing page, verbatim from the Notion card
// "HIPAA Ad Landing Page - Copy" (toggle V1). Don't add or rewrite words here.
//
// Ported from the conversionfactory fork (prisma-web#31). The placeholder BAA,
// BAA PDF and Security & Compliance URLs it carried as "#" are filled in with
// the live prisma.io destinations, and the provider table's `[date]` is
// replaced by the date those prices were checked.

// Destinations. Sign-up follows the site-wide convention (every "Get started"
// goes to the Console). The BAA, BAA PDF and Security & Compliance pages are
// all served by this same app, so they are root-relative — the ad landing
// then works on preview deployments and any non-canonical host, and the root
// layout's UTM persistence and conversion tracking stay attached across the
// mid-funnel click. Only genuinely external destinations (Console, Trust
// Center) carry an absolute origin.
export const LINKS = {
  signUp: "https://console.prisma.io/sign-up",
  baa: "/legal/baa",
  baaPdf: "/legal/prisma-hipaa-baa-sample.pdf",
  security: "/legal/security-and-compliance",
  trustCenter: "https://trust.prisma.io/",
  compliance: "mailto:compliance@prisma.io",
  privacy: "/legal/privacy",
  terms: "/legal/terms",
} as const;

const SIGN_UP = { label: "Sign Up for Business (HIPAA)", href: LINKS.signUp };
const READ_BAA = { label: "Read the BAA", href: LINKS.baa };

export const hero = {
  headline: "HIPAA Compliant Postgres Database With a Signed BAA",
  headlineEmphasis: "Signed BAA",
  subheadline:
    "Prisma Postgres is $129 a month on the Business plan, with a signed BAA included. No enterprise contract and no HIPAA add-on fee. Works with any Postgres client; Prisma ORM optional.",
  primaryCta: SIGN_UP,
  secondaryCta: READ_BAA,
  microline:
    "You'll create a free account first, then upgrade to Business ($129/mo) in the Console and request your BAA.",
  benefits: [
    "Signed BAA",
    "SOC 2 Type II and ISO 27001",
    "US region",
    "Daily backups kept 30 days",
    "Zero database egress fees",
  ] as [string, string, string, ...string[]],
};

export type HipaaPlanCard = {
  name: string;
  price: string;
  note: string | null;
  features: readonly string[];
  cta: string;
  href: string;
  popular: boolean;
};

export const plan = {
  headline: "HIPAA on one plan, at one price",
  intro:
    "Business is the Prisma Postgres plan for teams with compliance needs. HIPAA support and a signed BAA come with it.",
  card: {
    name: "Business",
    price: "$129",
    note: "For teams with compliance needs.",
    features: [
      "HIPAA with a signed BAA",
      "SOC 2 Type II and ISO 27001",
      "50M operations included, then $1 per million",
      "100 GB storage included, then $1.00 per GB",
      "Up to 1,000 databases",
      "10,000 pooled connections per database",
      "Daily backups, kept 30 days",
      "Unlimited data transfer, so no database egress fees",
      "Premium support",
    ],
    cta: SIGN_UP.label,
    href: SIGN_UP.href,
    popular: true,
  } satisfies HipaaPlanCard,
  note: "HIPAA is only available on Business. It isn't included on Free, Starter or Pro. An optional spending limit caps usage charges, not the plan fee. You get an email at 75%, queries stop at 100%, and no data is deleted.",
};

export const providers = {
  headline: "HIPAA without an enterprise budget",
  columns: ["Prisma Postgres", "Supabase", "Render"],
  rows: [
    { label: "Signed BAA", values: ["Included", "Yes", "Yes"] },
    { label: "Plan required", values: ["Business", "Team plus HIPAA add-on", "Scale"] },
    { label: "Starting price a month", values: ["$129", "$599", "$499"] },
    { label: "Extra HIPAA fees", values: ["None", "HIPAA add-on", "Plus 20% on usage"] },
  ],
  footnote:
    "Prices checked 22 December 2026. See each provider's pricing page for current details.",
};

const A =
  "font-medium text-foreground underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-foreground";

export const steps = {
  headline: "Get your BAA in 4 steps",
  intro: "Here's everything that happens between signing up and having a signed BAA.",
  items: [
    {
      step: "1",
      name: "Read the BAA",
      body: (
        <p>
          Review the{" "}
          <a href={LINKS.baa} className={A}>
            standard BAA
          </a>{" "}
          online or{" "}
          <a href={LINKS.baaPdf} className={A}>
            download the PDF
          </a>
          .
        </p>
      ),
    },
    {
      step: "2",
      name: "Sign up and upgrade to Business",
      body: (
        <p>
          Create your account, then upgrade your workspace to Business ($129/mo) in the Console.
        </p>
      ),
    },
    {
      step: "3",
      name: "Request your BAA",
      body: (
        <>
          <p>
            Email{" "}
            <a href={LINKS.compliance} className={A}>
              compliance@prisma.io
            </a>{" "}
            from your account email. Include:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-foreground/30">
            <li>Company name and address</li>
            <li>Workspace name</li>
            <li>Signatory&apos;s name and email</li>
          </ul>
          <PrismButtonOutline
            href={LINKS.compliance}
            className="mt-5 inline-flex max-w-full"
            wrapLabel
          >
            Email compliance@prisma.io
          </PrismButtonOutline>
        </>
      ),
    },
    {
      step: "4",
      name: "Sign electronically",
      body: <p>Prisma sends the BAA to your signatory for e-signature.</p>,
    },
  ],
  cta: SIGN_UP,
};

export const security = {
  headline: "Security and compliance, in one place",
  intro: "What your compliance reviewer needs to see, on one screen.",
  items: [
    {
      icon: "shield" as const,
      title: "Encryption",
      body: "Data is encrypted at rest and in transit.",
    },
    {
      icon: "server" as const,
      title: "US data residency",
      body: "Choose a US region for patient data. Storing PHI outside the US needs advance written consent under the BAA.",
    },
    {
      icon: "repeat" as const,
      title: "Backups",
      body: "Daily automatic backups, kept 30 days.",
    },
    {
      icon: "checkCircle" as const,
      title: "Audit reports",
      body: "SOC 2 Type II and ISO 27001 reports are available in the Trust Center.",
    },
    {
      icon: "table" as const,
      title: "BAA liability cap",
      body: "The standard BAA has a $250,000 liability cap.",
    },
    {
      icon: "layers" as const,
      title: "Covered entities",
      body: "Prisma signs directly with clinics and practices, with custom terms when needed.",
    },
  ],
  prismaHandles: {
    title: "Prisma handles",
    items: [
      "Database encryption at rest and in transit",
      "Isolation between customers' databases",
      "Daily automatic backups, kept 30 days",
      "An internal HIPAA program: policies, risk management and staff training",
      "Signing your BAA",
    ],
  },
  youHandle: {
    title: "You handle",
    items: [
      "Who can access your workspace and databases",
      "Keeping PHI out of tools the BAA doesn't cover",
      "Your application code, what it writes to logs, and its integrations",
      "Your own HIPAA policies, risk assessments and access reviews",
      "Keeping the workspace on Business while it stores PHI",
    ],
  },
  ctas: [
    { label: "Security & Compliance", href: LINKS.security },
    { label: "Trust Center", href: LINKS.trustCenter },
  ],
};

export const migrate = {
  headline: "Already running Postgres somewhere else?",
  lede: "Prisma Postgres is standard PostgreSQL, so moving doesn't mean rebuilding.",
  points: [
    "Works with any Postgres client or driver. Prisma ORM is optional.",
    "Bring your data in with pg_dump and pg_restore.",
    "Your data leaves the same way, whenever you want.",
  ],
};

const Email = () => (
  <a href={LINKS.compliance} className={A}>
    compliance@prisma.io
  </a>
);

export const faqs: FaqItem[] = [
  {
    question: "Can Prisma sign a BAA directly with our clinic or practice?",
    answer: (
      <>
        Yes. Prisma signs BAAs directly with covered entities as well as business associates.
        Covered entities often need custom terms, and Prisma works through those with you. Email{" "}
        <Email /> to start.
      </>
    ),
  },
  {
    question: "Do you provide audit logs?",
    answer: (
      <>
        Yes, on request. Prisma can provide Prisma Postgres logs in cooperation with you when
        needed. They aren&apos;t self-serve. Email <Email />.
      </>
    ),
  },
  {
    question: "Can I use Prisma ORM with PHI?",
    answer:
      "Yes. Prisma ORM is a library that runs inside your application, so it doesn't receive your data. Keep PHI out of logs, error reports and query logging tools that the BAA doesn't cover.",
  },
  {
    question: "My app isn't written in TypeScript. Can I still use Prisma Postgres?",
    answer:
      "Yes. Prisma Postgres is standard PostgreSQL, so apps in Python, Ruby, PHP, Java or Go can connect with any Postgres driver. If your app runs on a third-party host, that host also needs to sign a BAA with you.",
  },
  {
    question: "What if we use more than the plan includes?",
    answer:
      "Business includes 50M operations and 100 GB of storage. Usage above that is billed at $1 per million operations and $1.00 per GB. You can set an optional spending limit in the Console. It caps usage charges, not the plan fee. You'll get an email at 75%, and queries stop at 100%. No data is deleted.",
  },
  {
    question: "Where is our data stored?",
    answer:
      "In the region you choose when you create each database. Choose a US region for patient data. Storing or sending PHI outside the US needs advance written consent under the BAA.",
  },
];

export const closer = {
  headline: "Get HIPAA compliant Postgres with a signed BAA",
  body: "$129 a month on Business. No enterprise contract, no HIPAA add-on fee.",
  primaryCta: SIGN_UP,
  secondaryCta: READ_BAA,
};

export const footer = {
  copyright: "© Prisma",
  links: [
    { label: "Privacy", href: LINKS.privacy },
    { label: "Terms", href: LINKS.terms },
    { label: "Read the BAA", href: LINKS.baa },
    { label: "Security & Compliance", href: LINKS.security },
  ],
};
