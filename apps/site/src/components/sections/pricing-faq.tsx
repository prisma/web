import { Faq, type FaqItem } from "@/components/sections/faq";

// V2's pricing FAQs, copy verbatim. The operation definition is the wording
// Gregory locked (db-only: API requests do not count) — keep it identical
// wherever it appears on the page.
//
// The Compute answers were rewritten for the GA launch (Shane, 2026-08-24):
// the beta-era "pricing will be published before general availability" line
// became false the moment the meter table went on this page, and the egress
// answer now scopes its "no" to Postgres since Compute bills outbound
// bandwidth. Rates quoted here must match pricing-data.ts computeMeters.
// Questions added 2026-11-24 from Promptwatch: what people ask AI assistants
// around Prisma pricing, where Prisma was often missing from the answer
// (comparison with Neon and Supabase, usage-based vs fixed for a small app,
// a hard spend limit for an agent's deployments, keeping an agent-built app's
// costs from surprising you, previews per branch). Figures come from the
// page itself (comparison section, calculator) and the Compute pricing docs'
// worked examples; the spend-limit wording matches the "Cap your spending"
// card. Exported so the Markdown rendition reads the same list.
// Plain-string answers (not ReactNode), so the Markdown can render them too.
export const PRICING_FAQS: (FaqItem & { answer: string })[] = [
  {
    question: "What counts as an operation?",
    answer:
      "An operation is one SQL statement sent to your Prisma Postgres database: a create, read, update, or delete. A simple write and a complex query with multiple joins each count as one operation. BEGIN, COMMIT and ROLLBACK count too, so a transaction with three inserts is five operations.",
  },
  {
    question: "How does Prisma pricing compare with Netlify, Supabase and Railway?",
    answer:
      "At around 50K monthly active users, Prisma Pro comes to about $72–90 a month, against $70–125 for Railway Pro, $95–145 for Supabase Pro and $130–240 for Netlify Pro. Database data transfer is included, and you can set a hard spend limit. [See the comparison](#compare).",
  },
  {
    question: "How much does a side project cost on Free?",
    answer:
      "A side project with 1 GB of data and 60,000 requests a month can cost $0. At three SQL statements per request, that's 60,000 × 3 = 180,000 operations, leaving 20,000 for the rest of the workspace. [Prisma Compute adds $0 in this example](/pricing/calculator?app=api&requests=60000&ops=180000&storage=1). The calculator's API profile uses 5 GB-hours of memory, 1 active vCPU-hour and 1.5 GB of outbound bandwidth at that traffic, all within Free.",
  },
  {
    question: "Can a read-heavy SaaS app get expensive with per-operation pricing?",
    answer:
      "Yes, if each request runs many SQL statements. Take a dashboard with 2.4 million requests a month and 12 GB of data. At three reads per request, 7.2 million operations fit within Pro's 10 million, so the database costs $49. At 12 reads per request, 2.4 million × 12 = 28.8 million operations. The extra 18.8 million cost $2 per million, bringing the bill to $49 + $37.60 = $86.60. Hosting the app on [Prisma Compute](https://www.prisma.io/docs/compute/pricing) adds $5.26 in either example if app usage stays at 200 GB-hours of memory ($1.20), 40 active vCPU-hours ($2.56) and 60 GB outbound ($1.50). Pro includes the requests. That's $54.26 or $91.86 with hosting.",
  },
  {
    question: "When is Supabase cheaper than Prisma Postgres for a read-heavy app?",
    answer:
      "At 2.4 million requests a month and 12 SQL reads per request, Supabase Pro on Medium is cheaper ($75.66 vs. $86.60 on Prisma Pro). At three reads, Prisma drops to $49. Supabase stays at $75.66 because you pay by the hour for the instance. These database estimates assume 12 GB of data, 60 GB of database transfer and no app hosting. For an organization with one [Supabase Pro](https://supabase.com/pricing) project over 720 hours, that's $25 + [720 × $0.0822 for Medium](https://supabase.com/docs/guides/platform/manage-your-usage/compute) − $10 in compute credits + [$1.48 for disk](https://supabase.com/docs/guides/platform/manage-your-usage/disk-size) (20 GB provisioned, 8 GB included). This is a hypothetical workload. A different instance size changes the comparison. Prices checked 2026-12-24.",
  },
  {
    question: "What would an agency pay for five small apps?",
    answer:
      "About $15.10 a month on Starter in this example. Five apps in one workspace each make 100,000 requests a month, run three SQL statements per request and store 1 GB. That's 5 × 100,000 × 3 = 1.5 million operations and 5 GB total. Starter includes 1 million operations and 10 GB, so the extra half million operations at $8 per million bring the database bill to $10 + $4 = $14. Hosting all five apps on [Prisma Compute adds about $1.10](/pricing/calculator?app=api&requests=500000&ops=1500000&storage=5) for memory, active CPU and bandwidth using the calculator's API profile. The 500,000 requests fit within Starter's 5 million.",
  },
  {
    // Added 2026-12-01: the Free plan runs production apps within its limits.
    // Limits and backups from the plans and spec tables on this page; what
    // happens at the operations limit from docs postgres/faq.
    question: "Can I run a production app on the Free plan?",
    answer:
      "Yes. The Free plan runs production apps within its limits, with no credit card: 200,000 database operations a month and 2 GB of storage per workspace, shared by up to 50 databases, and for an app on Prisma Compute, 1M requests, 360 GB-hours of memory, 4 active vCPU-hours and 10 GB of outbound bandwidth a month. It has no daily backups (they start on Starter, kept 7 days on Starter and Pro and 30 on Business), and its point-in-time recovery reaches back 12 hours. When a workspace uses all 200,000 operations, its databases stop accepting reads and writes until you upgrade or the next calendar month starts. Your data stays intact. Once per workspace, you can select Restore access for 24 hours in the Console. [What happens at the limit](https://www.prisma.io/docs/postgres/faq#what-happens-if-i-exceed-the-included-queries-on-the-free-tier).",
  },
  {
    // Moved here from the Free plan card (client, 2026-11-22), where "Or skip
    // sign-up" read as a property of the Free plan. Facts from docs
    // postgres/npx-create-db: no account or card, deleted after 72 hours
    // unless claimed, a claimed database stays on Free, database only.
    // Absolute docs URL: /docs is another zone, so it must render as a plain
    // link, not a client-side next/link.
    question: "Can I try Prisma Postgres without signing up?",
    answer:
      "Yes. Run `npx create-db` and you get a Postgres database in seconds, with no account and no credit card. It's temporary: it's deleted after 72 hours unless you sign in and claim it, and a claimed database stays on the Free plan. It's a database only; deploying an app to Prisma Compute needs an account. [How create-db works](https://www.prisma.io/docs/postgres/npx-create-db).",
  },
  {
    question: "Is Prisma ORM really free?",
    answer:
      "Yes. Prisma ORM is open source and will always be free. The paid plans cover Prisma Postgres (managed database hosting) and Prisma Compute (app hosting).",
  },
  {
    question: "What happens if I exceed my plan's operations?",
    answer:
      "Free stops reads and writes at 200,000 operations per workspace each month. There are no overage charges on Free. Paid plans bill extra operations at the listed rate per million. Every paid plan includes a hard spend limit you set in the Console. When you reach it, database queries stop. An idle database adds no operation charges, only storage for the data it holds: [see how that compares with scale to zero](/postgres/serverless-postgres-scale-to-zero).",
  },
  {
    // Added 2026-12-01 from the Metal team's confirmed limits (2026-11-25):
    // every database is its own Postgres instance with its own pooler.
    // Figures match the "Managed connection pool" rows in pricing-spec-table.
    question: "Are connection limits per database or per workspace?",
    answer:
      "Per database. Every Prisma Postgres database is its own Postgres instance with its own connection pooler, and each one gets your plan's full limits: 500 pooled connections on Free, 1,000 on Starter, 5,000 on Pro and 10,000 on Business, plus up to 45, 45, 245 and 495 direct connections, which the pooler's own connections to Postgres count against. Nothing is shared across your workspace. Operations, storage and the number of databases are what's counted per workspace. [Connection limits in the docs](https://www.prisma.io/docs/postgres/database/connection-pooling#connection-limits).",
  },
  {
    // Added 2026-12-03 for the point-in-time recovery launch; Free and Starter
    // added on 2026-12-11. Facts from docs
    // postgres/database/point-in-time-recovery: Free 12 hours, Starter 24
    // hours, Pro 7 days, Business and Enterprise 30 days, up to 10 minutes
    // ago, always into a new database in the same project and region.
    // Absolute docs URL: /docs is another zone.
    question: "Which plans include point-in-time recovery?",
    answer:
      "Every plan: Free (12-hour window), Starter (24-hour window), Pro (7-day window), Business and Enterprise (30-day window). Restore to any point in the window up to 10 minutes ago. The restore creates a new database in the same project and region, so the original stays untouched. Daily backups are separate: Free has none, Starter and Pro keep them for 7 days, and Business for 30. See [point-in-time recovery](https://www.prisma.io/docs/postgres/database/point-in-time-recovery) in the docs.",
  },
  {
    question: "Are there egress fees?",
    answer:
      "Not for your database. Unlimited data transfer is included with Prisma Postgres on all plans. Prisma Compute includes 10 GB of outbound bandwidth per month on Free. Paid plans bill outbound bandwidth at $0.025 per GB.",
  },
  {
    question: "Can I change plans later?",
    answer: "Yes. You can upgrade or downgrade your plan at any time.",
  },
  {
    question: "What is Prisma Compute?",
    answer:
      "Prisma Compute is TypeScript app hosting built to run alongside Prisma Postgres. It runs on the same infrastructure, so your app and database are always next to each other. It's billed on usage across four meters (requests, provisioned memory, active CPU, and outbound bandwidth), and an idle app scales to zero and costs nothing.",
  },
  // For agent builders: what an agent costs to run, how to stop one running up
  // a bill, what its previews cost, and whether it can read usage.
  {
    question: "How much does it cost to run an AI agent on Prisma Compute?",
    answer:
      "Agents spend most of their time waiting on a model API or another service. While a task waits it uses almost no CPU, so active CPU stays low, but the app keeps its memory, so provisioned memory is usually the bigger line. In the agent example in the Compute pricing docs, 10,000 tasks of 30 seconds each come to about $1.17 of usage in a month. [See the worked examples](https://www.prisma.io/docs/compute/pricing).",
  },
  {
    question: "Can I stop an AI agent from running up a bill?",
    answer:
      "Every paid plan includes a hard spend limit you set in the Console. Your team gets an email at 75%. At 100%, database queries stop. Budget separately for [Prisma Compute usage](https://www.prisma.io/docs/compute/pricing). [How spending limits work](https://www.prisma.io/docs/console/more/billing#cap-usage-charges-with-a-spending-limit).",
  },
  {
    question: "Do preview deployments from my coding agent cost anything?",
    answer:
      "Deploying and creating preview branches are free. A preview only costs money when it does work, such as serving traffic, and an idle one scales to zero. In the Compute pricing docs, a preview an agent deploys several times while fixing a change comes to about $0.03.",
  },
  {
    question: "Can my agent check our usage and costs?",
    answer:
      "For databases, yes. Usage is available from the CLI (`postgres usage`) and the API, including as JSON, so an agent can read it to estimate a cost or explain a change. Equivalent usage reporting for Prisma Compute is still being built.",
  },
  {
    question: "Is there custom pricing for high-volume teams?",
    answer:
      "Yes. If your usage exceeds what the Business plan covers, get in touch and we'll work out the right plan for your team.",
  },
];

export function PricingFaq() {
  return <Faq heading="FAQs" items={PRICING_FAQS} />;
}
