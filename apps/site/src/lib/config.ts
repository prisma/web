import { SITE_FOOTER_LINKS, SITE_SOCIAL_LINKS } from "@prisma-docs/ui/data/site-footer";
import { SITE_NAV, SITE_PLATFORM, SITE_STACK_LINK } from "@prisma-docs/ui/data/site-nav";

export const siteConfig = {
  name: "Prisma",
  description:
    "Prisma makes Prisma ORM, Prisma Postgres and Prisma Compute: a type-safe ORM for TypeScript, managed Postgres, and hosting for TypeScript apps next to their database in one project.",
  url: "https://www.prisma.io",
  ogImage: "/og.png",
  // The hero proof line, shared by the homepage and /contact so the numbers
  // can't drift apart. The first entry is rendered as "Trusted by <stat>
  // <label>". The homepage and /contact heroes swap the stars entry for the
  // live count (lib/github-stars.ts); the stat here is the floor that the
  // synchronous renderings (/compute's trust line, the .md renditions) use and
  // that the heroes fall back to when GitHub can't be reached.
  proof: [
    { id: "developers", stat: "500,000+", label: "developers" },
    { id: "github-stars", stat: "47,800+", label: "GitHub stars" },
  ],
  // Routes per design-ref/sitemap.md (Phase 1). The header's links live in
  // the shared UI package so the blog's navbar uses the same ones
  // (@prisma-docs/ui/data/site-nav).
  platform: SITE_PLATFORM,
  stack: SITE_STACK_LINK,
  nav: SITE_NAV,
  // The footer's links live in the shared UI package so the blog's footer
  // uses the same ones (@prisma-docs/ui/data/site-footer).
  footer: SITE_FOOTER_LINKS,
  social: SITE_SOCIAL_LINKS,
};
