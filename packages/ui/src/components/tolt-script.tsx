"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getAnalyticsConsentStatus, onConsentChange } from "../lib/consent";
import { loadToltScript, rememberToltReferral } from "../lib/tolt";

/**
 * Tolt affiliate tracking: inserts tolt.js once CookieYes analytics consent is
 * granted (stored or given live). The `via` code of each route is remembered
 * in memory so a grant given after client-side navigation still records the
 * referral (see `lib/tolt`). A visitor without analytics consent loads nothing.
 */
export function ToltScript() {
  const pathname = usePathname();

  useEffect(() => {
    rememberToltReferral(window.location.search);
  }, [pathname]);

  useEffect(() => {
    const sync = (status: ReturnType<typeof getAnalyticsConsentStatus>) => {
      if (status === "granted") loadToltScript();
    };
    sync(getAnalyticsConsentStatus());
    return onConsentChange("analytics", sync);
  }, []);

  return null;
}
