import Link from "next/link";
import {
  CATEGORY_LABEL,
  isFilterCategory,
  sortCategories,
  type ChangelogCategory,
} from "@/lib/changelog-meta";
import { cn } from "@/lib/utils";

// The product areas of a changelog release as small outline pills: a hairline
// border and no fill, so they sit quietly on both the white list and the cool
// grey header band. No dots or colours: the products are labels, not a legend
// (and MAK-281 drops the dots from eyebrow labels). Always in PRODUCT_ORDER.
//
// With `linked`, each product with a filter opens the changelog filtered to
// it (/changelog?product=...). On the index, `onSelect` applies the filter in
// place instead; the href stays, so a modified click opens a new tab and the
// link works without JavaScript.
export function ChangelogProductPills({
  categories,
  className,
  linked = false,
  onSelect,
}: {
  categories: ChangelogCategory[];
  className?: string;
  linked?: boolean;
  onSelect?: (id: ChangelogCategory) => void;
}) {
  const pill = "rounded-full border border-border px-2.5 py-0.5 text-xs font-medium leading-5";

  return (
    <ul aria-label="Products" className={cn("flex flex-wrap gap-1.5", className)}>
      {sortCategories(categories).map((id) => (
        <li key={id} className="flex">
          {linked && isFilterCategory(id) ? (
            <Link
              href={`/changelog?product=${id}`}
              aria-label={`${CATEGORY_LABEL[id]} releases`}
              onClick={
                onSelect &&
                ((event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  onSelect(id);
                })
              }
              className={cn(
                pill,
                "text-muted-foreground outline-none transition-colors hover:border-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
              )}
            >
              {CATEGORY_LABEL[id]}
            </Link>
          ) : (
            <span className={cn(pill, "text-muted-foreground")}>{CATEGORY_LABEL[id]}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
