import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { siteConfig } from "@/lib/config";
import { formatStarCount, getGitHubStars, getLiveProof } from "@/lib/github-stars";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

type NextRequestInit = RequestInit & { next?: { revalidate?: number } };

function respondWith(body: unknown, init: ResponseInit = { status: 200 }) {
  const calls: { url: string; init?: NextRequestInit }[] = [];
  globalThis.fetch = (async (url: string, requestInit?: NextRequestInit) => {
    calls.push({ url: String(url), init: requestInit });
    return new Response(JSON.stringify(body), init);
  }) as typeof fetch;
  return calls;
}

const floor = siteConfig.proof.find((entry) => entry.id === "github-stars")?.stat;

test("reads the star count of prisma/orm, revalidated hourly", async () => {
  const calls = respondWith({ stargazers_count: 47821 });
  assert.equal(await getGitHubStars(), 47821);
  assert.equal(calls[0]?.url, "https://api.github.com/repos/prisma/orm");
  assert.equal(calls[0]?.init?.next?.revalidate, 3600);
});

test("returns null when GitHub rate-limits or errors", async () => {
  respondWith({ message: "API rate limit exceeded" }, { status: 403 });
  assert.equal(await getGitHubStars(), null);
});

test("returns null for a payload without a usable count", async () => {
  for (const body of [{}, { stargazers_count: "47821" }, { stargazers_count: 0 }, null]) {
    respondWith(body);
    assert.equal(await getGitHubStars(), null, JSON.stringify(body));
  }
});

test("returns null when the request throws", async () => {
  globalThis.fetch = (async () => {
    throw new Error("network down");
  }) as typeof fetch;
  assert.equal(await getGitHubStars(), null);
});

test("formats the count with thousands separators", () => {
  assert.equal(formatStarCount(47821), "47,821");
  assert.equal(formatStarCount(1234567), "1,234,567");
});

test("the proof line shows the exact live count and leaves other entries alone", async () => {
  respondWith({ stargazers_count: 47821 });
  const proof = await getLiveProof();
  assert.deepEqual(
    proof.map(({ id, stat }) => [id, stat]),
    siteConfig.proof.map(({ id, stat }) => [id, id === "github-stars" ? "47,821" : stat]),
  );
});

test("the proof line falls back to the rounded floor when GitHub is unavailable", async () => {
  respondWith({}, { status: 503 });
  const stars = (await getLiveProof()).find((entry) => entry.id === "github-stars");
  assert.ok(floor);
  assert.equal(stars?.stat, floor);
});
