/**
 * Samples historical docs URLs from monthly snapshots and the requested ref.
 * Requires full git history. Pages added and removed between samples can be
 * missed. Resolution uses the redirect tables in the current checkout.
 *
 *   node --import tsx scripts/docs-url-history.ts [--ref origin/main] [--json out.json]
 *
 * It takes a snapshot of the docs content on the 15th of each month from July
 * 2020 (and at `--ref`), and derives each page's URL the way that period's docs
 * generator built it:
 *
 * - Gatsby (to early 2024): `content/`, `\d{2,}-` prefixes removed, `/index`
 *   dropped, one URL per `langSwitcher` x `dbSwitcher` variant.
 * - Docusaurus (2024 to early 2026): `content/`, `^\d+-` prefixes removed from
 *   each segment, `index` dropped, `id:` frontmatter renames the page.
 * - Fumadocs (2026): `apps/docs/content/docs` (route groups removed) and
 *   `apps/docs/content/docs.v6` under /v6.
 *
 * Each URL is then resolved against the current tree: a page that exists
 * today, a redirect chain (through the tables in `redirect-tables.ts`, in
 * request order) that ends on such a page, or neither ("404"). The output is
 * what a redirect change for retired docs pages starts from; the URLs it
 * decides to answer go into `retired-docs-redirects.fixture.json`.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// @ts-expect-error Node's TypeScript runner requires the explicit extension.
import { createRedirectResolver, loadRequestOrderedTables } from "./redirect-tables.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const ref = args.includes("--ref") ? args[args.indexOf("--ref") + 1] : "origin/main";
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;

const git = (...gitArgs: string[]) =>
  execFileSync("git", gitArgs, { cwd: repoRoot, encoding: "utf8", maxBuffer: 1 << 28 });

/** Commits to snapshot: the 15th of each month since 2020-07, then `ref`. */
function snapshots(): { label: string; commit: string }[] {
  const out: { label: string; commit: string }[] = [];
  const now = new Date();
  for (let d = new Date(Date.UTC(2020, 6, 15)); d <= now; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const label = d.toISOString().slice(0, 7);
    const commit = git("rev-list", "-1", `--before=${d.toISOString()}`, ref).trim();
    if (commit) out.push({ label, commit });
  }
  out.push({ label: "ref", commit: git("rev-parse", ref).trim() });
  return out;
}

/** Frontmatter fields of the blobs, read in one `git cat-file --batch`. */
function frontmatters(blobs: string[]): Map<string, string> {
  const out = new Map<string, string>();
  if (!blobs.length) return out;
  const raw = execFileSync("git", ["cat-file", "--batch"], {
    cwd: repoRoot,
    input: blobs.join("\n") + "\n",
    maxBuffer: 1 << 30,
  });
  let offset = 0;
  for (const blob of blobs) {
    const headerEnd = raw.indexOf(10, offset);
    const size = Number(raw.subarray(offset, headerEnd).toString().split(" ")[2]);
    const body = raw.subarray(headerEnd + 1, headerEnd + 1 + size).toString("utf8");
    offset = headerEnd + 1 + size + 1;
    out.set(blob, /^---\r?\n([\s\S]*?)\r?\n---/.exec(body)?.[1] ?? "");
  }
  return out;
}

/** A YAML list field (`[a, b]` or `- a` lines), unquoted. */
function listField(frontmatter: string, name: string): string[] {
  const inline = new RegExp(`^${name}:\\s*\\[(.*)\\]`, "m").exec(frontmatter);
  if (inline) return inline[1].split(",").map(unquote).filter(Boolean);
  const block = new RegExp(`^${name}:\\s*\\n((?:\\s+-.*\\n?)+)`, "m").exec(frontmatter);
  return block
    ? block[1]
        .split("\n")
        .map((l) => unquote(l.replace(/^\s*-\s*/, "")))
        .filter(Boolean)
    : [];
}
const unquote = (v: string) => v.trim().replace(/^['"]|['"]$/g, "");

/** The docs URLs one snapshot served. */
function urlsAt(commit: string, cache: Map<string, string>): Set<string> {
  const files = git("ls-tree", "-r", commit, "--", "content", "apps/docs/content")
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [meta, file] = line.split("\t");
      return { blob: meta.split(" ")[2], file };
    })
    .filter(({ file }) => /\.mdx?$/.test(file))
    // Docusaurus and Fumadocs do not route files or folders whose name starts
    // with an underscore (partials such as _prisma-init-partial.mdx).
    .filter(({ file }) => !file.split("/").some((segment) => segment.startsWith("_")));
  const isGatsby = git("ls-tree", "--name-only", commit).includes("gatsby-node");
  const missing = files.map((f) => f.blob).filter((b) => !cache.has(b));
  for (const [blob, fm] of frontmatters([...new Set(missing)])) cache.set(blob, fm);

  const urls = new Set<string>();
  for (const { blob, file } of files) {
    const fm = cache.get(blob) ?? "";
    let segments: string[];
    if (file.startsWith("content/")) {
      const rel = file.slice("content/".length).replace(/\.mdx?$/, "");
      if (isGatsby) {
        const slug = `/${rel}`.replace("/index", "").replace(/\d{2,}-/g, "");
        const langs = listField(fm, "langSwitcher");
        const dbs = listField(fm, "dbSwitcher");
        const variants =
          langs.length && dbs.length
            ? langs.flatMap((l) => dbs.map((d) => `${slug}-${l}-${d}`))
            : langs.length
              ? langs.map((l) => `${slug}-${l}`)
              : dbs.length
                ? dbs.map((d) => `${slug}-${d}`)
                : [slug];
        for (const v of variants) urls.add(v === "/" ? "/docs" : `/docs${v}`);
        continue;
      }
      segments = rel.split("/").map((s) => s.replace(/^\d+-/, ""));
      const slug = /^slug:\s*(.+)$/m.exec(fm)?.[1];
      const id = /^id:\s*(.+)$/m.exec(fm)?.[1];
      if (slug) {
        // An absolute slug replaces the path; a relative one replaces the
        // page's own segment.
        const value = unquote(slug);
        segments = value.startsWith("/")
          ? value.split("/").filter(Boolean)
          : [...segments.slice(0, -1), ...value.split("/").filter(Boolean)];
        if (!segments.length) segments = ["index"];
      } else if (id && segments.at(-1) !== "index") segments[segments.length - 1] = unquote(id);
    } else if (file.startsWith("apps/docs/content/docs.v6/")) {
      segments = [
        "v6",
        ...file
          .slice("apps/docs/content/docs.v6/".length)
          .replace(/\.mdx?$/, "")
          .split("/"),
      ];
    } else if (file.startsWith("apps/docs/content/docs/")) {
      segments = file
        .slice("apps/docs/content/docs/".length)
        .replace(/\.mdx?$/, "")
        .split("/");
    } else continue;
    segments = segments.filter((s) => !(s.startsWith("(") && s.endsWith(")")));
    if (segments.at(-1) === "index") segments.pop();
    urls.add(segments.length ? `/docs/${segments.join("/")}` : "/docs");
  }
  return urls;
}

/** The docs pages in the working tree (any MDX page, indexed or not). */
function currentPages(): Set<string> {
  const root = path.join(repoRoot, "apps/docs/content/docs");
  const pages = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name.endsWith(".mdx")) {
        const segments = path
          .relative(root, file)
          .replace(/\.mdx$/, "")
          .split(path.sep)
          .filter((s) => !(s.startsWith("(") && s.endsWith(")")));
        if (segments.at(-1) === "index") segments.pop();
        pages.add(segments.length ? `/docs/${segments.join("/")}` : "/docs");
      }
    }
  };
  walk(root);
  return pages;
}

export interface HistoryEntry {
  url: string;
  firstSeen: string;
  lastSeen: string;
  months: number;
  /**
   * page: a docs page today. redirect: a redirect chain ends on a docs page.
   * elsewhere: the chain leaves the docs (the main site, the Data Guide or
   * another host), which earlier changes chose on purpose. 404: none of these.
   */
  status: "page" | "redirect" | "elsewhere" | "404";
  hops: number;
  /** Where the chain ends (or stops, for a 404 after a redirect). */
  target: string | null;
}

export function buildHistory(): HistoryEntry[] {
  const cache = new Map<string, string>();
  const seen = new Map<string, { first: string; last: string; months: number }>();
  for (const { label, commit } of snapshots()) {
    for (const url of urlsAt(commit, cache)) {
      const entry = seen.get(url);
      if (!entry) seen.set(url, { first: label, last: label, months: label === "ref" ? 0 : 1 });
      else if (label !== "ref") {
        entry.last = label;
        entry.months++;
      }
    }
  }
  return resolveHistory(seen);
}

export function resolveHistory(
  seen: Map<string, { first: string; last: string; months: number }>,
): HistoryEntry[] {
  const pages = currentPages();
  const hop = createRedirectResolver(loadRequestOrderedTables({ markdown: true }));
  const out: HistoryEntry[] = [];
  for (const [url, { first, last, months }] of [...seen].sort(([a], [b]) => a.localeCompare(b))) {
    let at = url;
    let hops = 0;
    const visited = new Set<string>();
    // Redirects run before filesystem routes, including compatibility stubs.
    while (hops < 10 && !visited.has(at)) {
      visited.add(at);
      const next = hop(at);
      if (!next) break;
      const location = next.location.replace(/[?#].*$/, "").replace(/\/$/, "") || "/";
      at = location;
      hops++;
    }
    const leftDocs = at !== "/docs" && !at.startsWith("/docs/");
    const status = pages.has(at)
      ? hops
        ? "redirect"
        : "page"
      : hops && leftDocs
        ? "elsewhere"
        : "404";
    out.push({
      url,
      firstSeen: first,
      lastSeen: last,
      months,
      status,
      hops,
      target: hops ? at : null,
    });
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const history = buildHistory();
  const count = (s: string) => history.filter((h) => h.status === s).length;
  console.log(
    `${history.length} historical docs URLs: ${count("page")} pages today, ` +
      `${count("redirect")} redirect to a page, ${count("elsewhere")} redirect off the docs, ` +
      `${count("404")} reach no page`,
  );
  const chains = history.filter((h) => h.hops > 1);
  console.log(`${chains.length} reach their page in more than one redirect`);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(history, null, 2) + "\n");
  else
    for (const h of history.filter((h) => h.status === "404"))
      console.log(`${h.url}\t${h.firstSeen}..${h.lastSeen}\t${h.months}`);
}
