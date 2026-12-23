import { SITE_NAV, SITE_PLATFORM, SITE_STACK_LINK } from "@prisma-docs/ui/data/site-nav";
import type { NavLink } from "@/components/chrome/Header";
import { toSiteUrl } from "@/lib/site-url";

/**
 * The homepage's navbar items, in its order, from the data the site
 * header uses (client, 2026-11-25: the nav items should "align
 * perfectly with the home page"). These pages live on the site, not the
 * blog; see toSiteUrl.
 */
export function getNavLinks(): NavLink[] {
  return [
    {
      text: "Platform",
      sub: SITE_PLATFORM.map(({ label, href, description }) => ({
        text: label,
        url: toSiteUrl(href),
        desc: description,
        // The site navbar's own product glyphs, shared so both match.
        glyph: href,
      })),
      footer: { text: SITE_STACK_LINK.label, url: toSiteUrl(SITE_STACK_LINK.href) },
    },
    ...SITE_NAV.map((item) =>
      "items" in item
        ? {
            text: item.label,
            col: 2,
            sub: item.items.map((link) => ({
              text: link.label,
              url: toSiteUrl(link.href),
              glyph: link.href,
              external: "external" in link ? link.external : undefined,
            })),
          }
        : { text: item.label, url: toSiteUrl(item.href) },
    ),
  ];
}
