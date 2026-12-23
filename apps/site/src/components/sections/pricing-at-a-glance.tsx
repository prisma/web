import { NO_DAILY_BACKUPS, PLANS } from "./pricing-plans";

// "Plans at a glance": one row per plan, one plain value per cell, so the
// whole offer reads as a single table in the server-rendered HTML (and in the
// Markdown rendition, lib/markdown/pricing.ts). The plans table in the hero
// splits the same figures into Compute and Postgres sections with the plans as
// columns; text-only readers (no-JS browsers, screen readers in table mode,
// HTML-to-text tools) lose that layout, so this states it flat.
//
// Every figure is read from PLANS in pricing-plans.tsx, the data the hero's
// plans table renders, so the two cannot drift: a plan or a figure changes
// there, not here. A value PLANS does not hold stays an empty cell.

const NOT_AVAILABLE = "Not available";

export const PLANS_AT_A_GLANCE_HEADING = "Plans at a glance";

export const PLANS_AT_A_GLANCE_HEADERS = [
  "Plan",
  "Price",
  "Credit card",
  "Operations included each month",
  "Storage included",
  "Databases",
  "Daily backups",
  "Point-in-time recovery",
] as const;

/** One row per plan, in PLANS order, as plain strings. An empty string is a
 *  value the page does not state (credit card on the paid plans). */
export const PLANS_AT_A_GLANCE_ROWS: string[][] = PLANS.map((plan) => [
  plan.name,
  `${plan.price} a month`,
  plan.creditCard ?? "",
  plan.ops,
  plan.storage,
  plan.databases,
  plan.backups ?? NO_DAILY_BACKUPS,
  plan.pitr ?? NOT_AVAILABLE,
]);

const FREE = PLANS[0];

/** The sentence above the table: what Free includes, from the same data. */
export const PLANS_AT_A_GLANCE_LEDE =
  `The ${FREE.name} plan costs ${FREE.price} a month` +
  (FREE.creditCard ? `, credit card ${FREE.creditCard.toLowerCase()},` : "") +
  ` and includes ${FREE.ops} operations a month, ${FREE.storage} of storage and ${FREE.databases} databases` +
  (FREE.backups ? `, with backups (${FREE.backups.toLowerCase()})` : ". It has no daily backups") +
  (FREE.pitr ? `, and point-in-time recovery reaches back ${FREE.pitr}.` : ".") +
  " Paid plans include more of each, add daily backups, and bill usage beyond what they include.";

export function PricingAtAGlance() {
  return (
    <section
      id="plans-at-a-glance"
      aria-labelledby="plans-at-a-glance-heading"
      className="scroll-mt-24 bg-background px-4 sm:px-8"
    >
      <div className="mx-auto max-w-site py-16 sm:py-24">
        <h2
          id="plans-at-a-glance-heading"
          className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
        >
          {PLANS_AT_A_GLANCE_HEADING}
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
          {PLANS_AT_A_GLANCE_LEDE}
        </p>
        {/* Scrolls sideways on phones rather than reflowing: eight short
            columns, and the point of this table is that each plan is one row. */}
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Price, credit card, included operations and storage, databases, daily backups and
              point-in-time recovery for each plan
            </caption>
            <thead>
              <tr className="border-b border-contrast/[0.08]">
                {PLANS_AT_A_GLANCE_HEADERS.map((header) => (
                  <th
                    key={header}
                    scope="col"
                    className="px-3 pb-3 align-bottom text-xs font-normal text-muted-foreground first:pl-0"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PLANS_AT_A_GLANCE_ROWS.map(([name, ...cells]) => (
                <tr key={name} className="border-b border-contrast/[0.05]">
                  <th scope="row" className="py-3.5 pr-3 align-top font-medium text-foreground">
                    {name}
                  </th>
                  {cells.map((cell, i) => (
                    <td
                      key={PLANS_AT_A_GLANCE_HEADERS[i + 1]}
                      className="px-3 py-3.5 align-top tabular-nums text-foreground"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
