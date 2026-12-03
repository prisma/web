"use client";

import posthog from "posthog-js";
import { useEffect } from "react";
import { FLAG_KEY, shouldReportExposure, type Variant } from "@/lib/homepage-experiment";
import {
  homepageVariantProperties,
  rememberHomepageVariant,
} from "@/lib/homepage-experiment-client";

/** One exposure per page load, however often the homepage remounts. */
let reported = false;

/**
 * Tells PostHog which homepage this visitor got (see lib/homepage-experiment.ts).
 * Rendered only while the experiment runs (`isExperimentEnabled`).
 *
 * - `$feature_flag_called` is the exposure event PostHog experiments count.
 *   It also passes through `before_send` in instrumentation-client.ts, which
 *   stores the variant so Console sign-up links carry `exp_<flag>=<variant>`.
 * - `$feature/<flag>` on every later event of the page load lets PostHog
 *   break down any event by variant. The consent handler in
 *   instrumentation-client.ts registers it again after opting in or out,
 *   which resets the SDK's super properties, even once the visitor has left
 *   the homepage.
 *
 * A `?ab=` visit is a QA check, so it reports nothing.
 */
export function ExperimentExposure({ variant }: { variant: Variant }) {
  useEffect(() => {
    if (!shouldReportExposure(window.location.search)) return;

    rememberHomepageVariant(variant);
    posthog.register(homepageVariantProperties());

    if (!reported) {
      reported = true;
      posthog.capture("$feature_flag_called", {
        $feature_flag: FLAG_KEY,
        $feature_flag_response: variant,
      });
    }
  }, [variant]);

  return null;
}
