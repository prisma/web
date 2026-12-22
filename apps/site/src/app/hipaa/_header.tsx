"use client";

import { useScrollThreshold } from "@prisma-docs/ui/hooks/use-scroll-threshold";
import Image from "next/image";
import { PrismButton, PrismButtonOutline } from "@/components/brand/prism-button";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { hero } from "./_content";

// The /hipaa header: the site header's docked-to-floating pill with the
// navigation swapped for the page's own two CTAs — the ad visitor's only ways
// forward are the two asks the page's copy makes. Mirrors the LandingHeader
// pattern used by the `/lp` campaign pages (components/landing/landing-header),
// but carries the HIPAA primary/secondary pair instead of Log in + sign-up.
const SCROLL_THRESHOLD = { enter: 24, exit: 12 };

export function HipaaHeader() {
  const floating = useScrollThreshold(SCROLL_THRESHOLD);

  return (
    <header className="sticky top-0 z-50 h-0 flow-root">
      <div
        className={cn(
          "mx-auto flex items-center justify-between rounded-full border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [transform:translateZ(0)] will-change-[max-width,height,margin,padding]",
          floating
            ? "mt-3 h-14 max-w-[calc(100%-1.5rem)] border-black/[0.06] bg-white/85 px-3 shadow-[0_1px_2px_rgba(21,21,21,0.04),0_8px_24px_-8px_rgba(21,21,21,0.16)] backdrop-blur-md sm:max-w-3xl sm:px-5"
            : "mt-5 h-16 max-w-[96rem] border-transparent bg-white/0 px-6 shadow-[0_1px_2px_rgba(21,21,21,0),0_8px_24px_-8px_rgba(21,21,21,0)] backdrop-blur-none sm:mt-7 sm:h-[4.5rem] sm:px-16",
        )}
      >
        {/* The logo is deliberately not a link: the homepage is a detour from
            the one action this page exists for. */}
        <Image
          src="/logo/full-color.svg"
          alt={siteConfig.name}
          width={110}
          height={28}
          priority
          className="h-6 w-auto sm:h-7"
        />

        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          {/* The outline pair hides on phones so the primary ask stays easy
              to tap; "Read the BAA" is also the hero's secondary CTA one
              screen below. */}
          <PrismButtonOutline
            href={hero.secondaryCta.href}
            size="sm"
            className="max-sm:hidden"
            ctaLocation="hipaa_navbar"
          >
            {hero.secondaryCta.label}
          </PrismButtonOutline>
          {/* `wrapLabel` lets the long branded label wrap to a second line on
              the tightest viewports (320–360px), where the pill otherwise
              overflows the floating-pill header beside the logo. */}
          <PrismButton
            href={hero.primaryCta.href}
            size="sm"
            ctaLocation="hipaa_navbar"
            wrapLabel
            className="min-w-0"
          >
            {hero.primaryCta.label}
          </PrismButton>
        </div>
      </div>
    </header>
  );
}
