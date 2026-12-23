import type { ReactNode } from "react";
import { HipaaFooter } from "./_sections";
import { HipaaHeader } from "./_header";

// The /hipaa ad landing page's chrome. The root layout keeps everything that
// measures the visit (consent, GTM, the ChatGPT ads pixel, PostHog, UTM
// persistence) and drops only the site header, banner and footer for this
// route (see lib/landing-routes.ts and components/site-chrome.tsx). This
// layout adds the minimal pair back: a header with the page's two CTAs and a
// footer with the page's legal line.
export default function HipaaLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HipaaHeader />
      {children}
      <HipaaFooter />
    </>
  );
}
