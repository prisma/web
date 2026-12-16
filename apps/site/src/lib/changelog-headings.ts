import GithubSlugger from "github-slugger";

// Headings in changelog entries: their plain text, the ids the entry page gives
// them, and the few that make an entry's "highlights" on the index.
//
// The index links each highlight to its section on the entry page
// (/changelog/<slug>#<id>), so both sides must derive the same id from the
// same heading. Both use `headingId` over the heading's plain text, numbering
// repeats the way GitHub does (`fixes`, `fixes-1`), in document order: the
// index by reading the raw MDX here, the entry page through
// `remarkChangelogHeadingIds` over the parsed tree.

export type ChangelogHeading = { depth: 2 | 3; text: string; id: string };
export type ChangelogHighlight = { text: string; id: string };

const MAX_HIGHLIGHTS = 4;

// Markdown inline syntax and emoji stripped from a raw `## ...` line, leaving
// the text a reader sees. Keeps inline code's content (`prisma@latest`).
export function headingText(raw: string): string {
  return raw
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\\([\\`*_{}[\]()#+\-.!<>])/g, "$1")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every h2 and h3 outside code fences, with the id the entry page gives it. */
export function extractHeadings(content: string): ChangelogHeading[] {
  const slugger = new GithubSlugger();
  const headings: ChangelogHeading[] = [];
  let fence: string | null = null;

  for (const line of content.split("\n")) {
    const fenceMatch = /^\s*(```|~~~)/.exec(line);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1];
      else if (fenceMatch[1] === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;

    const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const text = headingText(match[2]);
    if (!text) continue;
    headings.push({ depth: match[1].length as 2 | 3, text, id: slugger.slug(text) });
  }

  return headings;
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

/** The entry page's "In this release" list: its h2s. */
export function tableOfContents(content: string): ChangelogHeading[] {
  return extractHeadings(content).filter((h) => h.depth === 2);
}

// --- remark plugin --------------------------------------------------------

type MdastNode = {
  type: string;
  depth?: number;
  value?: string;
  children?: MdastNode[];
  data?: { hProperties?: Record<string, unknown> };
};

function nodeText(node: MdastNode): string {
  if (typeof node.value === "string" && node.type !== "html") return node.value;
  return (node.children ?? []).map(nodeText).join("");
}

/**
 * Gives every h2 and h3 of an entry the id `extractHeadings` computes for it,
 * so the index's highlight links and the table of contents land on it.
 */
export function remarkChangelogHeadingIds() {
  return (tree: MdastNode) => {
    const slugger = new GithubSlugger();
    const visit = (node: MdastNode) => {
      if (node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
        const text = headingText(nodeText(node));
        if (text) {
          node.data ??= {};
          node.data.hProperties = { ...node.data.hProperties, id: slugger.slug(text) };
        }
        return;
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}
