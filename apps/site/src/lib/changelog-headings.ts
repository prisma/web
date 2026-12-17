import { getTableOfContents } from "fumadocs-core/content/toc";

// Headings in changelog entries: their plain text, the ids the entry page gives
// them, and the few that make an entry's "highlights" on the index.
//
// The index links each highlight to its section on the entry page
// (/changelog/<slug>#<id>), so both sides must agree on the id. They do because
// both come from fumadocs' remarkHeading: the entry page renders with it (see
// changelog-mdx.ts), and getTableOfContents parses the same Markdown with it.
// That parse also skips code fences and keeps a `#` that belongs to the text.

export type ChangelogHeading = { depth: 2 | 3; text: string; id: string };
export type ChangelogHighlight = { text: string; id: string };

const MAX_HIGHLIGHTS = 4;

// The heading as a reader sees it in a list: emoji dropped, spacing tidied.
export function headingText(title: string): string {
  return title
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every h2 and h3 of an entry, with the id the entry page gives it. */
export function extractHeadings(content: string): ChangelogHeading[] {
  return getTableOfContents(content).flatMap((item) => {
    if (item.depth !== 2 && item.depth !== 3) return [];
    const text = headingText(String(item.title));
    return text ? [{ depth: item.depth, text, id: item.url.slice(1) }] : [];
  });
}

// Sections every entry has, which say nothing about what this release brings:
// the per-product detail, the upgrade notes, and the old newsletter-style
// sign-offs. None of them is a highlight.
const STRUCTURAL = [
  /^highlights$/,
  /^what you need to do$/,
  /^breaking changes\b/,
  /^deprecations$/,
  /^fixes( and improvements)?$/,
  /^docs and website$/,
  /^guides and articles$/,
  /^enterprise support$/,
  /^open roles\b/,
  /^huge thanks\b/,
  /^why choose prisma\b/,
  /prismasphere|prismaverse/,
  /^new content\b/,
  /^share our posts\b/,
  /^we value your feedback\b/,
  /\bin the wild$/,
  /^hiring$/,
  /^stay in the loop$/,
  /^join the prisma\b/,
  /\binsider program$/,
  /^doc(umentation)? updates$/,
  /^where in the world\b/,
  /^(rest api|orm|mcp|platform)$/,
  /^prisma( (orm|postgres|compute|studio|console|composer|mcp server|accelerate|optimize|pulse))?( \d+)?$/,
];

// Once the per-product sections start, the rest of the entry is detail.
const END_OF_HIGHLIGHTS = [
  /^what you need to do$/,
  /^breaking changes\b/,
  /^deprecations$/,
  /^fixes( and improvements)?$/,
  /^prisma (orm|postgres|compute|studio|console|composer)$/,
];

const isStructural = (text: string) => STRUCTURAL.some((re) => re.test(text.toLowerCase()));
const endsHighlights = (text: string) =>
  END_OF_HIGHLIGHTS.some((re) => re.test(text.toLowerCase()));

// "New · Import any GitHub repository" -> "Import any GitHub repository"
const withoutKicker = (text: string) => text.replace(/^(new|docs|fix|improved?)\s*·\s*/i, "");

/**
 * The few headline changes of an entry, in order, each with its section id.
 *
 * Entries come in two shapes. Since mid 2026 a release opens with its headline
 * changes as h2s, then "What you need to do" and per-product sections. Earlier
 * ones gather them as h3s under "## Highlights". Older still, the h2s are the
 * announcements, mixed with community and hiring sections.
 */
export function extractHighlights(content: string): ChangelogHighlight[] {
  const headings = extractHeadings(content);

  const highlightsIndex = headings.findIndex(
    (h) => h.depth === 2 && h.text.toLowerCase() === "highlights",
  );
  if (highlightsIndex !== -1) {
    const items: ChangelogHighlight[] = [];
    for (const h of headings.slice(highlightsIndex + 1)) {
      if (h.depth === 2) break;
      items.push({ text: withoutKicker(h.text), id: h.id });
    }
    if (items.length > 0) return items.slice(0, MAX_HIGHLIGHTS);
  }

  const items: ChangelogHighlight[] = [];
  for (const h of headings) {
    if (h.depth !== 2) continue;
    if (endsHighlights(h.text)) break;
    if (isStructural(h.text)) continue;
    items.push({ text: withoutKicker(h.text), id: h.id });
    if (items.length === MAX_HIGHLIGHTS) break;
  }
  return items;
}
