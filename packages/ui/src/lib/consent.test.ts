import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STORED_CONSENT_STATUS_JS,
  getConsentStatus,
  readStoredConsentStatus,
  type ConsentCategory,
} from "./consent";

test("reads a stored CookieYes decision per category", () => {
  const cookie =
    "other=1; cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,analytics:yes,advertisement:no";
  assert.equal(readStoredConsentStatus("analytics", cookie), "granted");
  assert.equal(readStoredConsentStatus("advertisement", cookie), "denied");
});

test("an undecided, missing or malformed cookie is pending", () => {
  assert.equal(readStoredConsentStatus("analytics", ""), "pending");
  assert.equal(
    readStoredConsentStatus("analytics", "cookieyes-consent=consent:no,action:no,analytics:yes"),
    "pending",
  );
  assert.equal(
    readStoredConsentStatus("analytics", "cookieyes-consent=action:yes,analytics"),
    "pending",
  );
});

// CookieYes leaves the banner out in some regions (e.g. the US) and stores its
// default there: consent:yes, action:no, every category on.
test("no banner applies: CookieYes's default grant counts as granted", () => {
  const cookie =
    "cookieyes-consent=consentid:abc,consent:yes,action:no,necessary:yes,functional:yes,analytics:yes,performance:yes,advertisement:yes,other:yes";
  assert.equal(readStoredConsentStatus("analytics", cookie), "granted");
  assert.equal(readStoredConsentStatus("advertisement", cookie), "granted");
});

// A banner that applies and is not answered yet is stored as consent:no.
test("a banner awaiting an answer stays pending, whatever the categories say", () => {
  const cookie =
    "cookieyes-consent=consentid:abc,consent:no,action:no,necessary:yes,analytics:no,advertisement:no";
  assert.equal(readStoredConsentStatus("analytics", cookie), "pending");
  assert.equal(readStoredConsentStatus("advertisement", cookie), "pending");
});

test("a visitor who rejected in the banner is denied", () => {
  const cookie = "cookieyes-consent=consentid:abc,consent:no,action:yes,necessary:yes,analytics:no";
  assert.equal(readStoredConsentStatus("analytics", cookie), "denied");
});

const FIXTURES = [
  "",
  "other=1",
  "cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,analytics:yes,advertisement:no",
  "other=1; cookieyes-consent=consentid:abc,consent:no,action:yes,necessary:yes,analytics:no,advertisement:no",
  "cookieyes-consent=consentid:abc,consent:yes,action:no,necessary:yes,analytics:yes,advertisement:yes",
  "cookieyes-consent=consentid:abc,consent:yes,action:no,necessary:yes,analytics:no,advertisement:yes",
  "cookieyes-consent=consentid:abc,consent:no,action:no,necessary:yes,analytics:no,advertisement:no",
  "cookieyes-consent=consent:no,action:no,analytics:yes",
  "cookieyes-consent=action:yes,analytics:yes,advertisement:no",
  "cookieyes-consent=action:yes,analytics",
];

// The inline snippets (GTM bootstrap, OpenAI loader) use the ES5 copy.
test("the inline snippet decides exactly like readStoredConsentStatus", () => {
  const snippet = new Function(`return (${STORED_CONSENT_STATUS_JS});`)() as (
    cookie: string,
    category: ConsentCategory,
  ) => string;
  for (const cookie of FIXTURES) {
    for (const category of ["analytics", "advertisement"] as const) {
      assert.equal(snippet(cookie, category), readStoredConsentStatus(category, cookie), cookie);
    }
  }
});

/** Runs `run` with a fake browser: CookieYes's `getCkyConsent` and a cookie. */
function withBrowser(consent: unknown, cookie: string, run: () => void) {
  const saved = (["window", "document"] as const).map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
  );
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: consent === undefined ? {} : { getCkyConsent: () => consent },
  });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { cookie } });
  try {
    run();
  } finally {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

const NO_BANNER =
  "cookieyes-consent=consentid:abc,consent:yes,action:no,necessary:yes,analytics:yes,advertisement:yes";
const UNANSWERED = { isUserActionCompleted: false, categories: {} };

test("getConsentStatus: CookieYes loaded, no banner applies, reads its default grant", () => {
  withBrowser(UNANSWERED, NO_BANNER, () => {
    assert.equal(getConsentStatus("analytics"), "granted");
    assert.equal(getConsentStatus("advertisement"), "granted");
  });
});

test("getConsentStatus: CookieYes loaded, banner unanswered, is pending", () => {
  withBrowser(UNANSWERED, "", () => assert.equal(getConsentStatus("analytics"), "pending"));
  withBrowser(
    UNANSWERED,
    "cookieyes-consent=consentid:abc,consent:no,action:no,necessary:yes,analytics:no",
    () => assert.equal(getConsentStatus("analytics"), "pending"),
  );
});

test("getConsentStatus: an answered banner uses CookieYes's categories", () => {
  withBrowser({ isUserActionCompleted: true, categories: { analytics: false } }, NO_BANNER, () =>
    assert.equal(getConsentStatus("analytics"), "denied"),
  );
  withBrowser({ isUserActionCompleted: true, categories: { analytics: true } }, "", () =>
    assert.equal(getConsentStatus("analytics"), "granted"),
  );
});

test("getConsentStatus: before CookieYes loads, reads the stored cookie", () => {
  withBrowser(undefined, NO_BANNER, () => assert.equal(getConsentStatus("analytics"), "granted"));
});
