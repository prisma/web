"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useScrollThreshold } from "@prisma-docs/ui/hooks/use-scroll-threshold";
import { trackCTA } from "@prisma-docs/ui/lib/analytics";
import { PrismButton } from "@/components/brand/prism-button";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { CONSOLE_SIGNUP_URL, landingCtaLabel } from "./content";

const LOGIN_URL = "https://console.prisma.io/login";

// The landing pages' header: the site header (components/header.tsx) with the
// navigation removed. Like it, it stays docked and full-width at every scroll
// position: transparent at the top, then the page surface and a 1px hairline
// once the page scrolls, with no change in size or position. A visitor from an
// ad gets two ways forward, the sign-up CTA (from md up) and, for someone who
// already has an account, a login link. The logo is deliberately not a link:
// the homepage is a detour from the one action this page exists for.
export function LandingHeader() {
  const scrolled = useScrollThreshold(1);
  const ctaLabel = landingCtaLabel(usePathname());

  return (
    <header className="sticky top-0 z-50 h-0">
      <div
        className={cn(
          "border-b pt-5 transition-[background-color,border-color,backdrop-filter] duration-300 ease-out motion-reduce:transition-none sm:pt-7",
          scrolled
            ? "border-border bg-white/90 backdrop-blur-md"
            : "border-transparent bg-white/0 backdrop-blur-none",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between px-6 sm:h-[4.5rem] sm:px-16">
          <Image
            src="/logo/full-color.svg"
            alt={siteConfig.name}
            width={110}
            height={28}
            priority
            className="h-6 w-auto sm:h-7"
          />
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href={LOGIN_URL}
              className="spectrum-ink-text rounded-full px-3 py-2 text-sm font-semibold text-foreground"
              onClick={() =>
                trackCTA({
                  cta_text: "Log in",
                  cta_location: "lp_navbar",
                  cta_destination: LOGIN_URL,
                  section: "website",
                })
              }
            >
              Log in
            </a>
            {/* Hidden on phones: there the hero CTA is on the first screen and
              the sticky bar (landing-sticky-cta.tsx) takes over once it
              scrolls away, so a third copy in the header is only noise. */}
            <PrismButton
              href={CONSOLE_SIGNUP_URL}
              ctaLocation="lp_navbar"
              className="max-md:hidden"
            >
              {ctaLabel}
            </PrismButton>
          </div>
        </div>
      </div>
    </header>
  );
}
