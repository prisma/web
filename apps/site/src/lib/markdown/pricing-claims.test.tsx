import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  postgresLanding,
  providersLanding,
  starterDatabasesLanding,
} from "@/components/landing/content";
import {
  APP_PROFILES,
  computeUsage,
  estimate,
  PLANS as CALCULATOR_PLANS,
} from "@/components/sections/calculator-options/calc";
import {
  ALTERNATIVES,
  PRICING_ALTERNATIVES,
  PRISMA,
  SAVINGS_MULTIPLE,
  WIDEST,
} from "@/components/sections/pricing-comparison";
import { PRICING_FAQS } from "@/components/sections/pricing-faq";
import {
  FREE_COMPUTE_ALLOWANCES,
  NO_DAILY_BACKUPS,
  PLANS,
} from "@/components/sections/pricing-plans";
import {
  BUCKETS_BILLING_NOTE,
  GROUPS,
  NO_QUERY_CACHE_NOTE,
} from "@/components/sections/pricing-spec-table";
import { renderHomeMarkdown } from "@/lib/markdown/home";
import { renderPricingMarkdown } from "@/lib/markdown/pricing";

// Pins the cost comparison, the connection pool rows and the Free plan's
// spend limit on home, /pricing and /lp/providers, in the HTML data and in
// the Markdown renditions, so the two cannot drift apart again. The figures
// and their basis are documented in pricing-comparison.tsx and
// pricing-scale.tsx.

const siteRoot = new URL("../../..", import.meta.url).pathname;
const pricingScaleSource = readFileSync(
  join(siteRoot, "src/components/sections/pricing-scale.tsx"),
  "utf8",
);

const RETIRED = [
  /5x/,
  /\$385/,
  /\$2,800/,
  /\$70-90/,
  /Credit card required up front/,
  /Auto-scaling/,
];

// ALTERNATIVES (Neon + Vercel, Supabase) is what the home page and
// /lp/providers show; /pricing shows PRICING_ALTERNATIVES (2026-11-24).
test("home and /lp/providers use the recomputed Neon + Vercel figure", () => {
  const neonVercel = ALTERNATIVES.find((alt) => alt.id === "neon-vercel");
  assert.ok(neonVercel);
  assert.equal(neonVercel.cost, "$110–270");
  assert.equal(PRISMA.cost, "$72–90");
  assert.equal(WIDEST.id, "neon-vercel");
  assert.equal(SAVINGS_MULTIPLE, 2);
  assert.ok(
    neonVercel.rows.every((row) => row.value !== "Not standard"),
    "Neon + Vercel spend controls are described, not dismissed",
  );
});

test("the /pricing Markdown matches the comparison data", () => {
  const markdown = renderPricingMarkdown();
  // The /pricing card no longer carries the "Up to 2x less" badge (client,
  // 2026-11-22: subtler self-promotion); the intro sentence makes the claim.
  // The home scenario card still uses SAVINGS_MULTIPLE, pinned above.
  assert.ok(!markdown.includes(`Up to ${SAVINGS_MULTIPLE}x less vs ${WIDEST.shortName}`));
  // The intro paragraph itself, not the FAQ, must name the column it compares.
  assert.ok(
    markdown.includes(
      "can cost less than half as much as Netlify Pro, with database data transfer",
    ),
  );
  for (const alt of PRICING_ALTERNATIVES) assert.ok(markdown.includes(alt.cost), alt.cost);
  assert.ok(markdown.includes(PRISMA.cost));
  for (const pattern of RETIRED) assert.doesNotMatch(markdown, pattern);
});

test("/pricing compares Netlify, Supabase and Railway at the checked figures", () => {
  assert.deepEqual(
    PRICING_ALTERNATIVES.map((alt) => [alt.id, alt.cost]),
    [
      ["netlify", "$130–240"],
      ["supabase", "$95–145"],
      ["railway", "$70–125"],
    ],
  );
  // "Less than half as much as Netlify Pro": Prisma's midpoint must stay
  // under half of Netlify's.
  const mid = (cost: string) => {
    const [lo, hi] = cost.match(/\d+/g)!.map(Number);
    return (lo + hi) / 2;
  };
  assert.ok(mid(PRISMA.cost) < mid(PRICING_ALTERNATIVES[0].cost) / 2);
});

test("the home scenario cards and their Markdown agree, with Prisma Pro at /pricing's figure", () => {
  const typical = [...pricingScaleSource.matchAll(/typicalCost: "([^"]+)"/g)].map((m) => m[1]);
  const prisma = [...pricingScaleSource.matchAll(/prismaCost: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(typical, ["$20-35", "$110-270"]);
  assert.deepEqual(prisma, ["$0-22", "$72-90"]);
  // Same figures as /pricing, written with a hyphen as on the rest of the card.
  assert.equal(prisma[1], PRISMA.cost.replace("–", "-"));
  assert.equal(typical[1], ALTERNATIVES[0].cost.replace("–", "-"));

  const markdown = renderHomeMarkdown();
  for (const cost of typical) {
    assert.ok(markdown.includes(`Typical stack (Neon + Vercel): ${cost} per month`), cost);
  }
  for (const cost of prisma) assert.ok(markdown.includes(`Prisma: ${cost} per month`), cost);
  assert.doesNotMatch(markdown, /At scale \(~500K MAU\)/);
  for (const pattern of RETIRED) assert.doesNotMatch(markdown, pattern);
});

test("/lp/providers carries no 5x claim", () => {
  assert.doesNotMatch(providersLanding.hero.subheadline ?? "", /5x/);
  assert.match(providersLanding.hero.subheadline ?? "", /less than half as much/);
});

function specRow(group: string, label: string) {
  return GROUPS.find((g) => g.label === group)?.rows.find((r) => r.label === label);
}

test("the plan table shows the pool mode, pooled query limit and Free spend limit", () => {
  assert.equal(specRow("Managed connection pool", "Auto-scaling"), undefined);
  assert.deepEqual(specRow("Managed connection pool", "Pool mode")?.values, [
    "Transaction",
    "Transaction",
    "Transaction",
    "Transaction",
  ]);
  assert.deepEqual(
    specRow("Managed connection pool", "Operation duration (db queries)")?.values,
    Array(4).fill("10 min pooled, unlimited direct"),
  );
  assert.equal(
    specRow("Prisma Postgres", "Spend limits")?.values[0],
    "Fixed at $0, no card required",
  );

  const markdown = renderPricingMarkdown();
  assert.match(
    markdown,
    /\| Pool mode \| Transaction \| Transaction \| Transaction \| Transaction \|/,
  );
  assert.match(
    markdown,
    /\| Operation duration \(db queries\) \| 10 min pooled, unlimited direct \| 10 min pooled, unlimited direct \| 10 min pooled, unlimited direct \| 10 min pooled, unlimited direct \|/,
  );
  assert.match(markdown, /\| Spend limits \| Fixed at \$0, no card required \| Included \|/);
});

test("the Buckets rows match between the plan table and its Markdown, with the billing start date", () => {
  const buckets = GROUPS.find((g) => g.label === "Buckets");
  assert.ok(buckets);
  const storage = specRow("Buckets", "Storage included");
  assert.deepEqual(storage?.values, Array(4).fill("10 GiB"));
  assert.equal(storage?.note, BUCKETS_BILLING_NOTE);

  // Only the Buckets section: Prisma Postgres has an identical "Data transfer" row.
  const section = renderPricingMarkdown().split("### Buckets\n")[1]?.split("\n### ")[0] ?? "";
  const [, , ...markdownRows] = section.split("\n").filter((line) => line.startsWith("|"));
  assert.deepEqual(
    markdownRows,
    buckets.rows.map((row) => `| ${row.label} | ${row.values.join(" | ")} |`),
  );
  assert.ok(section.includes(BUCKETS_BILLING_NOTE));
  assert.match(BUCKETS_BILLING_NOTE, /1 February 2027/);
});

// Confirmed by the Metal team (2026-11-25): limits are per database, and the
// direct figure is what customers can use after 5 reserved admin connections.
test("the plan table states per-database connection limits, with the reserved-connections note", () => {
  assert.deepEqual(
    specRow("Managed connection pool", "Pooled connections (per database)")?.values,
    ["500", "1,000", "5,000", "10,000"],
  );
  const direct = specRow("Managed connection pool", "Direct connections (per database)");
  assert.deepEqual(direct?.values, ["45", "45", "245", "495"]);
  assert.match(direct?.note ?? "", /50 \/ 50 \/ 250 \/ 500 Postgres connections/);
  assert.match(direct?.note ?? "", /5 are reserved/);

  const markdown = renderPricingMarkdown();
  assert.match(
    markdown,
    /\| Pooled connections \(per database\) \| 500 \| 1,000 \| 5,000 \| 10,000 \|/,
  );
  assert.match(markdown, /\| Direct connections \(per database\) \| 45 \| 45 \| 245 \| 495 \|/);
  assert.ok(markdown.includes(direct?.note ?? "missing note"));
  assert.doesNotMatch(markdown, /Connection limit \((pooled|direct)\)/);

  const faq = PRICING_FAQS.find((f) => f.question.includes("per database or per workspace"));
  assert.ok(faq);
  assert.match(faq.answer, /^Per database\./);
  assert.match(faq.answer, /500 pooled connections on Free, 1,000 on Starter/);
});

test("point-in-time recovery agrees across the plan table, the comparison row, the Markdown and the FAQ", () => {
  assert.deepEqual(
    PLANS.map((plan) => plan.pitr),
    ["12 hours", "24 hours", "7 days", "30 days"],
  );
  const row = specRow("Data", "Point-in-time recovery");
  assert.deepEqual(row?.values, ["12 hours", "24 hours", "7 days", "30 days"]);
  assert.match(row?.note ?? "", /up to 10 minutes ago, into a new database/);

  const markdown = renderPricingMarkdown();
  assert.match(
    markdown,
    /\| Point-in-time recovery \| 12 hours \| 24 hours \| 7 days \| 30 days \|/,
  );
  assert.ok(markdown.includes(row?.note ?? "missing note"));

  const faq = PRICING_FAQS.find(
    (f) => f.question === "Which plans include point-in-time recovery?",
  );
  assert.ok(faq);
  assert.match(
    faq.answer,
    /^Every plan: Free \(12-hour window\), Starter \(24-hour window\), Pro \(7-day window\), Business and Enterprise \(30-day window\)\./,
  );
  assert.match(faq.answer, /new database in the same project and region/);
  assert.match(
    faq.answer,
    /Free has none, Starter and Pro keep them for 7 days, and Business for 30\./,
  );
  assert.ok(
    faq.answer.includes("(https://www.prisma.io/docs/postgres/database/point-in-time-recovery)"),
  );
});

test("the Free cell for daily backups names its point-in-time recovery window", () => {
  const free = PLANS[0];
  assert.equal(free.backups, null);
  assert.equal(
    NO_DAILY_BACKUPS,
    `None (${(free.pitr ?? "").replace(" hours", "-hour")} point-in-time recovery)`,
  );
  assert.equal(specRow("Data", "Daily backups")?.values[0], NO_DAILY_BACKUPS);

  const markdown = renderPricingMarkdown();
  assert.doesNotMatch(markdown, /\| Backups \|/);
  assert.match(
    markdown,
    /\| Daily backups \| None \(12-hour point-in-time recovery\) \| Daily, 7-day retention \|/,
  );
});

test("the Accelerate cache rows say Prisma Postgres has no query cache of its own", () => {
  const group = GROUPS.find((item) => item.label.startsWith("Accelerate cache"));
  assert.ok(group);
  assert.equal(group.rows[0].note, NO_QUERY_CACHE_NOTE);
  const markdown = renderPricingMarkdown();
  assert.ok(markdown.includes(`### ${group.label}`));
  assert.ok(markdown.includes(NO_QUERY_CACHE_NOTE));
});

test("Prisma's spend limit is one you set, never described as on by default", () => {
  // A paid workspace has no spend limit until someone sets one in the Console
  // (docs: /console/more/billing), so no pricing surface may say it is on by
  // default. Supabase's Spend Cap is on by default and keeps its wording: the
  // match stays inside one sentence or table cell, so it can't reach that line.
  const onByDefault = /spend limits?\b[^.;|"\n]*\bon by default/i;
  assert.match(
    "the spend limit is a hard cap on usage across the app and the database, on by default on every paid plan",
    onByDefault,
  );
  assert.doesNotMatch(
    "the spend limit is one you set. Supabase's Spend Cap is on by default on Pro.",
    onByDefault,
  );

  const spendRow = PRISMA.rows.find((row) => row.label === "Spend limits");
  assert.ok(spendRow);
  assert.doesNotMatch(spendRow.value, /default/i);
  assert.ok(renderPricingMarkdown().includes(`| ${spendRow.value} |`), spendRow.value);
  const componentSources = [
    "src/components/landing/provider-compare.tsx",
    "src/components/landing/starter-plan-card.tsx",
    "src/components/product/content/postgres.ts",
    "src/components/sections/pricing-calculator.tsx",
    "src/components/sections/pricing-comparison.tsx",
    "src/components/sections/pricing-cost-controls.tsx",
    "src/components/sections/pricing-ledger.ts",
  ].map((path) => readFileSync(join(siteRoot, path), "utf8"));
  for (const text of [
    renderPricingMarkdown(),
    renderHomeMarkdown(),
    pricingScaleSource,
    ...componentSources,
    JSON.stringify(providersLanding),
    JSON.stringify(starterDatabasesLanding),
  ]) {
    assert.doesNotMatch(text, onByDefault);
  }
});

// The Free plan production FAQ restates the Free plan's limits and the backup
// retention in prose. Pin every figure to the plans table, so a change to the
// plan data fails here until the FAQ is updated too.
test("the Free plan production FAQ quotes the plans table's figures", () => {
  const faq = PRICING_FAQS.find(
    (item) => item.question === "Can I run a production app on the Free plan?",
  );
  assert.ok(faq);
  const plan = (name: string) => {
    const found = PLANS.find((p) => p.name === name);
    assert.ok(found, name);
    return found;
  };
  const free = plan("Free");

  // The table writes operations as "200k"; the FAQ spells the number out.
  assert.match(free.ops, /^\d+k$/);
  const ops = (Number.parseInt(free.ops, 10) * 1000).toLocaleString("en-US");
  const [memory, cpu, bandwidth] = FREE_COMPUTE_ALLOWANCES;
  assert.equal(FREE_COMPUTE_ALLOWANCES.length, 3);

  // Free has no daily backups; paid retention is "Daily, N-day retention".
  assert.equal(free.backups, null);
  const retentionDays = (name: string) => plan(name).backups?.match(/(\d+)-day retention/)?.[1];
  assert.equal(retentionDays("Starter"), retentionDays("Pro"));

  for (const phrase of [
    `${ops} database operations a month`,
    `${free.storage} of storage per workspace`,
    `up to ${free.databases} databases`,
    `${free.requests} requests`,
    `${memory} of memory`,
    // The FAQ names the meter that bills: active CPU time.
    cpu.replace(" vCPU", " active vCPU"),
    `${bandwidth} of outbound bandwidth`,
    "It has no daily backups",
    `point-in-time recovery reaches back ${free.pitr}`,
    `kept ${retentionDays("Starter")} days on Starter and Pro and ${retentionDays("Business")} on Business`,
    `all ${ops} operations`,
  ]) {
    assert.ok(faq.answer.includes(phrase), phrase);
  }
  assert.ok(renderPricingMarkdown().includes(faq.answer));
});

// The example-cost FAQs state monthly totals. Recompute the Prisma ones with
// the calculator, so a price change fails here until the FAQs are updated too.
test("the example-cost FAQs match the calculator", () => {
  const markdown = renderPricingMarkdown();
  const answer = (question: string) => {
    const faq = PRICING_FAQS.find((item) => item.question === question);
    assert.ok(faq, question);
    assert.ok(markdown.includes(faq.answer), question);
    return faq.answer;
  };
  const plan = (id: string) => {
    const found = CALCULATOR_PLANS.find((p) => p.id === id);
    assert.ok(found, id);
    return found;
  };
  const api = APP_PROFILES.find((p) => p.id === "api");
  assert.ok(api);
  const usd = (n: number) => {
    const fixed = n.toFixed(2);
    return `$${fixed.endsWith(".00") ? fixed.slice(0, -3) : fixed}`;
  };
  const quotes = (text: string, phrases: string[]) => {
    for (const phrase of phrases) assert.ok(text.includes(phrase), phrase);
  };

  const side = computeUsage({ requests: 60_000, profile: api });
  const free = estimate(plan("free"), 180_000, 1, side);
  assert.ok(free.eligible);
  assert.equal(free.total, 0);
  quotes(answer("How much does a side project cost on Free?"), [
    "can cost $0",
    `${Number(side.memoryGBHours.toFixed(2))} GB-hours of memory`,
    `${Number(side.cpuHours.toFixed(2))} active vCPU-hour`,
    `${Number(side.bandwidthGB.toFixed(2))} GB of outbound bandwidth`,
  ]);

  const apps = computeUsage({ requests: 5 * 20_000, profile: api });
  const agency = estimate(plan("starter"), apps.requests * 3, 5, apps);
  assert.equal(agency.postgresTotal, agency.plan.base);
  quotes(answer("What would an agency pay for five small apps?"), [
    `one ${usd(agency.postgresTotal)} Starter workspace`,
    "5 × 20,000 × 3 = 300,000 operations",
    `adds about ${usd(agency.compute.total)}`,
    `comes to ${usd(agency.total)} a month`,
    "/pricing/calculator?app=api&requests=100000&ops=300000&storage=5",
  ]);

  const saas = computeUsage({ requests: 500_000, profile: api });
  const reads = saas.requests * 12;
  const dashboard = estimate(plan("pro"), reads, 12, saas);
  assert.equal(dashboard.postgresTotal, dashboard.plan.base);
  assert.ok(dashboard.total < estimate(plan("starter"), reads, 12, saas).total);
  quotes(answer("What would a read-heavy SaaS dashboard cost on Pro?"), [
    `database costs ${usd(dashboard.postgresTotal)} a month`,
    `adds about ${usd(dashboard.compute.total)}`,
    `total to ${usd(dashboard.total)}`,
    "/pricing/calculator?app=api&requests=500000&ops=6000000&storage=12",
  ]);

  const pro = plan("pro");
  const business = plan("business");
  const atCrossover = estimate(pro, business.opsIncluded, pro.storageIncludedGB);
  assert.equal(atCrossover.postgresTotal, business.base);
  const extraMillion = (id: string) =>
    estimate(plan(id), business.opsIncluded + 1_000_000, 50).postgresTotal - business.base;
  quotes(answer("When should I choose Business over Pro?"), [
    `Business starts at ${usd(business.base)} a month`,
    `${usd(pro.base)} + 40 × ${usd(extraMillion("pro"))} = ${usd(business.base)}`,
    `${usd(extraMillion("business"))} on Business and ${usd(extraMillion("pro"))} on Pro`,
    "[HIPAA support](/postgres/hipaa)",
    "sign a Business Associate Agreement (BAA)",
  ]);

  // Supabase's published hourly rates for a 30-day month, before rounding.
  const small = 720 * 0.0206;
  const medium = 720 * 0.0822;
  const disk = 720 * (20 - 8) * 0.000171;
  quotes(answer("Could Supabase cost less for a read-heavy dashboard?"), [
    `${usd(25 + small - 10 + disk)} versus ${usd(dashboard.postgresTotal)} on Prisma Pro`,
    `${usd(small)} for 720 hours on Small`,
    `${usd(disk)} for a 20 GB disk`,
    `If the workload needs Medium, the same 720 hours cost ${usd(medium)}`,
    `the Supabase total to ${usd(25 + medium - 10 + disk)}`,
    "exclude app hosting",
  ]);
});

test("the /lp/postgres free plan FAQ names Free's recovery window, not only daily backups", () => {
  const free = PLANS.find((plan) => plan.name === "Free");
  const faq = postgresLanding.faq.find(
    (item) => item.question === "Is Prisma Postgres free to use?",
  );
  assert.ok(free && faq);
  assert.ok(
    faq.answer.includes(
      `The Free plan has no daily backups, but point-in-time recovery reaches back ${free.pitr}.`,
    ),
  );
  assert.match(faq.answer, /Daily backups and spend limits start on the Starter plan/);
});
