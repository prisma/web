"use client";

import { UnifiedSearchTrigger } from "@prisma-docs/ui/components/unified-search";
import { useScrollThreshold } from "@prisma-docs/ui/hooks/use-scroll-threshold";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu } from "@/components/icons/forma";
import { PLATFORM_PRODUCT_ICONS, PRODUCT_ICONS } from "@/components/product/icons";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/logo";
import { SiteLink } from "@/components/site-link";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { trackCTA } from "@prisma-docs/ui/lib/analytics";
import { RESOURCE_GLYPHS } from "@prisma-docs/ui/components/site-nav-glyphs";

// A Resources item's glyph, shared with the blog's navbar.
function ResourceGlyph({ href }: { href: string }) {
  const Glyph = RESOURCE_GLYPHS[href];
  return Glyph ? <Glyph aria-hidden className="size-3.5" strokeWidth={1.5} /> : null;
}

// Product glyphs resolve through the canonical shared mapping so the navbar
// never drifts from the product pages (see product/icons.ts).
const PLATFORM_ICONS = Object.fromEntries(
  Object.entries(PLATFORM_PRODUCT_ICONS).map(([href, name]) => [href, PRODUCT_ICONS[name]]),
);

// The nav's menu triggers (Platform, Resources): bare 14px labels like the
// links beside them, darkening on hover and while open.
const NAV_TRIGGER =
  "h-auto bg-transparent p-0 text-sm font-medium text-muted-foreground hover:bg-transparent hover:text-foreground focus:bg-transparent data-[state=open]:bg-transparent data-[state=open]:text-foreground data-[state=open]:hover:bg-transparent data-[state=open]:focus:bg-transparent";

// Float past 24px, dock again below 12px, so trackpad jitter around one
// boundary cannot restart the transition.
const SCROLL_THRESHOLD = { enter: 24, exit: 12 };

// At the very top of the page the navbar sits docked inside the hero wrapper.
// From the first scroll it detaches into a sticky floating pill with its own
// wrapper.
//
// The <header> is sticky with zero height: it takes no space in the flow (the
// hero still tucks underneath it), but any announcement banner above it in the
// layout pushes it down along with the page content, and it docks to the
// viewport top once the banner scrolls away. flow-root keeps the pill's top
// margin from collapsing through the zero-height header, which would push the
// rest of the page down.
export function Header() {
  const [open, setOpen] = useState(false);
  const floating = useScrollThreshold(SCROLL_THRESHOLD);

  return (
    <header className="sticky top-0 z-50 h-0 flow-root">
      {/* one element morphs between two states: docked inside the hero wrapper
          (transparent, wrapper-wide) and the floating pill. Every property is
          transitioned so the change is smooth in both directions. */}
      <div
        className={cn(
          "mx-auto flex items-center justify-between rounded-full border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [transform:translateZ(0)] will-change-[max-width,height,margin,padding]",
          floating
            ? "mt-3 h-14 max-w-[calc(100%-1.5rem)] border-contrast/[0.06] bg-background/85 dark:bg-card/85 px-5 shadow-[0_1px_2px_rgba(21,21,21,0.04),0_8px_24px_-8px_rgba(21,21,21,0.16)] backdrop-blur-md sm:max-w-5xl"
            : "mt-5 h-16 max-w-[96rem] border-transparent bg-background/0 px-10 shadow-[0_1px_2px_rgba(21,21,21,0),0_8px_24px_-8px_rgba(21,21,21,0)] backdrop-blur-none sm:mt-7 sm:h-[4.5rem] sm:px-16 lg:px-12 xl:px-16",
        )}
      >
        <Logo />

        <nav className="hidden lg:flex items-center gap-6">
          <NavigationMenu viewport={false}>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger className={NAV_TRIGGER}>Platform</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[19rem] gap-0.5">
                    {siteConfig.platform.map(({ label, href, description }) => {
                      const Icon = PLATFORM_ICONS[href];
                      return (
                        <li key={href}>
                          <NavigationMenuLink asChild>
                            <Link href={href} className="flex-row items-start gap-3 p-2.5">
                              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-card">
                                {Icon && <Icon className="size-3.5" />}
                              </span>
                              <span className="flex flex-col gap-0.5">
                                <span className="text-sm font-medium text-foreground">{label}</span>
                                <span className="text-xs text-muted-foreground">{description}</span>
                              </span>
                            </Link>
                          </NavigationMenuLink>
                        </li>
                      );
                    })}
                    <li className="mt-1 border-t border-border/70 pt-1">
                      <NavigationMenuLink asChild>
                        <Link
                          href={siteConfig.stack.href}
                          className="group flex-row items-center gap-1.5 p-2.5 text-sm font-medium text-foreground"
                        >
                          {siteConfig.stack.label}
                          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </NavigationMenuLink>
                    </li>
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
          {siteConfig.nav.map((item) =>
            "items" in item ? (
              // The Resources menu: the same entries and glyphs as the blog's
              // (@prisma-docs/ui/data/site-nav), two to a row.
              <NavigationMenu key={item.label} viewport={false}>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className={NAV_TRIGGER}>
                      {item.label}
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[26rem] grid-cols-2 gap-0.5">
                        {item.items.map((link) => (
                          <li key={link.href}>
                            <NavigationMenuLink asChild>
                              <SiteLink
                                href={link.href}
                                className="flex-row items-center gap-3 p-2.5"
                                {...(link.external
                                  ? { target: "_blank", rel: "noopener noreferrer" }
                                  : {})}
                              >
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-card">
                                  <ResourceGlyph href={link.href} />
                                </span>
                                <span className="text-sm font-medium text-foreground">
                                  {link.label}
                                </span>
                              </SiteLink>
                            </NavigationMenuLink>
                          </li>
                        ))}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            ) : (
              <SiteLink
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </SiteLink>
            ),
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <UnifiedSearchTrigger />
          <Button variant="ghost" asChild className="spectrum-ink-text">
            <a
              href="https://console.prisma.io/login"
              onClick={() =>
                trackCTA({
                  cta_text: "Log in",
                  cta_location: "navbar",
                  cta_destination: "https://console.prisma.io/login",
                  section: "website",
                })
              }
            >
              Log in
            </a>
          </Button>
          <Button asChild>
            <a
              href="https://console.prisma.io/sign-up"
              onClick={() =>
                trackCTA({
                  cta_text: "Get Started",
                  cta_location: "navbar",
                  cta_destination: "https://console.prisma.io/sign-up",
                  section: "website",
                })
              }
            >
              Get Started
            </a>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <UnifiedSearchTrigger />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild className="lg:hidden">
              {/* Icon-only, so it needs a name for screen readers. The before:
                  inset grows the tap target from 36px to 44px without moving
                  anything in the header. ::before, not ::after — the ghost
                  variant's spectrum-ink hover sweep owns ::after. */}
              <Button
                variant="ghost"
                size="icon"
                aria-label={open ? "Close menu" : "Open menu"}
                className="before:absolute before:-inset-1 before:content-['']"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[300px] overflow-y-auto"
              aria-describedby={undefined}
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="mt-8 flex flex-col gap-4 px-5 pb-6 text-left">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Platform
                </p>
                {[...siteConfig.platform, siteConfig.stack].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="text-lg font-medium"
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="border-t pt-4 flex flex-col gap-4">
                  {siteConfig.nav.map((item) =>
                    "items" in item ? null : (
                      <SiteLink
                        key={item.href}
                        href={item.href}
                        className="text-lg font-medium"
                        onClick={() => setOpen(false)}
                      >
                        {item.label}
                      </SiteLink>
                    ),
                  )}
                </div>
                {siteConfig.nav.map((item) =>
                  "items" in item ? (
                    <div key={item.label} className="border-t pt-4 flex flex-col gap-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {item.label}
                      </p>
                      {item.items.map((link) => (
                        <SiteLink
                          key={link.href}
                          href={link.href}
                          className="text-lg font-medium"
                          onClick={() => setOpen(false)}
                          {...(link.external
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                        >
                          {link.label}
                        </SiteLink>
                      ))}
                    </div>
                  ) : null,
                )}
                <div className="flex flex-col gap-2 mt-4 pt-4 border-t">
                  <Button variant="outline" asChild>
                    <a
                      href="https://console.prisma.io/login"
                      onClick={() =>
                        trackCTA({
                          cta_text: "Log in",
                          cta_location: "navbar",
                          cta_destination: "https://console.prisma.io/login",
                          section: "website",
                        })
                      }
                    >
                      Log in
                    </a>
                  </Button>
                  <Button asChild>
                    <a
                      href="https://console.prisma.io/sign-up"
                      onClick={() =>
                        trackCTA({
                          cta_text: "Get Started",
                          cta_location: "navbar",
                          cta_destination: "https://console.prisma.io/sign-up",
                          section: "website",
                        })
                      }
                    >
                      Get Started
                    </a>
                  </Button>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
