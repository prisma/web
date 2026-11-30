"use client";

import { UtmPersistence as SharedUtmPersistence } from "@prisma-docs/ui/components/utm-persistence";
import { UTM_ATTRIBUTION_STORAGE_KEY } from "@prisma-docs/ui/lib/utm";
import { CROSS_ZONE_PATHS } from "@/lib/zones";

/**
 * Site-wide attribution carrier. Hard-navigates into the docs and blog zones.
 * Console links carry the visitor's own tags and `ref`, never a page of ours.
 */
export function UtmPersistence() {
  return (
    <SharedUtmPersistence
      storageKey={UTM_ATTRIBUTION_STORAGE_KEY}
      proxiedPaths={CROSS_ZONE_PATHS}
    />
  );
}
