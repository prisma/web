"use client";

// Blog chrome, modelled on apps/site-redesign/src/components/header.tsx.
//
// Same idiom: one element that morphs between two states — docked at the page's
// content width, and a floating pill from the first scroll — with every
// property transitioned over 500ms on cubic-bezier(0.22,1,0.36,1) so the change
// is smooth in both directions, and `motion-reduce:transition-none` throughout.
//
// Adapted for the blog: CF hardcodes light-only values (`bg-white/85`,
// `border-black/[0.06]`); here those are eclipse tokens
// (`bg-background-default-075`, `border-stroke-neutral`) so dark mode works,
// with the drop shadow duplicated under `dark:` because a black-on-black shadow
// reads as nothing. Destinations are the blog's real ones (Products, Pricing,
// Resources, Docs, Blog + the console CTA pair), passed in from
// navigation-wrapper so UTM propagation is unchanged.
import { Button } from "@prisma/eclipse";
import { useSearchContext } from "@fumadocs/base-ui/contexts/search";
import { PrismaLogoMenu } from "@prisma-docs/ui/components/prisma-logo-menu";
import { useScrollThreshold } from "@prisma-docs/ui/hooks/use-scroll-threshold";
import { cn } from "@prisma-docs/ui/lib/cn";
import { ArrowRight, Menu, Search } from "lucide-react";
import { preloadSearch } from "@/components/search";
import { getSiteOrigin } from "@/lib/site-url";
import { useState } from "react";
import {
  PLATFORM_GLYPHS,
  RESOURCE_GLYPHS,
  type NavGlyph,
} from "@prisma-docs/ui/components/site-nav-glyphs";
import { Logo } from "./logo";
import {
  NavMenu,
  NavMenuContent,
  NavMenuItem,
  NavMenuLink,
  NavMenuList,
  NavMenuTopLink,
  NavMenuTrigger,
} from "./nav-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./sheet";

export interface NavSubLink {
  text: string;
  url: string;
  external?: boolean;
  /** A FontAwesome class list. */
  icon?: string;
  /**
   * The route whose shared SVG glyph to draw instead of `icon`
   * (@prisma-docs/ui/components/site-nav-glyphs). A key rather than the
   * component itself, because the nav data comes from a server component.
   */
  glyph?: string;
  desc?: string;
}

export interface NavLink {
  text: string;
  url?: string;
  external?: boolean;
  icon?: string;
  desc?: string;
  col?: number;
  sub?: NavSubLink[];
  /** A last row under the menu's items, after a hairline (the site's "Explore the stack"). */
  footer?: { text: string; url: string };
}

interface HeaderProps {
  links: NavLink[];
  logoHref: string;
  loginHref: string;
  signupHref: string;
}

function externalProps(external?: boolean) {
  return external ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

// Each menu item's glyph in a small box, styled like the site header's
// (apps/site/src/components/header.tsx): a hairline square on the card
// colour with the glyph in ink. Glyphs come from the shared
// @prisma-docs/ui/components/site-nav-glyphs, the same ones the site's navbar
// draws (client, 2026-11-25).
function SubLinkGlyph({ icon, glyph }: { icon?: string; glyph?: string }) {
  const Glyph = glyph
    ? ((PLATFORM_GLYPHS as Record<string, NavGlyph | undefined>)[glyph] ?? RESOURCE_GLYPHS[glyph])
    : undefined;
  return (
    <span className="border-stroke-neutral bg-fd-card text-foreground-neutral mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border">
      {Glyph ? (
        <Glyph aria-hidden className="size-3.5" strokeWidth={1.5} />
      ) : icon ? (
        <i aria-hidden className={cn(icon, "text-xs")} />
      ) : null}
    </span>
  );
}

function SearchButton({ className }: { className?: string }) {
  const { setOpenSearch } = useSearchContext();

  return (
    <button
      type="button"
      aria-label="Search Prisma"
      onPointerEnter={preloadSearch}
      onPointerDown={preloadSearch}
      onFocus={preloadSearch}
      onClick={() => setOpenSearch(true)}
      className={cn(
        // 44px with an 18px icon, the site header's search trigger.
        "quiet-hover rounded-circle flex size-11 cursor-pointer items-center justify-center outline-none",
        " focus-visible:bg-fd-foreground/[0.06]",
        "motion-reduce:transition-none",
        className,
      )}
    >
      <Search className="size-[18px]" aria-hidden />
    </button>
  );
}

// Float past 24px, dock again below 12px, so trackpad jitter around one
// boundary cannot restart the transition.
const SCROLL_THRESHOLD = { enter: 24, exit: 12 };

export function Header({ links, logoHref, loginHref, signupHref }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const floating = useScrollThreshold(SCROLL_THRESHOLD);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        {/* one element morphs between two states: docked at the site content
            width (transparent, no shadow) and the floating pill. Every property
            is transitioned so the change is smooth in both directions. Both
            states use the site header's exact spacing (apps/site/src/
            components/header.tsx: 28px down, 96rem wide, 64px gutters docked;
            a 5xl pill with 20px padding floating), so the bar sits in the same
            place when you move between the site and the blog. */}
        <div
          className={cn(
            "mx-auto flex items-center justify-between gap-3 rounded-full border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [transform:translateZ(0)] will-change-[max-width,height,margin,padding]",
            floating
              ? "border-stroke-neutral bg-background-default-075 mt-3 h-14 max-w-[calc(100%-1.5rem)] px-5 shadow-[0_1px_2px_rgba(21,21,21,0.04),0_8px_24px_-8px_rgba(21,21,21,0.16)] backdrop-blur-md sm:max-w-5xl dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_24px_-8px_rgba(0,0,0,0.8)]"
              : "bg-background-default/0 mt-5 h-16 max-w-[96rem] border-transparent px-10 shadow-[0_1px_2px_rgba(21,21,21,0),0_8px_24px_-8px_rgba(21,21,21,0)] backdrop-blur-none sm:mt-7 sm:h-[4.5rem] sm:px-16 lg:px-12 xl:px-16 dark:shadow-[0_1px_2px_rgba(0,0,0,0),0_8px_24px_-8px_rgba(0,0,0,0)]",
          )}
        >
          {/* Right-clicking the logo opens the shared brand menu (the same one
              the site and docs headers use). */}
          <PrismaLogoMenu section="blog" siteUrl={getSiteOrigin()}>
            <Logo href={logoHref} />
          </PrismaLogoMenu>

          {/* Spaced like the site header's nav (client, 2026-11-25: the items
              should "align perfectly with the home page"): unpadded 14px
              labels 24px apart, so each word lands where it does there. */}
          <NavMenu className="hidden lg:flex">
            <NavMenuList className="gap-6">
              {links.map((link) =>
                link.sub?.length ? (
                  <NavMenuItem key={link.text}>
                    <NavMenuTrigger className="h-auto px-0">{link.text}</NavMenuTrigger>
                    <NavMenuContent>
                      <ul
                        className={cn(
                          "grid gap-0.5",
                          link.col === 2 ? "w-[26rem] grid-cols-2" : "w-[19rem]",
                        )}
                      >
                        {link.sub.map((item) => (
                          <li key={item.url}>
                            <NavMenuLink
                              href={item.url}
                              className={item.desc ? undefined : "items-center"}
                              {...externalProps(item.external)}
                            >
                              <SubLinkGlyph icon={item.icon} glyph={item.glyph} />
                              <span className="flex flex-col gap-0.5">
                                <span className="text-foreground-neutral text-sm font-medium">
                                  {item.text}
                                </span>
                                {item.desc ? (
                                  <span className="text-foreground-neutral-weak text-xs leading-snug">
                                    {item.desc}
                                  </span>
                                ) : null}
                              </span>
                            </NavMenuLink>
                          </li>
                        ))}
                        {link.footer ? (
                          <li className="border-stroke-neutral mt-1 border-t pt-1">
                            <NavMenuLink
                              href={link.footer.url}
                              className="group/footer items-center gap-1.5 text-sm font-medium text-foreground-neutral"
                            >
                              {link.footer.text}
                              <ArrowRight
                                aria-hidden
                                className="size-3.5 transition-transform group-hover/footer:translate-x-0.5 motion-reduce:transition-none"
                              />
                            </NavMenuLink>
                          </li>
                        ) : null}
                      </ul>
                    </NavMenuContent>
                  </NavMenuItem>
                ) : (
                  <NavMenuItem key={link.text}>
                    <NavMenuTopLink
                      href={link.url}
                      className="h-auto px-0"
                      {...externalProps(link.external)}
                    >
                      {link.text}
                    </NavMenuTopLink>
                  </NavMenuItem>
                ),
              )}
            </NavMenuList>
          </NavMenu>

          {/* Sized like the site header (apps/site/src/components/header.tsx,
              client 2026-11-25): 36px pills with 16px padding and 14px
              semibold labels, 12px apart. No theme control here, so search
              sits exactly where it does on the homepage (client,
              2026-11-25); the theme switch lives in the footer. */}
          <div className="hidden items-center gap-3 lg:flex">
            <SearchButton />
            <a
              href={loginHref}
              className="spectrum-ink-text text-foreground-neutral inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap no-underline"
            >
              Log in
            </a>
            <a
              href={signupHref}
              className="bg-background-neutral-reverse-strong text-foreground-neutral-reverse inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap no-underline transition-transform duration-150 ease-out hover:scale-[1.04] motion-reduce:transition-none motion-reduce:hover:scale-100"
            >
              Get Started
            </a>
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <SearchButton />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                aria-label="Open menu"
                className="text-foreground-neutral-weak hover:text-foreground-neutral hover:bg-background-neutral rounded-circle flex size-8 cursor-pointer items-center justify-center transition-colors duration-300 outline-none focus-visible:bg-fd-foreground/[0.06] motion-reduce:transition-none"
              >
                <Menu className="size-5" aria-hidden />
              </SheetTrigger>
              <SheetContent>
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <nav className="flex flex-col gap-6 px-5 pt-16 pb-8 text-left">
                  {links.map((link) =>
                    link.sub?.length ? (
                      <div key={link.text} className="flex flex-col gap-3">
                        <p className="text-foreground-neutral-weaker dark:text-foreground-neutral-weak text-xs font-semibold tracking-wide uppercase">
                          {link.text}
                        </p>
                        {link.sub.map((item) => (
                          <a
                            key={item.url}
                            href={item.url}
                            onClick={() => setOpen(false)}
                            className="text-foreground-neutral text-base font-medium no-underline"
                            {...externalProps(item.external)}
                          >
                            {item.text}
                          </a>
                        ))}
                        {link.footer ? (
                          <a
                            href={link.footer.url}
                            onClick={() => setOpen(false)}
                            className="text-foreground-neutral text-base font-medium no-underline"
                          >
                            {link.footer.text}
                          </a>
                        ) : null}
                      </div>
                    ) : null,
                  )}

                  <div className="border-stroke-neutral flex flex-col gap-3 border-t pt-6">
                    {links.map((link) =>
                      link.sub?.length ? null : (
                        <a
                          key={link.text}
                          href={link.url}
                          onClick={() => setOpen(false)}
                          className="text-foreground-neutral text-base font-medium no-underline"
                          {...externalProps(link.external)}
                        >
                          {link.text}
                        </a>
                      ),
                    )}
                  </div>

                  <div className="border-stroke-neutral flex flex-col gap-2 border-t pt-6">
                    <Button asChild variant="default">
                      <a href={loginHref}>Log in</a>
                    </Button>
                    <Button asChild variant="ink">
                      <a href={signupHref}>Get Started</a>
                    </Button>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* The header is fixed, so it contributes no height. This spacer stands in
          for its docked footprint (margin + bar) and keeps every page's first
          element clear of it. */}
      <div aria-hidden className="h-20 sm:h-24" />
    </>
  );
}
