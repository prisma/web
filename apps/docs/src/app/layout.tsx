import { preload } from "react-dom";
import "@prisma-docs/ui/search.css";
import { Provider } from "@/components/provider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@prisma-docs/ui/lib/cn";
import {
  AGENT_RETRIEVAL_NOTE_LEAD,
  AGENT_RETRIEVAL_NOTE_REST,
  AGENT_RETRIEVAL_REQUEST,
} from "@/lib/agent-retrieval";
import { getBaseUrl } from "@/lib/urls";
import "./global.css";
import localFont from "next/font/local";
import { DM_Mono, DM_Sans } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Script from "next/script";
import { FontAwesomeScript as EclipseFA } from "@prisma/eclipse";
import { GoogleTagManager } from "@prisma-docs/ui/components/google-tag-manager";
import { OpenAiPixel } from "@prisma-docs/ui/components/openai-pixel";
import { FreebuffPixel } from "@prisma-docs/ui/components/freebuff-pixel";
import { PromptwatchScript } from "@prisma-docs/ui/components/promptwatch-script";
import { Banner } from "fumadocs-ui/components/banner";
import { ArrowRightIcon } from "lucide-react";

// Inter's shared Unicode-ranged CSS keeps one composite family, including
// non-Latin text, without preloading two full font files.
// Sora replaces Mona Sans VF as the display face. next/font/local has no
// per-source `unicode-range`, so only the latin subset is preloaded here; the
// latin-ext subset is served by the plain "Sora" @font-face in the package's
// fonts.css, which sits directly behind this variable in the family stack.
const sora = localFont({
  src: "../../../../packages/eclipse/src/static/fonts/SoraVF-latin.woff2",
  weight: "100 800",
  style: "normal",
  variable: "--font-sora",
  display: "swap",
});

// Code face — unchanged by the rebrand.
const monaSansMono = localFont({
  src: "../../../../packages/eclipse/src/static/fonts/MonaSansMonoVF.woff2",
  variable: "--font-mona-mono",
  display: "swap",
  weight: "200 900",
});

// Eclipse's text and code faces, used by the sidebar only (global.css,
// "Sidebar — Eclipse navigation"). The page keeps Inter and Mona Sans Mono.
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-sans",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: {
    default: "Prisma Documentation",
    template: "%s | Prisma Documentation",
  },
  description:
    "Documentation for Prisma ORM, Prisma Postgres, Prisma Accelerate, and the Prisma ecosystem. Build type-safe database applications with ease.",
};

export default function Layout({ children }: { children: ReactNode }) {
  // Preload the same URL as the Unicode-ranged CSS face, without a second
  // Next font family or duplicate binary. Body text must not swap line wraps.
  preload(
    new URL(
      "../../../../packages/eclipse/src/static/fonts/subsets/InterVariable-latin.woff2",
      import.meta.url,
    ).href,
    { as: "font", type: "font/woff2", crossOrigin: "anonymous", fetchPriority: "high" },
  );
  return (
    <html
      lang="en"
      className={`${sora.variable} ${monaSansMono.variable} ${dmSans.variable} ${dmMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // Docs is a section of prisma.io, not a site of its own. Declaring
            // a second WebSite here gave Google a competing candidate for the
            // site name, so this points at the canonical one in apps/site
            // instead. (The SearchAction it used to carry drove the sitelinks
            // search box, which Google retired.)
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              name: "Prisma Documentation",
              url: "https://www.prisma.io/docs",
              // @ids must match the nodes apps/site emits verbatim, which build
              // off an origin with no trailing slash.
              isPartOf: { "@id": "https://www.prisma.io#website" },
              publisher: { "@id": "https://www.prisma.io#organization" },
            }),
          }}
        />
        {/* CookieYes CMP — declared first so its consent hooks are in place
            before any other consent-gated script can execute */}
        <Script
          id="cookieyes"
          src="https://cdn-cookieyes.com/client_data/96980f76df67ad5235fc3f0d/script.js"
          strategy="afterInteractive"
        />
        {/* Google Tag Manager — consent-gated; activates only after CookieYes analytics consent */}
        <GoogleTagManager section="docs" />
        {/* ChatGPT ads pixel, consent-gated on the CookieYes advertisement category */}
        <OpenAiPixel />
        {/* Freebuff ads pixel: queue stub always, tag only with advertisement consent */}
        <FreebuffPixel />
        {/* Promptwatch visitor analytics — cookieless, loaded without a consent gate */}
        <PromptwatchScript />
        {/* FontAwesome — icons are non-critical; explicit strategy avoids
            Next.js silently defaulting to afterInteractive without a source hint */}
        <Script
          src={EclipseFA}
          crossOrigin="anonymous"
          data-auto-add-css="false"
          strategy="afterInteractive"
        />
      </head>
      <body className="flex flex-col min-h-screen">
        {/* Hidden llms.txt directive for AI agents. It must be the FIRST child
            of <body>: agent-readiness audits (afdocs "llms-txt-directive-html")
            measure the directive's byte position within the body and flag it as
            "buried" when it sits past 50% — which happens if it renders inside
            the page content, after the sidebar markup. data-markdown-ignore
            keeps it out of the HTML/markdown parity comparison; aria-hidden and
            tabIndex={-1} keep it away from screen readers and the tab order
            (audits read the raw HTML, not the accessibility tree).
            The last sentence advertises the retrieval endpoint (see
            lib/agent-retrieval.ts). It is text, not a link, so crawlers do not
            follow it, and React escapes the <question> placeholder, which
            would otherwise parse as an element and vanish. data-nosnippet
            keeps the note out of search-result snippets. */}
        <div
          data-markdown-ignore
          data-nosnippet
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
          }}
        >
          For the complete Prisma documentation index optimized for AI agents, see{" "}
          <a href="https://www.prisma.io/docs/llms.txt" tabIndex={-1}>
            https://www.prisma.io/docs/llms.txt
          </a>
          {". A markdown version of every docs page is available by appending "}
          <code>.md</code> to its URL. {AGENT_RETRIEVAL_NOTE_LEAD}{" "}
          <code>{AGENT_RETRIEVAL_REQUEST}</code>
          {AGENT_RETRIEVAL_NOTE_REST}
        </div>
        {/* Skip link: the first tab stop, hidden until focused, so keyboard
            readers can jump past the banner, header and sidebar (about 37
            stops) straight to the page. After the llms.txt directive, which
            must stay the first child of <body>. */}
        <a
          href="#nd-page"
          data-markdown-ignore
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:rounded-full focus:bg-fd-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-fd-background focus:outline-none focus:ring-2 focus:ring-fd-foreground/40"
        >
          Skip to content
        </a>
        <Banner
          id="prisma-8-docs"
          height="3.25rem"
          className="prisma-next-banner text-fd-foreground"
        >
          <div className="prisma-next-banner-content flex w-full items-center justify-center gap-2 pr-8 text-xs sm:text-sm">
            <span className="font-semibold">Prisma ORM 8 is here.</span>
            <span className="hidden text-fd-muted-foreground sm:inline">
              The docs now default to Prisma ORM 8. Prisma ORM 7 docs stay at /orm/v7.
            </span>
            <Link
              href="/getting-started"
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "prisma-next-banner-cta h-7 shrink-0 whitespace-nowrap px-2 py-1 text-xs",
              )}
            >
              Read the docs
              <ArrowRightIcon className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Banner>
        <Provider>{children}</Provider>
        {/* Tolt affiliate tracking — type="text/plain" + data-cookieyes mirrors
            the consent-gate pattern used in the site app; stays inert until
            CookieYes activates it after analytics consent */}
        <script
          async
          type="text/plain"
          src="https://cdn.tolt.io/tolt.js"
          data-tolt="fda67739-7ed0-42d2-b716-6da0edbec191"
          data-cookieyes="cookieyes-analytics"
          data-cookieyes-category="analytics"
        />
      </body>
    </html>
  );
}
