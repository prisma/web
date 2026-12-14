export const symbols = {
  EUR: "€",
  AUD: "A$",
  INR: "₹",
  GBP: "£",
  CAD: "C$",
  BRL: "R$",
  JPY: "¥",
  CNY: "C¥",
  KRW: "₩",
  USD: "$",
} as const;

export type Symbol = "EUR" | "AUD" | "INR" | "GBP" | "CAD" | "BRL" | "JPY" | "CNY" | "KRW" | "USD";

export const exchangeRates: Record<Symbol, number> = {
  USD: 1,
  EUR: 0.93,
  GBP: 0.8,
  AUD: 1.54,
  CAD: 1.36,
  INR: 83.2,
  BRL: 5.4,
  JPY: 157.5,
  CNY: 7.2,
  KRW: 1370,
};

export const currencyConfig: Record<Symbol, { decimals: number; microDecimals: number }> = {
  USD: { decimals: 2, microDecimals: 4 },
  EUR: { decimals: 2, microDecimals: 4 },
  GBP: { decimals: 2, microDecimals: 4 },
  AUD: { decimals: 2, microDecimals: 4 },
  CAD: { decimals: 2, microDecimals: 4 },
  INR: { decimals: 0, microDecimals: 2 },
  BRL: { decimals: 2, microDecimals: 4 },
  JPY: { decimals: 0, microDecimals: 2 },
  CNY: { decimals: 2, microDecimals: 4 },
  KRW: { decimals: 0, microDecimals: 2 },
};

export function convertFromUsd(amountUsd: number, currency: Symbol): number {
  return amountUsd * exchangeRates[currency];
}

export type CurrencyMap = Record<Symbol, string>;

export type PlanPoint =
  | string
  | {
      text: string;
      price: CurrencyMap;
    };

export type PricingPlan = {
  title: string;
  subtitle: string;
  points: PlanPoint[];
  acceleratePoints?: PlanPoint[];
  price: CurrencyMap;
};

export type UsagePricing = {
  baseMonthlyPrice: number;
  includedOperations: number;
  includedStorageGb: number;
  operationPricePerThousand: number;
  storagePricePerGb: number;
  yearlyDiscount: number;
};

export function formatAmountForAllCurrencies(amountUsd: number, digits: number): CurrencyMap {
  return Object.fromEntries(
    Object.entries(symbols).map(([code, symbol]) => {
      const typedCode = code as Symbol;
      const converted = convertFromUsd(amountUsd, typedCode);
      const config = currencyConfig[typedCode];
      const isMicroPrice = digits > config.decimals;
      const effectiveDigits = isMicroPrice ? config.microDecimals : digits;
      return [
        code,
        `${symbol}${converted.toLocaleString("en-US", {
          minimumFractionDigits: effectiveDigits,
          maximumFractionDigits: effectiveDigits,
        })}`,
      ];
    }),
  ) as CurrencyMap;
}

/** Replaces the inline price token in a plan bullet for the active currency. */
export function renderPlanPoint(point: PlanPoint, currency: Symbol): string {
  if (typeof point === "string") {
    return point;
  }

  return point.text.replace("<price>", point.price[currency]);
}

export const planOrder = ["free", "starter", "pro", "business"] as const;
export type PricingPlanKey = (typeof planOrder)[number];
export type BillablePricingPlanKey = Exclude<PricingPlanKey, "free">;

export const planActions: Record<PricingPlanKey, string> = {
  free: "Start for Free",
  starter: "Get started",
  pro: "Start building",
  business: "Start building",
};

export const plans: Record<PricingPlanKey, PricingPlan> = {
  free: {
    title: "Free",
    subtitle: "Perfect for that weekend idea",
    points: [
      "<b>200,000</b> operations<span>*</span> included",
      "<b>2 GB</b> storage",
      "<b>50</b> databases",
      "No credit card required",
    ],
    acceleratePoints: [
      "<b>60,000</b> operations<span>*</span> included",
      "Cache tag invalidations <b>not</b> included",
      "First <b>1 KiB per query</b> egress",
    ],
    price: formatAmountForAllCurrencies(0, 0),
  },
  starter: {
    title: "Starter",
    subtitle: "The basics you need to launch",
    points: [
      {
        text: "<b>1,000,000</b> operations<span>*</span>&nbsp; included, then <b><price> </b> per <b>1,000 </b>",
        price: formatAmountForAllCurrencies(0.008, 4),
      },
      {
        text: "<b>10 GB</b> storage included<br/>then <b><price></b> per <b>GB</b>",
        price: formatAmountForAllCurrencies(2, 2),
      },
      "<b>1,000</b> databases included",
      "Includes spend limits <br/><b>Daily backups</b> stored for <b>7 days</b>",
    ],
    acceleratePoints: [
      "First <b>60,000</b> operations<span>*</span> <b>free</b>",
      {
        text: "<b><price></b> per 1,000 operations",
        price: formatAmountForAllCurrencies(0.018, 3),
      },
      "Cache tag invalidations <b>not</b> included",
      {
        text: "First <b>1 KiB per query</b> egress free<br/>then <b><price></b> per GiB",
        price: formatAmountForAllCurrencies(0.09, 2),
      },
    ],
    price: formatAmountForAllCurrencies(10, 0),
  },
  pro: {
    title: "Pro",
    subtitle: "Growing for business success",
    points: [
      {
        text: "<b>10,000,000</b> operations<span>*</span> included, then <b><price></b> per <b>1,000</b>",
        price: formatAmountForAllCurrencies(0.002, 4),
      },
      {
        text: "<b>50 GB</b> storage included<br/>then <b><price></b> per <b>GB</b>",
        price: formatAmountForAllCurrencies(1.5, 2),
      },
      "<b>1,000</b> databases included",
      "Includes spend limits <br/><b>Daily backups</b> stored for <b>7 days</b>",
    ],
    acceleratePoints: [
      "First <b>60,000</b> operations<span>*</span> <b>free</b>",
      {
        text: "<b><price></b> per 1,000 operations",
        price: formatAmountForAllCurrencies(0.008, 3),
      },
      {
        text: "<b><price></b> per 1,000 cache tag invalidations",
        price: formatAmountForAllCurrencies(0.008, 3),
      },
      {
        text: "First <b>1 KiB per query</b> egress free<br/>then <b><price></b> per GiB",
        price: formatAmountForAllCurrencies(0.09, 2),
      },
    ],
    price: formatAmountForAllCurrencies(49, 0),
  },
  business: {
    title: "Business",
    subtitle: "For mission-critical apps",
    points: [
      {
        text: "<b>50,000,000</b> operations<span>*</span> included, then <b><price></b> per <b>1,000</b>",
        price: formatAmountForAllCurrencies(0.001, 4),
      },
      {
        text: "<b>100 GB</b> storage included<br/>then <b><price></b> per <b>GB</b>",
        price: formatAmountForAllCurrencies(1, 2),
      },
      "<b>1,000</b> databases included",
      "Includes spend limits <br/><b>Daily backups</b> stored for <b>30 days</b>",
    ],
    acceleratePoints: [
      "First <b>60,000</b> operations<span>*</span> <b>free</b>",
      {
        text: "<b><price></b> per 1,000 operations",
        price: formatAmountForAllCurrencies(0.006, 3),
      },
      {
        text: "<b><price></b> per 1,000 cache tag invalidations",
        price: formatAmountForAllCurrencies(0.006, 3),
      },
      {
        text: "First <b>2 KiB per query</b> egress free<br/>then <b><price></b> per GiB",
        price: formatAmountForAllCurrencies(0.08, 2),
      },
    ],
    price: formatAmountForAllCurrencies(129, 0),
  },
};

export const usagePricing: Record<BillablePricingPlanKey, UsagePricing> = {
  starter: {
    baseMonthlyPrice: 10,
    includedOperations: 1_000_000,
    includedStorageGb: 10,
    operationPricePerThousand: 0.008,
    storagePricePerGb: 2,
    yearlyDiscount: 0.25,
  },
  pro: {
    baseMonthlyPrice: 49,
    includedOperations: 10_000_000,
    includedStorageGb: 50,
    operationPricePerThousand: 0.002,
    storagePricePerGb: 1.5,
    yearlyDiscount: 0.25,
  },
  business: {
    baseMonthlyPrice: 129,
    includedOperations: 50_000_000,
    includedStorageGb: 100,
    operationPricePerThousand: 0.001,
    storagePricePerGb: 1,
    yearlyDiscount: 0.25,
  },
};

// Prisma Compute usage pricing — locked in on the /pricing page (Shane,
// 2026-08-24), whose plan cards and spec table are the source of truth these
// values must match. The Free plan has monthly hard limits for every meter and
// no usage billing. Paid plans include requests and bill every meter by use.
// USD-only strings, like the spec table —
// the currency toggle only covers the plan cards.
export type ComputeMeter = {
  meter: string;
  price: string;
  represents: string;
};

export const computeMeters: ComputeMeter[] = [
  {
    meter: "Requests",
    price: "$1 per million",
    represents: "The familiar per-request anchor that keeps a normal app easy to estimate",
  },
  {
    meter: "Provisioned memory",
    price: "$0.006 per GB-hour",
    represents: "Capacity kept alive while the app is running or intentionally kept awake",
  },
  {
    meter: "Active CPU",
    price: "$0.064 per vCPU-hour",
    represents: "CPU your code actually consumes, not wall-clock waiting",
  },
  {
    meter: "Outbound bandwidth",
    price: "$0.025 per GB",
    represents: "Data your app sends to the public internet",
  },
];

/** Included Compute requests per month, per plan. */
export const computeIncludedRequests: Record<PricingPlanKey, string> = {
  free: "1M",
  starter: "5M",
  pro: "20M",
  business: "100M",
};

export type ComparisonCell = string | { text: string; price: CurrencyMap };

export const comparisonSections: Array<{
  title: string;
  rows: ComparisonCell[][];
}> = [
  {
    title: "Managed Connection Pool",
    rows: [
      ["Direct connections (per database)", "45", "45", "245", "495"],
      ["Pooled connections (per database)", "500", "1,000", "5,000", "10,000"],
      ["Connection idle timeout", "60 minutes", "60 minutes", "60 minutes", "60 minutes"],
      ["Pool mode", "transaction", "transaction", "transaction", "transaction"],
      ["Operation response size", "unlimited", "unlimited", "unlimited", "unlimited"],
      [
        "Operation duration for db queries",
        "10 min pooled, unlimited direct",
        "10 min pooled, unlimited direct",
        "10 min pooled, unlimited direct",
        "10 min pooled, unlimited direct",
      ],
      ["Operation duration for interactive", "unlimited", "unlimited", "unlimited", "unlimited"],
    ],
  },
  {
    // Accelerate in front of other databases was retired on December 1, 2026.
    // Hosted Accelerate connections to Prisma Postgres keep working (at least
    // 30 days' notice before any cutoff) and bill as below, so the rows stay.
    // /docs/accelerate#retirement-options gives the switch path.
    title: "Accelerate cache (Prisma Postgres only)",
    rows: [
      [
        "Cache tag invalidations",
        "-",
        "-",
        {
          text: "<price> per 1,000, max 10,000 per day",
          price: formatAmountForAllCurrencies(0.002, 3),
        },
        {
          text: "<price> per 1,000, max 100,000 per day",
          price: formatAmountForAllCurrencies(0.001, 3),
        },
      ],
      ["Cache purge requests", "5 per hour", "5 per hour", "10 per hour", "20 per hour"],
    ],
  },
  {
    title: "Database optimizations",
    rows: [["Query insights", "✓", "✓", "✓", "✓"]],
  },
  {
    title: "Data management",
    rows: [["View and edit your data", "✓", "✓", "✓", "✓"]],
  },
  {
    title: "Platform",
    rows: [
      ["Support", "Community", "Community", "Standard", "Premium"],
      ["Compliance", "GDPR", "GDPR", "GDPR", "GDPR / HIPAA / SOC2 / ISO:27001"],
    ],
  },
];

export const faqs: Array<{ question: string; answer: string }> = [
  {
    question: "What is an operation?",
    answer:
      '<p>An operation is one SQL statement sent to your Prisma Postgres database, whether it’s a create, read, update, or delete, from any client and over pooled or direct connections. <code>BEGIN</code>, <code>COMMIT</code>, <code>ROLLBACK</code> and failed statements count too, so a transaction with three inserts is five operations. One ORM query can send several statements, and each one is billed as its own operation.</p><p>By treating simple lookups and complex queries the same, you can directly correlate your database usage and costs with your product usage and user behavior. There’s no need to track write-heavy workloads or worry about bandwidth per operation: each of them is counted and billed the same, making your usage and budgeting simple and straightforward. You can learn more about <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="https://www.prisma.io/blog/operations-based-billing#what-is-an-operation">our operations-based pricing model</a> in our blog post.</p>',
  },
  {
    question: "How many operations do I need for my project?",
    answer:
      '<p>While the answer to this question will vary from project to project, there are a couple of ways to get an idea of what you will need:</p><ul><li>If you already have a database with another provider, you can often look in their dashboard to see your current usage. The number of queries will be a good hint to the approximate number of operations you’ll use.</li><li>If you already use the Prisma ORM, you can enable the <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="/docs/orm/v7/prisma-client/observability-and-logging/logging">metrics</a> feature to begin tracking your usage, which is an easy and accurate way to see your current usage.</li><li>If you’re starting a new project, we encourage you to just get started and see how many queries you typically use. We offer a free plan with 200,000 operations <strong>per month</strong>, meaning you can confidently get started without paying anything. From our experience, 200,000 operations per month is more than enough to get started with a project and serve your first users.</li></ul><p>You can find an <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="https://www.prisma.io/blog/operations-based-billing#calculation-example">example calculation </a>for a medium-sized workload in our blog post about our operations-based pricing model.</p>',
  },
  {
    question: "Can I use Prisma Postgres for free?",
    answer:
      "<p>We include a free threshold of 200,000 database operations <strong>per month</strong> on the Free plan. From our experience, 200,000 operations per month is more than enough to get started.</p><p>We always send usage notifications to let you know when you’re approaching the threshold.</p>",
  },
  {
    question: "Can I set spending limits to control my budget?",
    answer:
      "<p>Yes, you can set limits to ensure you never get a surprise bill. We’ll send you alerts when you reach 75% of your set limit, and if you reach 100% we’ll pause access to your database. This ensures you’ll never have an unexpected bill, and you can always be in complete control of your spending.</p>",
  },
  {
    question: "Why do you count usage on account level, rather than database level?",
    answer:
      "<p>We record usage at the account level because it gives you, the developer, the most flexibility. You can spin up one database or 20 databases without any extra cost — pay only for the operations you make and storage you use across all of them.</p><p>This makes experimenting, prototyping and testing ideas super easy and seamless, because you don't have to think about how many databases you create.</p>",
  },
  {
    question: "What’s the difference between usage pricing and traditional database pricing?",
    answer:
      '<p>Traditional pricing is where you choose a fixed database size and price, and the amount you pay is generally predictable. But that comes at the expense of flexibility, meaning it’s much harder to scale up and down with your application’s demands. This is usually fine for a small test database, but for production workloads, it can be burdensome: If you have low-traffic periods, and high-traffic periods (most production apps do) then you either under-provision and risk having downtime in busy periods, or you over-provision and pay a lot more for your database.</p><p>With usage pricing, you only pay for what you need, when you need it. If your app has a quiet period, you’ll pay less. If things get busy, we can simply scale up to handle it for you. Prisma Postgres comes with budget controls, so you can always stay in control of your spending, while taking advantage of the flexibility. You can learn more <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="/blog/operations-based-billing#why-is-an-operations-based-pricing-model-better">on why operations-based pricing is better</a> in our blog post.</p>',
  },
  {
    question: "How is Prisma’s pricing different to others?",
    answer:
      '<p>Prisma’s pricing is designed to provide maximum flexibility to developers, while aiming to be as intuitive as possible.</p><p>We charge primarily by <em>operation</em>, which is counted for each SQL statement your app sends to the database, including transaction statements such as <code>BEGIN</code> and <code>COMMIT</code>, whether it reads or writes data. Additionally we also charge for <em>storage</em>. All with a very generous free threshold each month.</p><p>We don’t charge by data transfer (bandwidth) or by compute/memory hours, simply because we felt that these metrics are more difficult to grasp as a developer.</p><p>We created a pricing model to more closely match how you use your database as a developer, not how the infrastructure works. You can learn more about our <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="https://www.prisma.io/blog/operations-based-billing#a-simpler-approach-to-database-pricing">approach to an operations-based database pricing model in this blog post</a>.</p>',
  },
  {
    question: "How can I compare Prisma pricing to other providers?",
    answer:
      "<p>Because we only charge you for what you actually use, the best way to see a comparison is to run your application on Prisma, and that’s why we offer a free threshold every month.</p><p>However, as a simple comparison, the average database <em>operation</em> size from current Prisma users is 10kb (measured from over 15b queries). Some providers charge by bandwidth used, meaning 5GB of bandwidth might equate to approximately 500,000 database operations.</p>",
  },
  {
    question: "Can I get the power of Prisma with my own database?",
    answer:
      '<p>Yes. Prisma ORM is open source and works with your own database at no cost.</p><p>Prisma Accelerate in front of your own database was retired on December 1, 2026. The Accelerate rows on this page apply only to hosted Accelerate connections to Prisma Postgres, which keep working for now. See <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="/docs/accelerate#retirement-options">how to switch</a>.</p>',
  },
  {
    question: "I'm an early stage startup, do you offer any discounts?",
    answer:
      '<p>Building a startup is hard. Prisma helps you stay laser-focused on what matters the most, which is building features and winning users.</p><p>We offer $10k in credits to eligible startups. Learn more at <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="/programs/startups">prisma.io/startups</a>.</p>',
  },
  {
    question: "How do I upgrade my plan if I am using Prisma Postgres via Vercel?",
    answer:
      '<p>If you\'re using Prisma Postgres via Vercel, your billing is handled directly by Vercel. To upgrade your plan, you\'ll need to do so in the Vercel Dashboard. The instructions are available in our <a class="underline underline-offset-2 decoration-[var(--color-foreground-ppg)] text-foreground-neutral hover:text-foreground-neutral-weak" href="https://www.prisma.io/docs/postgres/more/faq#how-do-i-upgrade-my-plan-if-i-am-using-prisma-postgres-via-vercel">docs</a>.</p>',
  },
];
