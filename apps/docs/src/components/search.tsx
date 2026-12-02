"use client";
import { UnifiedSearchDialog } from "@prisma-docs/ui/components/unified-search";
import type { SharedProps } from "fumadocs-ui/components/dialog/search";
import posthog from "posthog-js";

function trackSearch(query: string) {
  posthog.capture("docs:search", { query });
}

// Search is only search. Ask AI has its own button beside the search field
// (ask-ai-button.tsx), and ⌘I / Ctrl+I (ai-chat-sidebar.tsx) opens it from any
// page.
export default function CustomSearchDialog(props: SharedProps) {
  return (
    <UnifiedSearchDialog
      {...props}
      api="/docs/api/search"
      onStableQuery={trackSearch}
      placeholder="Search…"
    />
  );
}
