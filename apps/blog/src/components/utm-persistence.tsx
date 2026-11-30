"use client";

import { UtmPersistence as SharedUtmPersistence } from "@prisma-docs/ui/components/utm-persistence";
import { UTM_ATTRIBUTION_STORAGE_KEY } from "@prisma-docs/ui/lib/utm";

/**
 * Blog attribution carrier. Client-routes only under `/blog`. Console links
 * carry the visitor's own tags and `ref`, never a page of ours.
 */
export function UtmPersistence() {
  return <SharedUtmPersistence storageKey={UTM_ATTRIBUTION_STORAGE_KEY} basePath="/blog" />;
}
