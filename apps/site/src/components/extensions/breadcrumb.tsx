import { Fragment } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type Crumb = { name: string; href?: string };

const LINK = "transition-colors hover:text-foreground";

/**
 * Eclipse's Breadcrumb (eclipse.prisma.io/docs/components/breadcrumb), for
 * the eyebrow of the extension pages' header. Every crumb but the last is a
 * link; the last is the current page.
 */
export function ExtensionsBreadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="m-0 flex list-none flex-wrap items-center gap-1 break-words p-0 text-sm text-muted-foreground sm:gap-1.5">
        {items.map((item, index) => (
          <Fragment key={item.name}>
            {index > 0 ? (
              <li
                aria-hidden
                role="presentation"
                className="inline-flex items-center [&>svg]:size-3.5"
              >
                <ChevronRight aria-hidden />
              </li>
            ) : null}
            <li className="inline-flex items-center gap-1.5">
              {item.href && index < items.length - 1 ? (
                <Link href={item.href} className={LINK}>
                  {item.name}
                </Link>
              ) : (
                <span
                  aria-current={index === items.length - 1 ? "page" : undefined}
                  className="font-normal text-foreground"
                >
                  {item.name}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
