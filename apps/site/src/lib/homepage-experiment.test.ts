import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  assignVariant,
  isBot,
  isExperimentEnabled,
  parseVariant,
  shouldReportExposure,
  TEST_PATH,
  TEST_PATH_PREFIX,
} from "./homepage-experiment";
import { homepageVariantProperties, rememberHomepageVariant } from "./homepage-experiment-client";
import { collectPageRoutes } from "./sitemap-routes";

const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

test("a new visitor is split by the random number and gets a cookie", () => {
  assert.deepEqual(assignVariant({ cookie: null, qa: null, userAgent: CHROME, random: 0.1 }), {
    variant: "control",
    setCookie: true,
    forced: false,
  });
  assert.deepEqual(assignVariant({ cookie: null, qa: null, userAgent: IPHONE, random: 0.7 }), {
    variant: "test",
    setCookie: true,
    forced: false,
  });
});

test("a returning visitor keeps their variant and gets no new cookie", () => {
  for (const variant of ["control", "test"] as const) {
    for (const random of [0, 0.49, 0.5, 0.99]) {
      assert.deepEqual(assignVariant({ cookie: variant, qa: null, userAgent: CHROME, random }), {
        variant,
        setCookie: false,
        forced: false,
      });
    }
  }
});

test("a cookie value the proxy never writes is replaced", () => {
  for (const cookie of ["b", "B", "TEST", "", "garbage"]) {
    const assignment = assignVariant({ cookie, qa: null, userAgent: CHROME, random: 0.2 });
    assert.equal(assignment.variant, "control", cookie);
    assert.equal(assignment.setCookie, true, cookie);
  }
});

test("?ab= forces a variant and stores it unless it is already stored", () => {
  for (const [qa, variant] of [
    ["b", "test"],
    ["test", "test"],
    ["B", "test"],
    ["a", "control"],
    ["control", "control"],
  ] as const) {
    assert.deepEqual(assignVariant({ cookie: null, qa, userAgent: CHROME, random: 0.9 }), {
      variant,
      setCookie: true,
      forced: true,
    });
  }
  assert.deepEqual(assignVariant({ cookie: "test", qa: "b", userAgent: CHROME, random: 0 }), {
    variant: "test",
    setCookie: false,
    forced: true,
  });
  // An unknown value is ignored.
  assert.equal(
    assignVariant({ cookie: "test", qa: "c", userAgent: CHROME, random: 0 }).variant,
    "test",
  );
});

test("crawlers get the current homepage and no cookie, unless forced for QA", () => {
  for (const userAgent of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "WhatsApp/2.24.25.79 A",
    "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
    "curl/8.7.1",
    "",
    null,
  ]) {
    assert.equal(isBot(userAgent), true, String(userAgent));
    assert.deepEqual(assignVariant({ cookie: "test", qa: null, userAgent, random: 0.9 }), {
      variant: "control",
      setCookie: false,
      forced: false,
    });
  }
  assert.equal(
    assignVariant({ cookie: null, qa: "b", userAgent: "curl/8.7.1", random: 0 }).variant,
    "test",
  );
});

test("browsers are not mistaken for crawlers", () => {
  for (const userAgent of [
    CHROME,
    IPHONE,
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  ]) {
    assert.equal(isBot(userAgent), false, userAgent);
  }
});

test("parseVariant accepts the full keys and a/b only", () => {
  assert.equal(parseVariant("control"), "control");
  assert.equal(parseVariant("A"), "control");
  assert.equal(parseVariant("test"), "test");
  assert.equal(parseVariant("b"), "test");
  assert.equal(parseVariant("c"), null);
  assert.equal(parseVariant(undefined), null);
});

test("the test build is in the app tree but not in the sitemap's routes", async () => {
  const appDirectory = path.join(process.cwd(), "src", "app");
  const page = readFileSync(path.join(appDirectory, "variants", "[variant]", "page.tsx"), "utf8");
  assert.ok(page.includes("homePageMetadata"), "the test build must use the homepage metadata");
  assert.ok(!/robots\s*:/.test(page), "the test build must not set robots: it is served at /");

  const routes = await collectPageRoutes(appDirectory);
  assert.ok(routes.some((route) => route.pathname === "/"));
  assert.ok(
    !routes.some((route) => route.pathname.startsWith(TEST_PATH_PREFIX)),
    "no /variants route in the sitemap",
  );
  assert.ok(TEST_PATH.startsWith(TEST_PATH_PREFIX));
});

test("a homepage load reports its exposure unless it is a ?ab= QA visit", () => {
  for (const search of ["", "?utm_source=newsletter", "?from=docs&ref=x", "?abc=1"]) {
    assert.equal(shouldReportExposure(search), true, search);
  }
  for (const search of ["?ab=b", "?ab=a", "?ab=test", "?ab=", "?ab", "?utm_source=x&ab=control"]) {
    assert.equal(shouldReportExposure(search), false, search);
  }
});

test("?ab= accepts only its own four values, never an inherited key", () => {
  for (const qa of ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"]) {
    assert.equal(parseVariant(qa), null, qa);
    const assignment = assignVariant({ cookie: "control", qa, userAgent: CHROME, random: 0.9 });
    assert.deepEqual(assignment, { variant: "control", setCookie: false, forced: false }, qa);
  }
});

test("the experiment is off in a Composer build and on everywhere else", () => {
  const before = process.env.COMPOSER_BUILD;
  try {
    delete process.env.COMPOSER_BUILD;
    assert.equal(isExperimentEnabled(), true);
    process.env.COMPOSER_BUILD = "0";
    assert.equal(isExperimentEnabled(), true);
    process.env.COMPOSER_BUILD = "1";
    assert.equal(isExperimentEnabled(), false);
  } finally {
    if (before === undefined) delete process.env.COMPOSER_BUILD;
    else process.env.COMPOSER_BUILD = before;
  }
});

test("the remembered variant is what the consent handler re-registers", () => {
  const global = globalThis as { window?: unknown };
  const before = global.window;
  try {
    delete global.window;
    assert.deepEqual(homepageVariantProperties(), {}, "nothing on the server");
    global.window = {};
    assert.deepEqual(homepageVariantProperties(), {}, "nothing before the homepage reports");
    rememberHomepageVariant("test");
    assert.deepEqual(homepageVariantProperties(), { "$feature/homepage-hero-infra": "test" });
  } finally {
    if (before === undefined) delete global.window;
    else global.window = before;
  }
});
