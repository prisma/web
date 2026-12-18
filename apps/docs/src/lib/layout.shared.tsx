import { DocsHomeLink } from "@/components/layout/docs-home-link";
import { NavBreadcrumb } from "@/components/layout/nav-breadcrumb";
import type { LinkItemType } from "@/components/layout/link-item";
import type { BaseLayoutProps } from "@/components/layout/shared";
import Image from "next/image";
import logoLight from "../../public/logo/full-color.svg";
import logoDark from "../../public/logo/full-color-white.svg";
import logoMark from "../../public/logo/mark.svg";
import { DiscordIcon } from "@/components/icons/discord";
import Link from "next/link";
import { PrismaLogoMenu } from "@prisma-docs/ui/components/prisma-logo-menu";

// The full-colour lockup (prism mark + wordmark) from the redesign. Two files
// rather than one recoloured file: the wordmark is solid black in the light
// asset and solid white in the dark one, while the prism mark keeps its own
// cyan/yellow/red in both.
// The link that wraps this lockup names itself (aria-label + a visually hidden
// text node), so the two images are decorative here: one of the pair is always
// hidden by CSS, and announcing "Prisma" twice inside one link helps nobody.
//
// The mark on its own needs no dark sibling: it is the same cyan/yellow/red in
// either theme. Copied from the brand kit
// (apps/site/public/brand-kit/logo-mark/logo-mark.svg).
export const logo = (
  <>
    <Image alt="Prisma" src={logoLight} aria-hidden className="h-7 w-auto shrink-0 dark:hidden" />
    <Image
      alt="Prisma"
      src={logoDark}
      aria-hidden
      className="hidden h-7 w-auto shrink-0 dark:block"
    />
  </>
);

// Section navigation lives in the sidebar (src/lib/sidebar-sections.tsx +
// SidebarNav); the navbar only carries external links and buttons.
export const links: LinkItemType[] = [
  {
    type: "icon",
    label: "Join Discord",
    icon: <DiscordIcon />,
    text: "Discord",
    url: "https://pris.ly/discord?utm_source=docs&utm_medium=navbar",
  },
];

export const docsLinks: LinkItemType[] = [];

export const authLinks: LinkItemType[] = [
  // Log in is a plain text link; Sign up is the one primary CTA. No hardcoded
  // UTM parameters: they would override the visitor's own, which useUtmHref
  // propagates onto these links instead.
  {
    type: "button",
    text: "Log in",
    url: "https://console.prisma.io/login",
    active: "none",
    on: "nav",
    secondary: true,
  },
  // Below `lg` the desktop bar has no room for a second pill: it would squeeze
  // the section crumb ("Query Insights", "Local Development") into an ellipsis.
  // There the bar keeps Log in only; the mobile drawer lists both buttons. From
  // `lg` up the longest crumbs still clip below 1054px.
  {
    type: "button",
    text: "Sign up",
    url: "https://console.prisma.io/sign-up",
    active: "none",
    on: "nav",
    navbarClassName: "max-lg:hidden",
  },
];

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          {/* The wordmark is what gives way when the navbar runs out of room:
              below `lg` the lockup swaps for the square mark, which costs ~28px
              instead of ~110px, so the crumb keeps `docs / <section>` at every
              width instead of truncating the section name. `lg:contents` so the
              two lockup files still lay out as direct children of the link,
              and `shrink-0` so a full bar clips the crumb instead of squashing
              the logo out of proportion. An image-only anchor reads as an
              empty link to crawlers, so the link carries both an aria-label
              (for assistive tech) and a visually hidden text node (for
              text-only crawlers). */}
          {/* Right-clicking the logo opens the shared brand menu (the same one
              the site and blog headers use). */}
          <PrismaLogoMenu section="docs">
            <Link
              href="https://www.prisma.io"
              aria-label="Prisma home"
              className="mb-0 shrink-0 hover:mb-1 transition-[margin] duration-300 motion-reduce:transition-none"
            >
              <span className="max-lg:hidden lg:contents">{logo}</span>
              <Image
                alt="Prisma"
                src={logoMark}
                aria-hidden
                className="h-7 w-auto shrink-0 lg:hidden"
              />
              <span className="sr-only">Prisma home</span>
            </Link>
          </PrismaLogoMenu>
          {/* A light, faint slash: it separates the two halves of the lockup
              without drawing the eye. */}
          <span className="font-light text-fd-foreground/30" aria-hidden="true">
            /
          </span>
          {/* The visible wordmark stays "docs"; the hidden text makes the
              anchor specific rather than one more generic "docs" link. */}
          <DocsHomeLink aria-label="Prisma documentation home">
            {/* The shared sub-brand lockup (handbook, eclipse): monospace, in the
                wordmark's own black / white at medium weight so the two read
                as one mark rather than a grey label beside it. */}
            <span className="block translate-y-px font-mono text-lg font-medium text-black dark:text-white">
              docs
            </span>
            <span className="sr-only">Prisma documentation home</span>
          </DocsHomeLink>
          {/* The section the reader is in: `Prisma / docs / ORM`. */}
          <NavBreadcrumb />
        </>
      ),
      transparentMode: "none",
    },
    githubUrl: "https://pris.ly/github?utm_source=docs&utm_medium=navbar",
  };
}
