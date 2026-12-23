"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "@/components/icons/forma";
import {
  CATEGORY_LABEL,
  CHANGELOG_DETAILED_COUNT as DETAILED_COUNT,
  FILTER_ORDER,
  isFilterCategory,
  sortCategories,
  splitReleaseTitle,
  type ChangelogCategory,
  type ChangelogEntry,
} from "@/lib/changelog-meta";
import { cn } from "@/lib/utils";
import { CopyLinkButton } from "./changelog-copy";
import { ChangelogProductPills } from "./changelog-product-pills";

const COMPACT_STEP = 20;

// "New since your last visit": the newest release date a visitor has seen and
// the day they saw it, kept in their own browser only. The baseline for this
// visit is copied into sessionStorage on the first load of a session, so the
// markers survive a reload and clear on the next visit.
const VISIT_KEY = "prisma.changelog.lastVisit";
const SESSION_KEY = "prisma.changelog.baseline";
type Visit = { latest: string; at: string };

function parseVisit(raw: string | null): Visit | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Visit>;
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    return typeof value.latest === "string" &&
      iso.test(value.latest) &&
      typeof value.at === "string" &&
      iso.test(value.at)
      ? { latest: value.latest, at: value.at }
      : null;
  } catch {
    return null;
  }
}

function useLastVisit(latest: string | undefined): Visit | null {
  const [baseline, setBaseline] = useState<Visit | null>(null);
  useEffect(() => {
    if (!latest) return;
    try {
      let stored = window.sessionStorage.getItem(SESSION_KEY);
      if (stored === null) {
        stored = window.localStorage.getItem(VISIT_KEY) ?? "";
        window.sessionStorage.setItem(SESSION_KEY, stored);
      }
      const today = new Date().toISOString().slice(0, 10);
      window.localStorage.setItem(VISIT_KEY, JSON.stringify({ latest, at: today }));
      setBaseline(parseVisit(stored));
    } catch {
      // Storage blocked (private mode, settings): no markers.
    }
  }, [latest]);
  return baseline;
}

function formatVisitDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const sameYear = date.getUTCFullYear() === new Date().getUTCFullYear();
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

// The marker hangs in the margin left of the line it marks, so the text
// keeps its place and every marker on the page shares one edge.
function NewDot() {
  return (
    <>
      <span
        aria-hidden
        className="absolute -left-2.5 top-1/2 size-1.5 sm:-left-3.5 -translate-y-1/2 rounded-full bg-prism-cyan-500"
      />
      <span className="sr-only">New since your last visit: </span>
    </>
  );
}

// The /changelog index: a product filter and year archive in a left rail, and
// the releases grouped by month, each showing its headline changes as links
// into the entry page. The visual language is the blog post template's: thin
// rules, no cards, the type doing the work.
//
// How much shows: the latest DETAILED_COUNT releases in full (title, products,
// highlights), then COMPACT_STEP older ones in a two-column index (products,
// month and title), then a "Show more releases" button that adds another
// COMPACT_STEP. The page is static, so the server-rendered HTML lists every
// release (older ones in the index) and works without JavaScript; the list
// is cut to COMPACT_STEP only once the client takes over. A link to a release
// or a year that isn't shown yet (#log<slug>, #year-2024, the archive) opens
// the whole list first. The filter lives in `?product=`, so a filtered view
// can be shared: on load the component reads it and narrows the list, and a
// click updates it in place. Without JavaScript the filter links still load
// /changelog?product=..., which shows every release.

type Props = { entries: ChangelogEntry[] };

type Month = { label: string; entries: ChangelogEntry[] };
type Year = { year: string; months: Month[]; count: number };

function groupByYearAndMonth(entries: ChangelogEntry[]): Year[] {
  const years: Year[] = [];
  for (const entry of entries) {
    const yearKey = entry.date.slice(0, 4);
    let year = years.at(-1);
    if (!year || year.year !== yearKey) {
      year = { year: yearKey, months: [], count: 0 };
      years.push(year);
    }
    let month = year.months.at(-1);
    if (!month || month.label !== entry.monthLabel) {
      month = { label: entry.monthLabel, entries: [] };
      year.months.push(month);
    }
    month.entries.push(entry);
    year.count++;
  }
  return years;
}

function readProductParam(): ChangelogCategory | null {
  const value = new URLSearchParams(window.location.search).get("product");
  return isFilterCategory(value) ? value : null;
}

export function ChangelogIndex({ entries: allEntries }: Props) {
  const [product, setProduct] = useState<ChangelogCategory | null>(null);
  // How many single-line releases follow the detailed ones. Infinity until the
  // client takes over, so the server HTML carries every release.
  const [compactLimit, setCompactLimit] = useState(Number.POSITIVE_INFINITY);
  // An anchor to scroll to once the release it names has been rendered.
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
  // After "Show more", the first release it revealed takes focus, so keyboard
  // and screen reader users land on the new items (and keep their place when
  // the button goes away after the last batch).
  const [focusSlug, setFocusSlug] = useState<string | null>(null);

  useEffect(() => {
    setProduct(readProductParam());
    const onPopState = () => setProduct(readProductParam());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Cut the list once hydrated, unless the URL points at a release or year
  // that would be cut; then keep everything and scroll to it. A linked release
  // wins over a product filter that would hide it: the filter is dropped, so
  // /changelog?product=compute#log2025-03-13 still lands on that release.
  useEffect(() => {
    const reveal = () => {
      let id: string;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return false; // A malformed fragment names nothing.
      }
      if (!/^(log|year-)/.test(id)) return false;

      const linked = allEntries.find((e) => `log${e.slug}` === id);
      const filter = readProductParam();
      if (linked && filter && !linked.categories.includes(filter)) {
        setProduct(null);
        const url = new URL(window.location.href);
        url.searchParams.delete("product");
        window.history.replaceState(null, "", url);
      }
      setCompactLimit(Number.POSITIVE_INFINITY);
      setPendingAnchor(id);
      return true;
    };
    if (!reveal()) setCompactLimit(COMPACT_STEP);
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [allEntries]);

  useEffect(() => {
    if (!focusSlug) return;
    document.querySelector<HTMLElement>(`#log${focusSlug} a`)?.focus();
    setFocusSlug(null);
  }, [focusSlug]);

  useEffect(() => {
    if (!pendingAnchor) return;
    document.getElementById(pendingAnchor)?.scrollIntoView();
    setPendingAnchor(null);
  }, [pendingAnchor, compactLimit]);

  // A year that isn't rendered yet opens the whole list first. Its own history
  // entry, like a plain anchor jump, so Back returns to where the reader was.
  // Modified clicks keep the browser's own behaviour (a new tab or window).
  const openYear = (year: string) => (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (document.getElementById(`year-${year}`)) return;
    event.preventDefault();
    setCompactLimit(Number.POSITIVE_INFINITY);
    setPendingAnchor(`year-${year}`);
    window.history.pushState(null, "", `#year-${year}`);
  };

  const applyFilter = (next: ChangelogCategory | null) => {
    setProduct(next);
    setCompactLimit(COMPACT_STEP);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("product", next);
    else url.searchParams.delete("product");
    url.hash = "";
    window.history.replaceState(null, "", url);
  };

  const select = (next: ChangelogCategory | null) => (event: React.MouseEvent) => {
    // Let modified clicks open the filtered view in a new tab.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    applyFilter(next);
  };

  // A product pill on a release filters the list to that product, then
  // brings the top of the list back into view.
  const selectFromPill = (next: ChangelogCategory) => {
    applyFilter(next);
    const list = document.getElementById("releases");
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView();
  };

  const lastVisit = useLastVisit(allEntries[0]?.date);
  const isNew = (entry: ChangelogEntry) => !!lastVisit && entry.date > lastVisit.latest;
  const newCount = lastVisit ? allEntries.filter(isNew).length : 0;

  const counts = useMemo(
    () =>
      Object.fromEntries(
        FILTER_ORDER.map((id) => [id, allEntries.filter((e) => e.categories.includes(id)).length]),
      ) as Record<ChangelogCategory, number>,
    [allEntries],
  );

  const entries = useMemo(
    () => (product ? allEntries.filter((e) => e.categories.includes(product)) : allEntries),
    [allEntries, product],
  );
  // Archive counts cover every release in the filter, shown or not.
  const allYears = useMemo(() => groupByYearAndMonth(entries), [entries]);

  const detailedCount = Math.min(entries.length, DETAILED_COUNT);
  const shownCount = Math.min(entries.length, detailedCount + compactLimit);
  const years = useMemo(
    () => groupByYearAndMonth(entries.slice(0, detailedCount)),
    [entries, detailedCount],
  );
  const earlier = entries.slice(detailedCount, shownCount);
  // The archive links to #year-YYYY: a year that starts in the earlier list
  // carries its anchor on its first row there.
  const yearStarts = useMemo(() => {
    const seen = new Set(years.map((y) => y.year));
    const starts = new Set<string>();
    for (const entry of entries.slice(detailedCount)) {
      const year = entry.date.slice(0, 4);
      if (!seen.has(year)) {
        seen.add(year);
        starts.add(entry.slug);
      }
    }
    return starts;
  }, [entries, years, detailedCount]);
  const hiddenCount = entries.length - shownCount;

  const filters: { id: ChangelogCategory | null; label: string; count: number }[] = [
    { id: null, label: "All releases", count: allEntries.length },
    ...FILTER_ORDER.filter((id) => counts[id] > 0).map((id) => ({
      id,
      label: CATEGORY_LABEL[id],
      count: counts[id],
    })),
  ];
  const hrefFor = (id: ChangelogCategory | null) =>
    id ? `/changelog?product=${id}` : "/changelog";

  return (
    <section className="bg-background pb-24 pt-8 sm:pb-32 lg:pt-12">
      <div className="mx-auto grid max-w-[88rem] gap-x-16 px-4 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-10">
        {/* Tablet and mobile: the filter as one scrollable row of chips, and
            the year archive as a quiet line of links under it. */}
        <nav
          aria-label="Filter releases by product"
          className="-mx-4 mb-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden"
        >
          <ul className="flex w-max gap-2">
            {filters.map((f) => (
              <li key={f.label}>
                <a
                  href={hrefFor(f.id)}
                  onClick={select(f.id)}
                  aria-current={product === f.id ? "true" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    product === f.id
                      ? "border-foreground bg-foreground text-primary-foreground"
                      : "border-border text-foreground hover:border-muted-foreground",
                  )}
                >
                  {f.id ? f.label : "All"}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Releases by year" className="mb-8 lg:hidden">
          <ul className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            <li aria-hidden className="text-muted-foreground">
              Jump to
            </li>
            {allYears.map((y) => (
              <li key={y.year}>
                <a
                  href={`#year-${y.year}`}
                  onClick={openYear(y.year)}
                  className="inline-block py-1 font-medium text-foreground tabular-nums decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] hover:underline"
                >
                  {y.year}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Desktop: product filter and year archive, sticky beside the list. */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-10">
            <nav aria-label="Filter releases by product">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Product
              </h2>
              <ul>
                {filters.map((f) => (
                  <li key={f.label}>
                    <a
                      href={hrefFor(f.id)}
                      onClick={select(f.id)}
                      aria-current={product === f.id ? "true" : undefined}
                      className={cn(
                        "-ml-3.5 flex items-baseline justify-between border-l-2 py-1.5 pl-3 text-[0.9375rem] transition-colors",
                        product === f.id
                          ? "border-foreground font-semibold text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {f.label}
                      <span className="text-[0.8125rem] font-normal tabular-nums text-muted-foreground">
                        {f.count}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Releases by year">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Archive
              </h2>
              <ul>
                {allYears.map((y) => (
                  <li key={y.year}>
                    <a
                      href={`#year-${y.year}`}
                      onClick={openYear(y.year)}
                      className="flex items-baseline justify-between py-1.5 text-[0.9375rem] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {y.year}
                      <span className="text-[0.8125rem] tabular-nums text-muted-foreground">
                        {y.count}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </aside>

        <div id="releases" className="scroll-mt-28">
          {newCount > 0 && lastVisit && (
            <p className="relative mb-8 text-[0.9375rem] text-foreground">
              <span
                aria-hidden
                className="absolute -left-2.5 top-1/2 size-1.5 sm:-left-3.5 -translate-y-1/2 rounded-full bg-prism-cyan-500"
              />
              {newCount === 1 ? "1 new release" : `${newCount} new releases`} since your last visit
              on {formatVisitDay(lastVisit.at)}
            </p>
          )}
          <p className="sr-only" aria-live="polite">
            {product
              ? `Showing ${entries.length} releases for ${CATEGORY_LABEL[product]}`
              : `Showing all ${entries.length} releases`}
          </p>

          {/* Spacing between months comes from the parents' space-y, so a
              year boundary gets the same gap as any other month. */}
          <div className="space-y-12">
            {years.map((y) => (
              <div key={y.year} id={`year-${y.year}`} className="scroll-mt-28 space-y-12">
                {y.months.map((m) => (
                  <section key={m.label} aria-label={m.label}>
                    <MonthHeading
                      label={m.label}
                      note={m.entries.length === 1 ? "1 release" : `${m.entries.length} releases`}
                    />
                    <ol>
                      {/* A hairline between releases in a month, none after
                          the last: the next month's heading rule closes it. */}
                      {m.entries.map((entry) => (
                        <li key={entry.slug} className="border-b border-border last:border-b-0">
                          <EntryRow
                            entry={entry}
                            isNew={isNew(entry)}
                            onSelectProduct={selectFromPill}
                          />
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            ))}

            {/* Older releases as one continuous list: a date beside each
                title, no month headings, so the list reads as an index. */}
            {earlier.length > 0 && (
              <section aria-label="Earlier releases" className="pt-8">
                <MonthHeading label="Earlier releases" />
                <ol className="grid gap-x-16 gap-y-12 pt-12 md:grid-cols-2 md:gap-y-16">
                  {earlier.map((entry) => (
                    <li
                      key={entry.slug}
                      id={yearStarts.has(entry.slug) ? `year-${entry.date.slice(0, 4)}` : undefined}
                      className="scroll-mt-28"
                    >
                      <IndexItem entry={entry} isNew={isNew(entry)} />
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {hiddenCount > 0 && (
            <div className="mt-16 flex justify-center md:mt-24">
              <button
                type="button"
                onClick={() => {
                  setFocusSlug(entries[shownCount]?.slug ?? null);
                  setCompactLimit((limit) => limit + COMPACT_STEP);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:border-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                Show more releases
                <span className="font-normal text-muted-foreground tabular-nums">
                  {hiddenCount} older
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function MonthHeading({ label, note }: { label: string; note?: string }) {
  return (
    <div className="flex items-baseline gap-4 border-b border-border-strong pb-3.5">
      <h2 className="font-heading text-xl sm:text-[1.375rem]">{label}</h2>
      {note && <span className="text-[0.8125rem] text-muted-foreground">{note}</span>}
    </div>
  );
}

// An older release in the earlier index: month and products above, the
// title below. An ORM release title loses its "Prisma ORM vX.Y.Z:" prefix,
// and the version joins the ORM label instead. A release not tagged ORM has
// no such label, so it keeps its full title and the version with it.
function IndexItem({ entry, isNew }: { entry: ChangelogEntry; isNew: boolean }) {
  const { title, ormVersion } = entry.categories.includes("orm")
    ? splitReleaseTitle(entry.title)
    : { title: entry.title, ormVersion: undefined };
  const products = sortCategories(entry.categories)
    .filter((id) => id !== "platform")
    .map((id) => (id === "orm" && ormVersion ? `ORM ${ormVersion}` : CATEGORY_LABEL[id]))
    .join(", ");

  return (
    <article id={`log${entry.slug}`} className="group/release scroll-mt-28">
      <div className="relative mb-1 flex min-h-7 items-center gap-2">
        {isNew && <NewDot />}
        {/* One quiet line, month first: the title is the only dark text in
            the item, and the products read as detail. */}
        <p className="text-[0.8125rem] text-muted-foreground">
          <time dateTime={entry.date}>{entry.monthLabel}</time>
          {products && <> · {products}</>}
        </p>
        <CopyLinkButton
          href={entry.href}
          label={`Copy link to ${title}`}
          className="-my-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/release:opacity-100"
        />
      </div>
      <h3 className="max-w-[34ch] text-balance font-heading text-lg leading-snug">
        <a
          href={entry.href}
          className="decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] hover:underline"
        >
          {title}
        </a>
      </h3>
    </article>
  );
}

function EntryRow({
  entry,
  isNew,
  onSelectProduct,
}: {
  entry: ChangelogEntry;
  isNew: boolean;
  onSelectProduct: (id: ChangelogCategory) => void;
}) {
  const anchor = `log${entry.slug}`;
  const showHighlights = entry.highlights.length >= 2;

  return (
    <article
      id={anchor}
      className="group/release grid scroll-mt-28 gap-x-8 gap-y-2 py-8 md:grid-cols-[10.5rem_minmax(0,1fr)]"
    >
      {/* Plain text: the entry page is the release's permalink (the title
          links there), and the article's id keeps /changelog#log<slug> links
          landing here. */}
      <div className="relative -mt-0.5 flex items-center gap-2 self-start">
        {isNew && <NewDot />}
        <time
          dateTime={entry.date}
          className="whitespace-nowrap text-sm font-semibold text-foreground"
        >
          {entry.dateLabel}
        </time>
        <CopyLinkButton
          href={entry.href}
          label={`Copy link to ${entry.title}`}
          className="-ml-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/release:opacity-100"
        />
      </div>

      <div>
        <h3 className="max-w-[38ch] text-balance font-heading text-xl leading-snug sm:text-[1.375rem]">
          <a
            href={entry.href}
            className="decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] hover:underline"
          >
            {entry.title}
          </a>
        </h3>
        <ChangelogProductPills
          categories={entry.categories}
          className="mt-3"
          linked
          onSelect={onSelectProduct}
        />

        {showHighlights ? (
          <ul className="mt-4 space-y-1">
            {entry.highlights.map((h) => (
              <li key={h.id}>
                <a
                  href={`${entry.href}#${h.id}`}
                  className="group grid grid-cols-[1rem_minmax(0,1fr)] gap-2.5 py-0.5 text-[0.9375rem] leading-relaxed text-foreground transition-colors"
                >
                  <ArrowRight
                    aria-hidden
                    className="mt-[0.4rem] size-3.5 text-muted-foreground/60 transition-colors group-hover:text-foreground"
                  />
                  <span className="text-pretty decoration-prism-cyan-400/60 decoration-[1.5px] underline-offset-[3.5px] group-hover:underline">
                    {h.text}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          entry.description && (
            <p className="mt-3 line-clamp-2 max-w-[60ch] text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
              {entry.description}
            </p>
          )
        )}

        {/* Eclipse's `link` button (ink text, spectrum underline on hover),
            drawn with the site's own classes: this app doesn't build the
            Eclipse tokens its Button relies on. */}
        <a
          href={entry.href}
          className="mt-4 inline-flex w-fit py-1 text-sm font-semibold text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="spectrum-underline">Read the full release</span>
          <span className="sr-only">: {entry.title}</span>
        </a>
      </div>
    </article>
  );
}
