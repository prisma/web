import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  TOLT_PUBLIC_ID,
  TOLT_SCRIPT_SRC,
  cookieDomainsFor,
  loadToltScript,
  rememberToltReferral,
  resetSessionToltReferral,
  unloadToltScript,
  withSessionToltReferral,
} from "./tolt";
import { securityHeaders } from "../../security-headers.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../../..");

/** Installs a fake browser for loadToltScript and returns what it did. */
function withFakeBrowser(href: string, run: () => void) {
  const appended: Array<Record<string, unknown> & { attributes: Record<string, string> }> = [];
  const replaced: string[] = [];
  const fakeWindow: Record<string, any> = {
    location: new URL(href),
    history: {
      state: { tree: 1 },
      replaceState: (_state: unknown, _title: string, url: string) => {
        replaced.push(url);
        fakeWindow.location = new URL(url);
      },
    },
  };
  const fakeDocument = {
    querySelector: () => (appended.length ? appended[0] : null),
    createElement: () => {
      const attributes: Record<string, string> = {};
      return {
        attributes,
        setAttribute(name: string, value: string) {
          attributes[name] = value;
        },
      };
    },
    head: { appendChild: (node: (typeof appended)[number]) => appended.push(node) },
  };
  const saved = (["window", "document"] as const).map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
  );
  Object.defineProperty(globalThis, "window", { configurable: true, value: fakeWindow });
  Object.defineProperty(globalThis, "document", { configurable: true, value: fakeDocument });
  try {
    run();
  } finally {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
  return { appended, replaced };
}

test("loads tolt.js once, as an executable script carrying the program id", () => {
  resetSessionToltReferral();
  const run = withFakeBrowser("https://www.prisma.io/?via=ankur", () => {
    assert.equal(loadToltScript(), true);
    assert.equal(loadToltScript(), false);
  });
  assert.equal(run.appended.length, 1);
  assert.equal(run.appended[0]?.src, TOLT_SCRIPT_SRC);
  assert.equal(run.appended[0]?.async, true);
  assert.equal(run.appended[0]?.type, undefined);
  assert.deepEqual(run.appended[0]?.attributes, { "data-tolt": TOLT_PUBLIC_ID });
  assert.deepEqual(run.replaced, []);
});

test("restores the landing via code after client-side navigation dropped it", () => {
  resetSessionToltReferral();
  rememberToltReferral("?via=ankur");
  rememberToltReferral("?other=1");
  const run = withFakeBrowser("https://www.prisma.io/pricing?plan=pro#faq", () => {
    loadToltScript();
  });
  assert.deepEqual(run.replaced, ["https://www.prisma.io/pricing?plan=pro&via=ankur#faq"]);
});

test("leaves a URL that already carries a via code alone", () => {
  resetSessionToltReferral();
  rememberToltReferral("?via=old");
  assert.equal(withSessionToltReferral("https://www.prisma.io/?via=new"), null);
  resetSessionToltReferral();
  assert.equal(withSessionToltReferral("https://www.prisma.io/"), null);
});

test("cookie domains cover the parent domain tolt.js scopes its cookies to", () => {
  assert.deepEqual(cookieDomainsFor("www.prisma.io"), ["www.prisma.io", "prisma.io"]);
  assert.deepEqual(cookieDomainsFor("prisma.io"), ["prisma.io"]);
  assert.deepEqual(cookieDomainsFor("localhost"), ["localhost"]);
});

test("withdrawing consent removes tolt.js and expires its cookies", () => {
  let removed = 0;
  const written: string[] = [];
  const fakeWindow: Record<string, any> = {
    location: new URL("https://www.prisma.io/pricing"),
    tolt_referral: "click-1",
    tolt_data: { click_id: "click-1" },
  };
  const fakeDocument = {
    querySelector: () => ({ remove: () => removed++ }),
    set cookie(value: string) {
      written.push(value);
    },
  };
  const saved = (["window", "document"] as const).map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
  );
  Object.defineProperty(globalThis, "window", { configurable: true, value: fakeWindow });
  Object.defineProperty(globalThis, "document", { configurable: true, value: fakeDocument });
  try {
    assert.equal(unloadToltScript(), true);
  } finally {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
  assert.equal(removed, 1);
  for (const name of ["tolt_referral", "tolt_data"]) {
    assert.ok(
      written.some((c) => c.startsWith(`${name}=;`) && c.includes("domain=prisma.io")),
      name,
    );
    assert.ok(written.every((c) => c.includes("expires=Thu, 01 Jan 1970")));
  }
  assert.equal(fakeWindow.tolt_referral, null);
  assert.equal(fakeWindow.tolt_data, null);
});

test("the shared CSP allows tolt.js and the requests it makes", () => {
  const policy = securityHeaders.find(({ key }) => key === "Content-Security-Policy")?.value ?? "";
  const scriptSrc = policy.match(/script-src[^;]*;/)?.[0] ?? "";
  const connectSrc = policy.match(/connect-src[^;]*;/)?.[0] ?? "";
  assert.match(scriptSrc, /https:\/\/cdn\.tolt\.io/);
  // tolt.js loads psl from jsDelivr to find the parent domain for its cookie.
  assert.match(scriptSrc, /https:\/\/cdn\.jsdelivr\.net/);
  assert.match(connectSrc, /https:\/\/58qr5yci46\.execute-api\.us-east-1\.amazonaws\.com/);
});

// A text/plain tag waiting for CookieYes never ran, so no click was recorded.
test("the site and docs layouts mount ToltScript once and no inert tolt tag", () => {
  for (const relative of ["apps/site/src/app/layout.tsx", "apps/docs/src/app/layout.tsx"]) {
    const source = readFileSync(join(repoRoot, relative), "utf8");
    assert.equal(source.split("<ToltScript />").length - 1, 1, relative);
    assert.doesNotMatch(source, /cdn\.tolt\.io/, relative);
  }
});
