/**
 * FAQPage structured data read from a page's own Markdown.
 *
 * The blog and the docs render their pages from MDX, and both already produce
 * a Markdown rendition of every page (the `.md` URL). The questions and answers
 * here are read from that rendition, so the JSON-LD repeats what the page shows,
 * word for word, with link and code markup reduced to its visible text. A
 * question is only included when its answer is plain prose: answers that hold a
 * code block, a table, an image, a component or a sub-heading are left out
 * rather than flattened into text that reads differently from the page.
 */

export type FaqEntry = {
  question: string;
  answer: string;
};

export type FaqScope =
  /**
   * The questions under one section heading, such as "## Frequently asked
   * questions": every deeper heading in that section that ends with "?".
   */
  | { kind: "section"; heading: string; exclude?: readonly string[] }
  /** Every heading on the page that ends with "?" (FAQ pages). */
  | { kind: "page"; exclude?: readonly string[] };

type Block = {
  level: number;
  text: string;
  body: string[];
};

const HEADING = /^(#{1,6})\s+(.*?)\s*$/;
const HEADING_ANCHOR = /\s*\[#[^\]\s]+\]\s*$/;
const FENCE = /^\s*(```|~~~)/;

function decodeEntities(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/**
 * Markdown prose to the text a reader sees: links keep their words, code keeps
 * its contents, emphasis markers, list markers and quote markers go.
 */
export function markdownToPlainText(markdown: string): string {
  const text = markdown
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s*>\s?/, "")
        .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "")
        .trim(),
    )
    .join(" ");

  // Inline code is set aside first, so the link and emphasis rules leave its
  // contents alone, and put back as its bare contents at the end.
  const code: string[] = [];
  const withoutCode = text.replace(/`([^`]*)`/g, (_, contents: string) => {
    code.push(contents);
    return `\uE000${code.length - 1}\uE000`;
  });
  const prose = withoutCode
    .replace(/!?\[((?:[^\][]|\[[^\]]*\])*)\]\([^)\s]*(?:\s+"[^"]*")?\)/g, "$1")
    .replace(/<(https?:\/\/[^>\s]+)>/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|[^\w_])_([^_\s][^_]*?)_(?![\w_])/g, "$1$2")
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?![\w*])/g, "$1$2")
    .replace(/\uE000(\d+)\uE000/g, (_, index: string) => code[Number(index)] ?? "");

  return decodeEntities(prose)
    .replace(/[*][*]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function headingText(raw: string) {
  return markdownToPlainText(raw.replace(HEADING_ANCHOR, ""));
}

function toBlocks(markdown: string): Block[] {
  const blocks: Block[] = [{ level: 0, text: "", body: [] }];
  let inFence = false;

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      blocks[blocks.length - 1].body.push(line);
      continue;
    }
    const match = inFence ? null : HEADING.exec(line);
    if (match) {
      blocks.push({ level: match[1].length, text: headingText(match[2]), body: [] });
    } else {
      blocks[blocks.length - 1].body.push(line);
    }
  }

  return blocks;
}

/** True when the answer is prose a plain-text copy can repeat exactly. */
function isProse(body: readonly string[]) {
  return body.every(
    (line) =>
      !FENCE.test(line) &&
      !/^\s*\|/.test(line) &&
      !/!\[[^\]]*\]\(/.test(line) &&
      !/<\/?[A-Za-z][\w.-]*(\s[^>]*)?\/?>/.test(
        line.replace(/`[^`]*`/g, "").replace(/<https?:\/\/[^>\s]+>/g, ""),
      ),
  );
}

function normalizeQuestion(value: string) {
  return value.trim().toLowerCase();
}

/** The page's visible questions and answers, in page order. */
export function extractFaqEntries(markdown: string, scope: FaqScope): FaqEntry[] {
  const blocks = toBlocks(markdown);
  let candidates: { block: Block; next?: Block }[] = [];

  if (scope.kind === "section") {
    const start = blocks.findIndex(
      (block) =>
        block.level > 0 && normalizeQuestion(block.text) === normalizeQuestion(scope.heading),
    );
    if (start === -1) return [];
    const sectionLevel = blocks[start].level;
    for (let index = start + 1; index < blocks.length; index++) {
      if (blocks[index].level <= sectionLevel) break;
      candidates.push({ block: blocks[index], next: blocks[index + 1] });
    }
  } else {
    candidates = blocks.map((block, index) => ({ block, next: blocks[index + 1] }));
  }

  const excluded = new Set((scope.exclude ?? []).map(normalizeQuestion));
  const entries: FaqEntry[] = [];

  for (const { block, next } of candidates) {
    if (block.level < 2 || !block.text.endsWith("?")) continue;
    if (excluded.has(normalizeQuestion(block.text))) continue;
    // A sub-heading inside the answer (install tabs, steps) means the answer
    // runs past this block: leave the question out rather than cut it short.
    if (next && next.level > block.level) continue;
    if (!isProse(block.body)) continue;

    const answer = markdownToPlainText(block.body.join("\n"));
    if (!answer) continue;
    entries.push({ question: block.text, answer });
  }

  return entries;
}

/** FAQPage JSON-LD for a page, or null when it has no qualifying questions. */
export function createFaqPageJsonLd({
  url,
  name,
  entries,
}: {
  url: string;
  name: string;
  entries: readonly FaqEntry[];
}) {
  if (entries.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    name,
    url,
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };
}

/** BreadcrumbList JSON-LD from a list of names and absolute URLs. */
export function createBreadcrumbListJsonLd(items: readonly { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
