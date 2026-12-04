import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
// Next's own compiled path-to-regexp: the same compiler that turns a proxy
// matcher `source` into a regex at build time.
// @ts-expect-error No types ship for the compiled copy.
import pathToRegexpModule from "next/dist/compiled/path-to-regexp/index.js";
import { NextRequest, type NextFetchEvent } from "next/server";

import { getAnswerEntries } from "./answer-page-content";

// Agent Front reads its key at module load and reports when it has one. Make
// sure importing the proxy here can never send an event to ora.
for (const name of ["ORA_INGEST_KEY", "ORA_KEY", "ORA_DOMAIN_ID", "ORA_SALT"]) {
  delete process.env[name];
}
const { config, proxy } = await import("@/proxy");

const { pathToRegexp } = pathToRegexpModule as {
  pathToRegexp: (source: string) => RegExp;
};

type MatcherEntry = {
  source: string;
  missing: { type: string; key: string; value?: string }[];
};

const entries = config.matcher as MatcherEntry[];
/** Every page request without `rsc`. */
const pageEntry = entries[0];
/** The App Router's own fetch of `/`, for the homepage A/B test. */
const homeFetchEntry = entries[1] as unknown as Record<string, unknown>;
const siteRoot = new URL("../..", import.meta.url).pathname;

function matchesPath(pathname: string) {
  return entries.some((entry) => pathToRegexp(entry.source).test(pathname));
}

test("every matcher entry is a valid path-to-regexp source", () => {
  assert.ok(entries.length > 0);
  for (const entry of entries) {
    assert.doesNotThrow(() => pathToRegexp(entry.source), entry.source);
  }
});

test("matches pages in all three zones, and the files agents ask for", () => {
  for (const pathname of [
    "/",
    "/pricing",
    "/orm/",
    "/docs",
    "/docs/orm/overview",
    "/docs/orm/v7/reference/prisma-client-reference",
    "/blog",
    "/blog/some-post",
    "/api/search",
    // What ora may manage under Autopilot, and its status page.
    "/robots.txt",
    "/llms.txt",
    "/agents.md",
    "/openapi.json",
    "/.well-known/agent-skills/prisma/SKILL.md",
    "/pricing.md",
    "/docs/orm/overview.md",
    "/__ora/status",
    // A dot in the path is not a file extension.
    "/docs/orm/v7.2/overview",
    "/sitemap.xml",
  ]) {
    assert.ok(matchesPath(pathname), `${pathname} should reach the proxy`);
  }
});

test("never matches framework or static asset paths", () => {
  for (const pathname of [
    "/_next/static/chunks/main.js",
    "/_next/image",
    "/site-static/_next/static/chunks/main.js",
    "/site-static/_next/image",
    "/docs-static/_next/static/css/app.css",
    "/blog-static/_next/static/media/font.woff2",
    "/favicon.ico",
    "/icon.svg",
    "/apple-icon.png",
    "/og/pricing/image.png",
    "/listings/homepage.png",
    "/listings/orm.png",
    "/listings/postgres.png",
    "/listings/compute.png",
    "/listings/console-usage.png",
    "/listings/console-workspace.png",
    "/docs/img/diagram.webp",
    "/blog/some-post/imgs/hero.jpg",
  ]) {
    assert.ok(!matchesPath(pathname), `${pathname} should not reach the proxy`);
  }
});

test("the excluded extensions are exactly the ones Agent Front never reports", () => {
  // The matcher may only skip what `shouldRecord` in agent-front.ts would drop
  // anyway. If ora changes that list in a newer file, this says so.
  const agentFrontSource = readFileSync(join(siteRoot, "src/agent-front.ts"), "utf8");
  const block = agentFrontSource.match(
    /const ASSET_EXTENSIONS = (?:\/\* @__PURE__ \*\/ )?new Set\(\[([\s\S]*?)\]\)/,
  )?.[1];
  assert.ok(block, "expected ASSET_EXTENSIONS in src/agent-front.ts");
  const reported = [...block.matchAll(/"([^"]+)"/g)].map((match) => match[1]);

  const alternation = pageEntry.source.match(/\\\.\(\?:([^)]+)\)\$/)?.[1];
  assert.ok(alternation, `expected an extension alternation in ${pageEntry.source}`);
  assert.deepEqual(alternation.split("|").sort(), [...reported].sort());
});

test("App Router fetches skip the proxy, except for the homepage", () => {
  // Soft navigations and <Link> prefetches carry `rsc`. Agent Front does not
  // count them, so the page entry leaves them out. The one exception is `/`:
  // the homepage A/B test has to give those fetches the visitor's variant.
  assert.deepEqual(pageEntry.missing, [{ type: "header", key: "rsc" }]);
  assert.equal(entries.length, 2);
  assert.deepEqual(homeFetchEntry, { source: "/", has: [{ type: "header", key: "rsc" }] });
});

// --- the containment boundary, now that the matcher is no longer it ---------

const event = { waitUntil() {} } as unknown as NextFetchEvent;

function request(pathname: string, headers: Record<string, string> = {}, method = "GET") {
  return new NextRequest(`https://www.prisma.io${pathname}`, { headers, method });
}

test("an agent asking for a marketing page is rewritten to its Markdown", async () => {
  const response = await proxy(request("/pricing", { accept: "text/markdown" }), event);
  const rewrite = response.headers.get("x-middleware-rewrite");
  assert.ok(rewrite, "expected a rewrite");
  assert.equal(new URL(rewrite, "https://www.prisma.io").pathname, "/llms.mdx/pricing");
  assert.equal(response.headers.get("x-prisma-agent-markdown"), "accept");
  assert.equal(response.headers.get("vary"), "Accept, User-Agent");
});

test("an agent user agent on a marketing page is rewritten to its Markdown", async () => {
  for (const userAgent of [
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
    "Mozilla/5.0 (compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
    // The user-triggered fetchers, as their vendors document them.
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)",
    // Meta documents both forms.
    "meta-externalfetcher/1.1 (+/documentation/sharing/webmasters/web-crawlers)",
    "meta-externalfetcher/1.1",
    "Mozilla/5.0 (compatible; Google-Gemini-CLI/1.0; +https://github.com/google-gemini/gemini-cli)",
  ]) {
    const response = await proxy(request("/pricing", { "user-agent": userAgent }), event);
    const rewrite = response.headers.get("x-middleware-rewrite");
    assert.ok(rewrite, `${userAgent} should be rewritten`);
    assert.equal(new URL(rewrite, "https://www.prisma.io").pathname, "/llms.mdx/pricing");
    assert.equal(response.headers.get("x-prisma-agent-markdown"), "user-agent", userAgent);
    assert.equal(response.headers.get("vary"), "Accept, User-Agent", userAgent);
  }
});

test("browsers, search engines and the vendors' other crawlers get the HTML", async () => {
  for (const userAgent of [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; OAI-AdsBot/1.0; +https://openai.com/bot)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-Index/1.0; +https://docs.mistral.ai/robots)",
    "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/web-crawlers)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/web-crawlers)",
    "Google-Agent/1.0",
  ]) {
    const response = await proxy(request("/pricing", { "user-agent": userAgent }), event);
    const label = userAgent || "(empty user agent)";
    assert.equal(response.headers.get("x-middleware-next"), "1", label);
    assert.equal(response.headers.get("x-middleware-rewrite"), null, label);
    assert.equal(response.headers.get("vary"), "Accept", label);
  }
});

test("a browser on a marketing page passes through with Vary: Accept", async () => {
  const response = await proxy(request("/pricing", { accept: "text/html" }), event);
  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(response.headers.get("x-middleware-rewrite"), null);
  assert.equal(response.headers.get("vary"), "Accept");
});

test("everything outside the registered pages passes through untouched, agent or not", async () => {
  const headerSets: Record<string, string>[] = [
    { accept: "text/markdown" },
    { "user-agent": "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)" },
    { accept: "text/html" },
  ];

  for (const pathname of [
    "/docs",
    "/docs/orm/overview",
    "/blog/some-post",
    "/api/search",
    "/llms.txt",
    "/pricing.md",
    "/llms.mdx/pricing",
    "/changelog",
    "/pricing/enterprise",
  ]) {
    for (const headers of headerSets) {
      const response = await proxy(request(pathname, headers), event);
      assert.equal(response.headers.get("x-middleware-next"), "1", pathname);
      assert.equal(response.headers.get("x-middleware-rewrite"), null, pathname);
      assert.equal(response.headers.get("vary"), null, pathname);
      assert.equal(response.headers.get("x-md-probe"), null, pathname);
    }
  }
});

test("MCP protocol traffic on /mcp is never rewritten", async () => {
  const post = await proxy(
    request(
      "/mcp",
      { accept: "application/json, text/event-stream", "user-agent": "Cursor/1.0" },
      "POST",
    ),
    event,
  );
  assert.equal(post.headers.get("x-middleware-rewrite"), null);

  const stream = await proxy(
    request("/mcp", { accept: "text/event-stream", "user-agent": "Cursor/1.0" }),
    event,
  );
  assert.equal(stream.headers.get("x-middleware-rewrite"), null);
});

test("/__ora/status answers with configuration and no key", async () => {
  const response = await proxy(request("/__ora/status"), event);
  assert.equal(response.status, 200);
  const body = (await response.json()) as Record<string, unknown>;
  assert.equal(body.reporting, false);
  assert.equal(body.autopilot, false);
  assert.ok(!JSON.stringify(body).includes("ora_sk"));
});

// --- the blog's link tag: ?from_theconsensus ---------------------------------

function assertPassesThrough(response: Response, label: string) {
  assert.equal(response.status, 200, label);
  assert.equal(response.headers.get("location"), null, label);
  assert.equal(response.headers.get("x-middleware-next"), "1", label);
}

test("a tagged blog URL gets a 308 to the same URL without the tag", async () => {
  for (const [tagged, clean] of [
    ["/blog?from_theconsensus=1", "/blog"],
    ["/blog/some-post?from_theconsensus=1", "/blog/some-post"],
    ["/blog/some-post.md?from_theconsensus=1", "/blog/some-post.md"],
    ["/blog/some-post?from_theconsensus", "/blog/some-post"],
    ["/blog/some-post?from_theconsensus=0", "/blog/some-post"],
    ["/blog/some-post?from_theconsensus=1&from_theconsensus=2", "/blog/some-post"],
  ]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await proxy(request(tagged, {}, method), event);
      assert.equal(response.status, 308, `${method} ${tagged}`);
      assert.equal(
        response.headers.get("location"),
        `https://www.prisma.io${clean}`,
        `${method} ${tagged}`,
      );
      assert.equal(response.headers.get("x-middleware-next"), null, `${method} ${tagged}`);
    }
  }
});

test("agents get the redirect too, and the clean URL then serves them as usual", async () => {
  for (const [label, headers] of [
    ["Accept: text/markdown", { accept: "text/markdown" }],
    [
      "ChatGPT-User",
      {
        "user-agent":
          "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
      },
    ],
    [
      "Googlebot",
      { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
    ],
  ] as [string, Record<string, string>][]) {
    const tagged = await proxy(request("/blog/some-post?from_theconsensus=1", headers), event);
    assert.equal(tagged.status, 308, label);
    assert.equal(tagged.headers.get("location"), "https://www.prisma.io/blog/some-post", label);

    const clean = await proxy(request("/blog/some-post", headers), event);
    assertPassesThrough(clean, label);
  }
});

test("only the tag leaves the query: every other parameter stays, in order", async () => {
  const response = await proxy(
    request("/blog/some-post?utm_source=a&from_theconsensus=1&ref=b&ref=c"),
    event,
  );
  assert.equal(response.status, 308);
  assert.equal(
    response.headers.get("location"),
    "https://www.prisma.io/blog/some-post?utm_source=a&ref=b&ref=c",
  );
});

test("nothing else redirects: other parameters, other paths and other methods", async () => {
  for (const pathname of [
    "/blog",
    "/blog/some-post",
    "/blog/some-post?utm_source=a&ref=b",
    "/blog/some-post?from_theconsensus_v2=1",
    "/blog/some-post?ref=from_theconsensus",
    "/blogroll?from_theconsensus=1",
    "/pricing/enterprise?from_theconsensus=1",
    "/docs/orm/overview?from_theconsensus=1",
    "/?from_theconsensus=1",
  ]) {
    assertPassesThrough(await proxy(request(pathname), event), pathname);
  }

  for (const method of ["POST", "PUT", "DELETE", "OPTIONS"]) {
    assertPassesThrough(
      await proxy(request("/blog/some-post?from_theconsensus=1", {}, method), event),
      method,
    );
  }
});

// --- product guides: /postgres/<slug> and /compute/<slug> --------------------

const answerUrls = getAnswerEntries().map((entry) => entry.url);

/** The same user agents and Accept values the blog's post URLs answer Markdown to. */
const AGENT_REQUESTS: [string, Record<string, string>][] = [
  [
    "ChatGPT-User",
    {
      "user-agent":
        "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
    },
  ],
  [
    "Claude-User",
    { "user-agent": "Mozilla/5.0 (compatible; Claude-User/1.0; +Claude-User@anthropic.com)" },
  ],
  ["PerplexityBot", { "user-agent": "Mozilla/5.0 (compatible; PerplexityBot/1.0)" }],
  [
    "Perplexity-User",
    {
      "user-agent":
        "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
    },
  ],
  ["Accept: text/markdown", { accept: "text/markdown" }],
];

const HTML_REQUESTS: [string, Record<string, string>][] = [
  [
    "browser",
    {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  ],
  [
    "Googlebot",
    { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
  ],
  [
    "bingbot",
    { "user-agent": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" },
  ],
  [
    "OAI-SearchBot",
    {
      "user-agent":
        "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
    },
  ],
];

test("agents asking for a guide are rewritten to its Markdown", async () => {
  for (const url of answerUrls) {
    for (const [label, headers] of AGENT_REQUESTS) {
      const response = await proxy(request(url, headers), event);
      const rewrite = response.headers.get("x-middleware-rewrite");
      assert.ok(rewrite, `${label} on ${url} should be rewritten`);
      assert.equal(new URL(rewrite, "https://www.prisma.io").pathname, `/llms.mdx${url}`);
      assert.equal(
        response.headers.get("x-prisma-agent-markdown"),
        headers.accept ? "accept" : "user-agent",
        `${label} on ${url}`,
      );
      assert.equal(response.headers.get("vary"), "Accept, User-Agent", `${label} on ${url}`);
    }
  }
});

test("browsers and search crawlers get a guide's HTML, with Vary: Accept", async () => {
  for (const url of answerUrls) {
    for (const [label, headers] of HTML_REQUESTS) {
      const response = await proxy(request(url, headers), event);
      assert.equal(response.headers.get("x-middleware-next"), "1", `${label} on ${url}`);
      assert.equal(response.headers.get("x-middleware-rewrite"), null, `${label} on ${url}`);
      assert.equal(response.headers.get("vary"), "Accept", `${label} on ${url}`);
    }
  }
});

test("the guide indexes and the HIPAA page are left alone, agent or not", async () => {
  for (const pathname of ["/postgres/guides", "/compute/guides", "/postgres/hipaa"]) {
    for (const [label, headers] of [...AGENT_REQUESTS, ...HTML_REQUESTS]) {
      const response = await proxy(request(pathname, headers), event);
      assert.equal(response.headers.get("x-middleware-rewrite"), null, `${label} on ${pathname}`);
      assert.equal(response.headers.get("vary"), null, `${label} on ${pathname}`);
    }
  }
});

test("a non-GET request to a guide is never rewritten", async () => {
  const [url] = answerUrls;
  const response = await proxy(request(url, { accept: "text/markdown" }, "POST"), event);
  assert.equal(response.headers.get("x-middleware-rewrite"), null);
});

// --- the homepage hero A/B test (lib/homepage-experiment.ts) -----------------

const BROWSER = {
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

function rewrittenTo(response: Response) {
  const rewrite = response.headers.get("x-middleware-rewrite");
  return rewrite ? new URL(rewrite, "https://www.prisma.io").pathname : null;
}

test("the homepage test group is rewritten to the test build, the control group is not", async () => {
  const inTest = await proxy(request("/", { ...BROWSER, cookie: "prisma_home_hero=test" }), event);
  assert.equal(rewrittenTo(inTest), "/variants/homepage-b");
  assert.equal(inTest.headers.get("x-prisma-home-variant"), "test");
  const resent = inTest.headers.get("set-cookie") ?? "";
  assert.match(resent, /^prisma_home_hero=test;/, "a stored variant is re-sent");
  assert.doesNotMatch(resent, /HttpOnly/i, "so an old HttpOnly cookie becomes readable");
  assert.equal(inTest.headers.get("vary"), "Accept");

  const control = await proxy(
    request("/", { ...BROWSER, cookie: "prisma_home_hero=control" }),
    event,
  );
  assert.equal(rewrittenTo(control), null);
  assert.equal(control.headers.get("x-middleware-next"), "1");
  assert.equal(control.headers.get("x-prisma-home-variant"), "control");
});

test("a new homepage visitor gets a variant cookie that matches the page they get", async () => {
  const seen = new Set<string>();
  for (let i = 0; i < 40 && seen.size < 2; i++) {
    const response = await proxy(request("/", BROWSER), event);
    const variant = response.headers.get("x-prisma-home-variant");
    assert.ok(variant === "control" || variant === "test");
    seen.add(variant);
    const cookie = response.headers.get("set-cookie") ?? "";
    assert.match(cookie, new RegExp(`^prisma_home_hero=${variant};`));
    assert.match(cookie, /Max-Age=5184000/);
    assert.doesNotMatch(cookie, /HttpOnly/i, "the page reads it to label events");
    assert.match(cookie, /SameSite=lax/i);
    assert.equal(rewrittenTo(response), variant === "test" ? "/variants/homepage-b" : null);
  }
  assert.equal(seen.size, 2, "both variants should come up");
});

test("search crawlers get the current homepage and no cookie", async () => {
  const response = await proxy(
    request("/", {
      "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      cookie: "prisma_home_hero=test",
    }),
    event,
  );
  assert.equal(rewrittenTo(response), null);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("?ab= forces a homepage variant for QA and stores it", async () => {
  const forced = await proxy(
    request("/?ab=b", { ...BROWSER, cookie: "prisma_home_hero=control" }),
    event,
  );
  assert.equal(rewrittenTo(forced), "/variants/homepage-b");
  assert.match(forced.headers.get("set-cookie") ?? "", /^prisma_home_hero=test;/);

  const back = await proxy(
    request("/?ab=a", { ...BROWSER, cookie: "prisma_home_hero=test" }),
    event,
  );
  assert.equal(rewrittenTo(back), null);
  assert.match(back.headers.get("set-cookie") ?? "", /^prisma_home_hero=control;/);
});

test("the test build is never served at its own address", async () => {
  for (const pathname of ["/variants/homepage-b", "/variants/homepage-b?ab=b", "/variants/x"]) {
    const response = await proxy(request(pathname, BROWSER), event);
    assert.equal(response.status, 308, pathname);
    assert.equal(response.headers.get("location"), "https://www.prisma.io/", pathname);
  }
});

test("an agent asking for the homepage gets its Markdown, whatever its cookie", async () => {
  const response = await proxy(
    request("/", { accept: "text/markdown", cookie: "prisma_home_hero=test" }),
    event,
  );
  assert.equal(rewrittenTo(response), "/llms.mdx/index");
  assert.equal(response.headers.get("x-prisma-home-variant"), null);
});

test("the experiment runs on / only", async () => {
  for (const pathname of ["/pricing", "/orm", "/postgres"]) {
    const response = await proxy(
      request(pathname, { ...BROWSER, cookie: "prisma_home_hero=test" }),
      event,
    );
    assert.equal(rewrittenTo(response), null, pathname);
    assert.equal(response.headers.get("x-prisma-home-variant"), null, pathname);
  }
});

test("a Composer build serves the current homepage, cacheable, with no cookie", async () => {
  // The Composer gateway caches HTML by URL and never caches a response that
  // sets a cookie, so the experiment stays off there (see homepageExperiment).
  process.env.COMPOSER_BUILD = "1";
  try {
    for (const cookie of ["", "prisma_home_hero=test"]) {
      const response = await proxy(request("/", { ...BROWSER, cookie }), event);
      assert.equal(rewrittenTo(response), null, cookie);
      assert.equal(response.headers.get("set-cookie"), null, cookie);
      assert.equal(response.headers.get("x-prisma-home-variant"), null, cookie);
      assert.equal(response.headers.get("x-middleware-next"), "1", cookie);
    }
  } finally {
    delete process.env.COMPOSER_BUILD;
  }
});
