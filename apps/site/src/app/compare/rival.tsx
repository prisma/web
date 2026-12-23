import Link from "next/link";
import { TESTIMONIALS } from "@/components/sections/testimonials-data";
import { GREGORY_SOCIALS, type ComparisonAuthor } from "./byline";
import type { ProofItem } from "./proof-cards";
import { QUIET_LINK } from "./table-styles";

/**
 * Shared pieces for the pages that compare two other Postgres providers
 * (`/compare/<a>-vs-<b>`) and add Prisma Postgres as a third column. Each
 * page keeps its literal headings in its own `_sections.tsx`; only styles,
 * sources, proof quotes and the facts builder live here.
 */

/** The blog's author page and photo; `/blog` is rewritten to the blog app. */
export const RIVAL_AUTHOR: ComparisonAuthor = {
  name: "Gregory Boch",
  path: "/blog/author/gregory-boch",
  image: "/blog/authors/gregory-boch.png",
  socials: GREGORY_SOCIALS,
};

export const RIVAL_INLINE =
  "font-medium text-foreground underline underline-offset-4 decoration-contrast/35 transition-colors hover:decoration-contrast/60";

/** Same rhythm as the two-product pages: 56px between sections, 20px under every h2. */
export const RIVAL_BODY =
  "flex flex-col gap-14 [&_:is(h2,h3)]:my-0 [&_:is(h2,h3)]:text-primary [&_:is(p,ul,ol,li,table,figure,img)]:my-0 [&_:is(p,li)]:text-base [&_:is(p,li)]:leading-7 [&_:is(p,li)]:text-foreground [&_code]:box-decoration-clone [&_code]:rounded [&_code]:border-0 [&_code]:bg-contrast/[0.045] [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.875em] [&_code]:font-[family-name:var(--font-code)] [&_code]:font-medium [&_code]:text-primary [&_code]:before:content-none [&_code]:after:content-none [&_table_code]:text-[13px] [&_blockquote]:my-0 [&_blockquote]:border-0 [&_blockquote]:pl-0 [&_blockquote]:font-normal [&_blockquote]:not-italic [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none";
export const RIVAL_SECTION = "flex flex-col gap-5";
export const RIVAL_LIST = "list-disc space-y-2 pl-5 marker:text-contrast/25";
export const RIVAL_STEPS = "list-decimal space-y-2 pl-5 marker:text-muted-foreground";
export const RIVAL_LABEL = "font-heading text-lg leading-snug font-medium";

const LOGOS: Record<string, { src: string; width: number }> = {
  Bucket: { src: "/logos/customers/bucket.png", width: 108 },
  "Cal.com": { src: "/logos/companies/cal.svg", width: 96 },
};

/** The same two Prisma Postgres quotes the two-product Postgres pages use. */
export const RIVAL_PROOF: readonly ProofItem[] = TESTIMONIALS.filter(
  (item) => item.name === "Ron Cohen" || item.name === "Omar López",
).map((item) => ({
  name: item.name,
  role: item.role,
  company: item.company,
  quote: item.quote,
  logo: LOGOS[item.company],
}));

export type SourceGroup = {
  product: string;
  links: readonly { label: string; href: string }[];
};

function SourceLink({ href, children }: { href: string; children: string }) {
  return href.startsWith("/") ? (
    <Link href={href} className={`${QUIET_LINK} inline-block py-1.5`}>
      {children}
    </Link>
  ) : (
    <a href={href} className={`${QUIET_LINK} inline-block py-1.5`}>
      {children}
    </a>
  );
}

/** Sources footnote: one group per product, every competitor page checked on `checked`. */
export function rivalSources(checked: string, groups: readonly SourceGroup[]) {
  return (
    <section
      key="sources"
      id="sources"
      aria-labelledby="sources-heading"
      className="mt-14 scroll-mt-28"
    >
      <h2 id="sources-heading" className="font-heading text-[1.375rem] leading-[1.3] font-medium">
        Sources
      </h2>
      <p className="mt-5 max-w-[32rem] text-sm leading-6 text-muted-foreground">
        Every competitor figure on this page comes from these pages, checked {checked}.
      </p>
      <div className="mt-5 grid gap-6 sm:grid-cols-3">
        {groups.map((group) => (
          <div key={group.product}>
            <h3 className="text-sm font-medium">{group.product}</h3>
            <ul className="mt-2 space-y-0 text-sm leading-6 text-muted-foreground">
              {group.links.map((link) => (
                <li key={link.href}>
                  <SourceLink href={link.href}>{link.label}</SourceLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export type FactValue = {
  value: string | null;
  source: string;
  dateChecked: string;
};

type SourcedRow<K extends string> = { sources: Record<K, string> } & Record<K, string>;

/**
 * Machine-readable cells for `/compare/<a>-vs-<b>.json`: every value carries
 * the page it came from and the date it was checked.
 */
export function rivalFacts<K extends string, F extends SourcedRow<K> & { feature: string }>({
  path,
  dateChecked,
  keys,
  tools,
  features,
  pricing,
}: {
  path: string;
  dateChecked: string;
  keys: readonly K[];
  tools: Record<K, unknown>;
  features: readonly F[];
  pricing: readonly (SourcedRow<K> & { label: string })[];
}) {
  const cells = (row: SourcedRow<K>) => {
    const out = {} as Record<K, FactValue>;
    for (const key of keys) {
      out[key] = { value: row[key], source: row.sources[key], dateChecked };
    }
    return out;
  };
  return {
    path,
    dateChecked,
    tools,
    features: features.map((row) => ({ feature: row.feature, ...cells(row) })),
    pricing: pricing.map((row) => ({ label: row.label, ...cells(row) })),
  };
}
