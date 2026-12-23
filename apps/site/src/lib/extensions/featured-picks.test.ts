import assert from "node:assert/strict";
import test from "node:test";
import { extensions, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { byDownloads, isNewListing, PARTNER_SLUGS, pickFeatured } from "./featured-picks";

const entry = (slug: string, addedAt = "2026-01-01", name = slug) =>
  ({ slug, name, package: `pkg-${slug}`, level: "ga", addedAt }) as ExtensionEntry;

const slugs = (entries: ExtensionEntry[]) => entries.map((e) => e.slug);
const OLD = ["a", "b", "c", "d", "e"].map((slug) => entry(slug));

test("a listing is new for its first fourteen days", () => {
  const listed = entry("x", "2026-12-15");
  assert.equal(isNewListing(listed, new Date("2026-12-15T00:00:00Z")), true);
  assert.equal(isNewListing(listed, new Date("2026-12-28T23:59:00Z")), true);
  assert.equal(isNewListing(listed, new Date("2026-12-29T00:00:00Z")), false);
  assert.equal(isNewListing(listed, new Date("2026-12-14T00:00:00Z")), false);
});

test("new listings are featured first, newest first, and the rest fill in by turn", () => {
  const now = new Date("2026-12-21T12:00:00Z");
  const picks = pickFeatured([...OLD, entry("new", "2026-12-15")], now);
  assert.equal(picks.length, 3);
  assert.equal(picks[0].slug, "new");
  assert.equal(new Set(slugs(picks)).size, 3);

  const four = ["n1", "n2", "n3", "n4"].map((slug, i) => entry(slug, `2026-12-1${i + 5}`));
  assert.deepEqual(slugs(pickFeatured([...OLD, ...four], now)), ["n4", "n3", "n2"]);
});

test("with nothing new, every extension gets the same number of turns", () => {
  const counts = new Map<string, number>();
  // Five extensions, three slots: over five weeks each is featured three times.
  for (let week = 0; week < 5; week++) {
    const now = new Date(Date.UTC(2027, 0, 4 + week * 7, 12));
    const picks = pickFeatured(OLD, now);
    assert.equal(new Set(slugs(picks)).size, 3);
    for (const pick of picks) counts.set(pick.slug, (counts.get(pick.slug) ?? 0) + 1);
  }
  assert.deepEqual([...counts.values()], [3, 3, 3, 3, 3]);
});

test("the turn holds for a whole week and moves on Monday", () => {
  const monday = pickFeatured(OLD, new Date("2027-01-04T00:00:00Z"));
  const sunday = pickFeatured(OLD, new Date("2027-01-10T23:59:00Z"));
  const nextMonday = pickFeatured(OLD, new Date("2027-01-11T00:00:00Z"));
  assert.deepEqual(slugs(monday), slugs(sunday));
  assert.notDeepEqual(slugs(monday), slugs(nextMonday));
});

test("fewer extensions than slots features all of them once", () => {
  assert.deepEqual(slugs(pickFeatured([entry("a"), entry("b")], new Date("2027-01-04"))).sort(), [
    "a",
    "b",
  ]);
});

test("only Generally Available extensions are featured, even when others are newer", () => {
  const levels = ["release-candidate", "preview", "early-access"] as const;
  const others = levels.map((level, index) => ({ ...entry(`x${index}`, "2026-12-20"), level }));
  const now = new Date("2026-12-21T12:00:00Z");

  const full = pickFeatured([...others, ...OLD], now);
  assert.equal(full.length, 3);
  assert.ok(full.every(({ level }) => level === "ga"));

  assert.deepEqual(slugs(pickFeatured([...others, entry("a")], now)), ["a"]);
  assert.deepEqual(pickFeatured(others, now), []);
});

test("the real directory features our partners, and otherwise only Generally Available extensions, all year", () => {
  for (let week = 0; week < 52; week++) {
    const picks = pickFeatured(extensions, new Date(Date.UTC(2026, 11, 23 + week * 7)));
    assert.deepEqual(slugs(picks.slice(0, PARTNER_SLUGS.length)), PARTNER_SLUGS);
    assert.equal(picks.length, 3);
    assert.ok(picks.slice(PARTNER_SLUGS.length).every(({ level }) => level === "ga"));
  }
});

test("extensions that share a package take one featured place at a time", () => {
  const shared = (slug: string, addedAt?: string) => ({
    ...entry(slug, addedAt),
    package: "contrib",
  });
  const now = new Date("2026-12-21T12:00:00Z");
  const fresh = ["s1", "s2", "s3"].map((slug) => shared(slug, "2026-12-20"));
  const picks = pickFeatured([...fresh, entry("new", "2026-12-15"), ...OLD], now);
  assert.deepEqual(slugs(picks).slice(0, 2), ["s1", "new"]);
  assert.equal(picks.filter((pick) => pick.package === "contrib").length, 1);
  assert.equal(picks.length, 3);

  const old = [
    ...["a1", "a2", "a3"].map((slug) => shared(slug)),
    ...["b", "c", "d"].map((slug) => entry(slug)),
  ];
  const featured = new Set<string>();
  for (let week = 0; week < 12; week++) {
    const picks = pickFeatured(old, new Date(Date.UTC(2027, 0, 4 + week * 7, 12)));
    assert.equal(new Set(picks.map((pick) => pick.package)).size, 3);
    for (const pick of picks) featured.add(pick.slug);
  }
  assert.deepEqual([...featured].sort(), ["a1", "a2", "a3", "b", "c", "d"]);

  const two = new Set<string>();
  for (let week = 0; week < 6; week++) {
    const now = new Date(Date.UTC(2027, 0, 4 + week * 7, 12));
    for (const pick of pickFeatured(old.slice(0, 4), now)) two.add(pick.slug);
  }
  assert.deepEqual([...two].sort(), ["a1", "a2", "a3", "b"]);
});

test("listings sort by downloads, unknown counts last, then by name", () => {
  const list = [entry("low", undefined, "Low"), entry("none", undefined, "Alpha"), entry("high")];
  const sorted = [...list].sort(byDownloads({ "pkg-low": 10, "pkg-high": 500 }));
  assert.deepEqual(slugs(sorted), ["high", "low", "none"]);
});

test("our partners' extensions come first, whatever their level, and leave the rest of the row to others", () => {
  const partners = ["paradedb", "cipherstash"].map((slug) => ({
    ...entry(slug),
    level: "early-access" as const,
  }));
  const picks = slugs(pickFeatured([...OLD, ...partners], new Date("2027-01-04")));
  assert.deepEqual(picks.slice(0, 2), ["cipherstash", "paradedb"]);
  assert.equal(picks.length, 3);
  assert.ok(OLD.some(({ slug }) => slug === picks[2]));
});
