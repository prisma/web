/**
 * Guides overview guard.
 *
 * The Guides overview (`content/docs/guides/index.mdx`) is the map of every
 * guide in the Latest sidebar. A guide added to a Latest `meta.json` without a
 * link on the overview used to go unnoticed, so the overview drifted from the
 * sidebar next to it. This check walks the Latest guides tree from
 * `guides/meta.json` (skipping the `v7` tree) and fails when a guide is:
 *
 * - neither linked from the overview nor marked as a Prisma ORM 7 guide
 *   (`:::note[This guide uses Prisma ORM 7]`), or
 * - marked as a Prisma ORM 7 guide but still linked from the overview, which
 *   lists only guides that work on Prisma 8.
 *
 * Pages that are deliberately not on the overview go in `NOT_ON_OVERVIEW`, each
 * with its reason. No dev server or content loader needed.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const docsRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "content", "docs");
const guidesRoot = join(docsRoot, "guides");
const overviewFile = join(guidesRoot, "index.mdx");

/** The Prisma ORM 7 marker, as the note's exact title. */
const ORM7_NOTE = ":::note[This guide uses Prisma ORM 7]";

/** Latest guides that stay off the overview on purpose, by URL, with why. */
const NOT_ON_OVERVIEW: Record<string, string> = {
  "/guides/making-guides": "How to write a guide, for contributors, not readers.",
  "/guides/upgrade-prisma-orm/v7":
    "Upgrades that stay on Prisma ORM 7; the overview lists Prisma 8.",
  "/guides/upgrade-prisma-orm/v6": "Upgrades between older versions, listed in the sidebar.",
  "/guides/upgrade-prisma-orm/v5": "Upgrades between older versions, listed in the sidebar.",
  "/guides/upgrade-prisma-orm/v4": "Upgrades between older versions, listed in the sidebar.",
  "/guides/upgrade-prisma-orm/v3": "Upgrades between older versions, listed in the sidebar.",
  "/guides/upgrade-prisma-orm/v1": "Upgrades between older versions, listed in the sidebar.",
};

/** The Prisma ORM 7 guides tree, at the guides root: never the Latest map. */
const VERSION_TREE = join(guidesRoot, "v7");

type Guide = { url: string; file: string; orm7: boolean };

function normalize(url: string): string {
  const path = url.split("#")[0].split("?")[0];
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

function readGuide(file: string): Guide {
  const text = readFileSync(file, "utf8");
  const declared = /^url:\s*['"]?([^'"\n]+)['"]?\s*$/m.exec(text)?.[1];
  const fallback =
    "/guides/" +
    relative(guidesRoot, file)
      .replace(/\\/g, "/")
      .replace(/(^|\/)index\.mdx$/, "")
      .replace(/\.mdx$/, "");
  return { url: normalize(declared ?? fallback), file, orm7: text.includes(ORM7_NOTE) };
}

/** Every page a folder's menu lists, in the order of its `meta.json`. */
function collect(folder: string, guides: Guide[]): void {
  const metaFile = join(folder, "meta.json");
  // Like the sidebar: no meta.json, or one without `pages`, lists every page
  // in the folder.
  const pages: string[] | undefined = existsSync(metaFile)
    ? JSON.parse(readFileSync(metaFile, "utf8")).pages
    : undefined;
  const entries: string[] = pages ?? readdirSync(folder).map((name) => name.replace(/\.mdx$/, ""));

  for (const entry of entries) {
    // Links ("[Label](/url)"), separators ("---Label---") and rest markers
    // ("...") are not pages of this folder. "index" is skipped too: a folder's
    // index page is collected with the folder itself, below, so listing it
    // again would count it twice.
    if (
      entry === "index" ||
      entry.startsWith("[") ||
      entry.startsWith("---") ||
      entry.startsWith("...")
    ) {
      continue;
    }
    const path = join(folder, entry);
    if (path === VERSION_TREE) continue;
    if (existsSync(path) && statSync(path).isDirectory()) {
      if (existsSync(join(path, "index.mdx"))) guides.push(readGuide(join(path, "index.mdx")));
      collect(path, guides);
    } else if (existsSync(`${path}.mdx`)) {
      guides.push(readGuide(`${path}.mdx`));
    }
  }
}

const overview = readFileSync(overviewFile, "utf8");
const linked = new Set(
  [...overview.matchAll(/href="([^"]+)"|\]\((\/[^)\s]+)\)/g)].map((m) => normalize(m[1] ?? m[2])),
);

const guides: Guide[] = [];
collect(guidesRoot, guides);

const problems: string[] = [];
for (const guide of guides) {
  if (guide.url === "/guides") continue; // the overview itself
  const where = relative(docsRoot, guide.file);
  const onOverview = linked.has(guide.url);

  if (guide.orm7 && onOverview) {
    problems.push(
      `${where}: marked as a Prisma ORM 7 guide but linked from the overview, which lists Prisma 8 guides. Remove its link, or drop the note once it is ported.`,
    );
  } else if (!guide.orm7 && !onOverview && !(guide.url in NOT_ON_OVERVIEW)) {
    problems.push(
      `${where}: in the Latest sidebar but not on the Guides overview. Link ${guide.url} from guides/index.mdx, mark it with ${ORM7_NOTE}, or add it to NOT_ON_OVERVIEW with a reason.`,
    );
  }
}

for (const url of Object.keys(NOT_ON_OVERVIEW)) {
  if (!guides.some((guide) => guide.url === url)) {
    problems.push(`NOT_ON_OVERVIEW lists ${url}, which is no longer in the Latest guides sidebar.`);
  }
}

if (problems.length > 0) {
  console.error(`Guides overview: ${problems.length} problem(s)\n`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

const orm7 = guides.filter((guide) => guide.orm7).length;
console.log(
  `Guides overview: ${guides.length} Latest guides checked (${orm7} marked Prisma ORM 7, ${Object.keys(NOT_ON_OVERVIEW).length} off the overview on purpose).`,
);
