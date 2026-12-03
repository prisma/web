"use client";

import { onConsentChange } from "@prisma-docs/ui/lib/consent";
import posthog from "posthog-js";
import { useEffect } from "react";
import { FLAG_KEY, shouldReportExposure, type Variant } from "@/lib/homepage-experiment";

/** One exposure per page load, however often the homepage remounts. */
let reported = false;

/**
 * Tells PostHog which homepage this visitor got (see lib/homepage-experiment.ts).
 *
 * - `$feature_flag_called` is the exposure event PostHog experiments count.
 *   It also passes through `before_send` in instrumentation-client.ts, which
 *   stores the variant so Console sign-up links carry `exp_<flag>=<variant>`.
 * - `$feature/<flag>` on every later event of the page load lets PostHog
 *   break down any event by variant. Registering again after a consent
 *   change matters: opting in or out resets the SDK's super properties.
 *
 * A `?ab=` visit is a QA check, so it reports nothing.
 */
export function ExperimentExposure({ variant }: { variant: Variant }) {
  useEffect(() => {
    if (!shouldReportExposure(window.location.search)) return;

    const register = () => posthog.register({ [`$feature/${FLAG_KEY}`]: variant });
    register();

    if (!reported) {
      reported = true;
      posthog.capture("$feature_flag_called", {
        $feature_flag: FLAG_KEY,
        $feature_flag_response: variant,
      });
    }

    return onConsentChange("analytics", (status) => {
      if (status !== "pending") register();
    });
  }, [variant]);

  return null;
}
