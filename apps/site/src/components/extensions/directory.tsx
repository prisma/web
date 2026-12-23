"use client";

import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getDatabaseLabel,
  getImportPath,
  getListedDatabases,
  MATURITY_LEVELS_URL,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";
import { byDownloads } from "@/lib/extensions/featured-picks";
import { eclipseButton } from "./eclipse-button";
import { ExtensionCard, LINK_UNDERLINE } from "./extension-card";
import {
  EXTENSION_KINDS,
  EXTENSION_KIND_LABELS,
  getExtensionKind,
  type ExtensionKind,
} from "./kinds";
import { groupByLevel, needsLevelTitles, type LevelGroup } from "./level-groups";

const ALL = "all";
const RECENT_COUNT = 4;

/** What each group is for, under its title. */
const KIND_SECTIONS: Record<ExtensionKind, { title: string; note: string }> = {
  database: { title: "Databases", note: "Support for each database is its own npm package" },
  "column-types": {
    title: "Column types",
    note: "Column types for your schema, with their indexes and queries",
  },
  middleware: { title: "Middleware", note: "Code that runs around your queries, such as caching" },
};

export function matchesQuery(entry: ExtensionEntry, query: string) {
  if (!query) return true;
  const haystack = [
    entry.name,
    getImportPath(entry),
    entry.tldr,
    entry.description,
    entry.author.name,
    ...entry.tags,
    ...entry.databases,
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function SectionTitle({ id, title, note }: { id: string; title: string; note: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 sm:mb-6">
      <h2 id={id} className="font-heading text-xl font-semibold sm:text-2xl">
        {title}
      </h2>
      <span className="text-sm text-muted-foreground">{note}</span>
    </div>
  );
}

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-4";

/** One maturity level inside a kind's section: a subheading with a rule above it, then its cards. */
function LevelSection({
  id,
  group,
  downloads,
}: {
  id: string;
  group: LevelGroup;
  downloads: Record<string, number>;
}) {
  return (
    <div className="border-t border-border pt-5">
      <h3 id={id} className="mb-4 font-heading text-base font-semibold sm:text-lg">
        {group.title}
      </h3>
      <ul aria-labelledby={id} className={GRID}>
        {group.entries.map((entry) => (
          <ExtensionCard
            key={entry.slug}
            entry={entry}
            heading="h4"
            downloads={downloads[entry.package] ?? null}
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * Eclipse's Input and Select trigger share one box: 36px tall, rounded-md, the
 * input border, the page background, and text-sm. The site's own Select and
 * Input are restyled to it so the three toolbar controls line up exactly.
 */
const CONTROL =
  "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-none data-[size=default]:h-9";

/**
 * The directory under the header: a toolbar (count, type, database, search),
 * then, unfiltered, the featured row and the newest listings over one grid per
 * kind (databases, column types, middleware). Within a kind, entries are
 * grouped by maturity level, most finished first, so that what is safe for
 * production is clear without reading each card, and each group is most
 * downloaded first. Who maintains an entry is shown on its card but does not
 * order or group the list. Any filter or query collapses it to the grids, so an entry is never
 * shown twice while someone is looking for it. The filters live in the query
 * string (`?type=`, `?database=`, `?q=`) so a filtered view can be shared; the
 * page itself stays static and reads them after hydration.
 */
/**
 * Reports the URL's search string, and reports it again when it changes. It
 * renders nothing and sits in its own Suspense boundary: `useSearchParams` in
 * the directory itself would make the static page render the whole directory
 * on the client.
 */
function UrlSearch({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => onChange(search), [search, onChange]);
  return null;
}

export function ExtensionsDirectory({
  entries,
  featured,
  downloads = {},
}: {
  entries: ExtensionEntry[];
  featured?: React.ReactNode;
  /** npm downloads over the last 30 days, by package name, where known. */
  downloads?: Record<string, number>;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ExtensionKind | typeof ALL>(ALL);
  const [database, setDatabase] = useState<string>(ALL);
  const [ready, setReady] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const searchRef = useRef<HTMLInputElement>(null);
  const databases = useMemo(() => getListedDatabases(entries), [entries]);

  // The URL's search string, from <UrlSearch> below. It is null until after
  // hydration, so the server render and the first client render match.
  const [urlSearch, setUrlSearch] = useState<string | null>(null);
  // The search string this component last wrote, so its own writes are not
  // read back (which would, say, trim a trailing space while someone types).
  const written = useRef<string | null>(null);

  // Read the filters from the URL after hydration, and again whenever the URL
  // changes under a mounted directory: a link to /extensions from a filtered
  // view, or the back button. A filter the URL does not name goes back to all.
  useEffect(() => {
    if (urlSearch === null || urlSearch === written.current) return;
    const params = new URLSearchParams(urlSearch);
    const urlKind = params.get("type");
    const urlDatabase = params.get("database");
    setKind(
      urlKind && (EXTENSION_KINDS as readonly string[]).includes(urlKind)
        ? (urlKind as ExtensionKind)
        : ALL,
    );
    setDatabase(urlDatabase && databases.includes(urlDatabase) ? urlDatabase : ALL);
    setQuery(params.get("q") ?? "");
    setReady(true);
  }, [urlSearch, databases]);

  // Write them back without adding history entries. This uses the immediate
  // query, not the deferred one: the deferred value lags a render behind the
  // read above, which would briefly drop a deep-linked ?q= from the URL.
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    const setFilter = (key: string, value: string) =>
      value === ALL ? params.delete(key) : params.set(key, value);
    setFilter("type", kind);
    setFilter("database", database);
    // The search is free text, so "all" is a real query, not the sentinel.
    const q = query.trim();
    if (q) params.set("q", q);
    else params.delete("q");
    const search = params.toString();
    written.current = search;
    const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      // State null, not history.state: Next skips its URL sync for state that
      // already carries its own marker, and then useSearchParams would keep
      // the old search. Next copies its markers back onto null itself.
      window.history.replaceState(null, "", url);
    }
  }, [ready, kind, database, query]);

  // "/" focuses the search, as on most directories.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = useMemo(
    () =>
      entries.filter(
        (entry) =>
          (kind === ALL || getExtensionKind(entry) === kind) &&
          (database === ALL || entry.databases.includes(database)) &&
          matchesQuery(entry, deferredQuery),
      ),
    [entries, kind, database, deferredQuery],
  );

  const groups = EXTENSION_KINDS.map((value) => ({
    kind: value,
    levels: groupByLevel(
      filtered.filter((entry) => getExtensionKind(entry) === value).sort(byDownloads(downloads)),
    ),
  })).filter((group) => group.levels.length > 0);

  const isFiltered = kind !== ALL || database !== ALL || deferredQuery.trim() !== "";
  const recent = useMemo(
    () => [...entries].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, RECENT_COUNT),
    [entries],
  );

  const clear = () => {
    setQuery("");
    setKind(ALL);
    setDatabase(ALL);
  };

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      {/* Its own boundary, so reading the URL never stops the server from
          rendering the cards. */}
      <Suspense fallback={null}>
        <UrlSearch onChange={setUrlSearch} />
      </Suspense>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <p aria-live="polite">
            {isFiltered ? (
              <>
                Showing <span className="text-foreground">{filtered.length}</span> of{" "}
                {entries.length} extensions.{" "}
                <button
                  type="button"
                  onClick={clear}
                  className={`cursor-pointer font-semibold text-foreground underline ${LINK_UNDERLINE}`}
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <span className="text-foreground">{entries.length}</span> extensions
              </>
            )}
          </p>
          <a href={MATURITY_LEVELS_URL} className={`text-foreground underline ${LINK_UNDERLINE}`}>
            What the maturity levels mean
          </a>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-nowrap">
          <Select
            value={kind}
            onValueChange={(value) => setKind(value as ExtensionKind | typeof ALL)}
          >
            <SelectTrigger
              aria-label="Filter by type"
              className={`${CONTROL} w-full justify-between sm:w-44`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {EXTENSION_KINDS.map((value) => (
                <SelectItem key={value} value={value}>
                  {EXTENSION_KIND_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={database} onValueChange={setDatabase}>
            <SelectTrigger
              aria-label="Filter by database"
              className={`${CONTROL} w-full justify-between sm:w-44`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All databases</SelectItem>
              {databases.map((value) => (
                <SelectItem key={value} value={value}>
                  {getDatabaseLabel(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative col-span-2 sm:w-64">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              aria-label="Search extensions"
              aria-keyshortcuts="/"
              autoComplete="off"
              className={`${CONTROL} pl-9 pr-9 placeholder:text-muted-foreground md:text-sm`}
            />
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1.5 text-xs text-muted-foreground sm:block"
            >
              /
            </kbd>
          </div>
        </div>
      </div>

      {isFiltered ? null : (
        <>
          {featured}
          <section aria-labelledby="recently-added">
            <SectionTitle id="recently-added" title="Recently added" note="Newest listings first" />
            <ul className={GRID}>
              {recent.map((entry) => (
                <ExtensionCard
                  key={entry.slug}
                  entry={entry}
                  showKind
                  downloads={downloads[entry.package] ?? null}
                />
              ))}
            </ul>
          </section>
        </>
      )}

      {groups.length === 0 ? (
        // Eclipse's empty state card: a title, one line of help, and the
        // actions, with the main one on the right.
        <div className="flex flex-col items-center rounded-xl border border-border bg-card px-6 py-12 text-center">
          <h2 className="font-heading text-base font-semibold text-foreground">
            No extensions match
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try another type, database, or search term.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <a href="/extensions/submit" className={eclipseButton({ variant: "outline" })}>
              Submit an extension
            </a>
            <button type="button" onClick={clear} className={eclipseButton()}>
              Clear filters
            </button>
          </div>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.kind} aria-labelledby={`kind-${group.kind}`}>
            <SectionTitle
              id={`kind-${group.kind}`}
              title={KIND_SECTIONS[group.kind].title}
              note={KIND_SECTIONS[group.kind].note}
            />
            {needsLevelTitles(group.levels) ? (
              <div className="flex flex-col gap-8">
                {group.levels.map((level) => (
                  <LevelSection
                    key={level.key}
                    id={`kind-${group.kind}-${level.key}`}
                    group={level}
                    downloads={downloads}
                  />
                ))}
              </div>
            ) : (
              <ul className={GRID}>
                {group.levels
                  .flatMap(({ entries }) => entries)
                  .map((entry) => (
                    <ExtensionCard
                      key={entry.slug}
                      entry={entry}
                      downloads={downloads[entry.package] ?? null}
                    />
                  ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}
