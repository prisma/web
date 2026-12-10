import assert from "node:assert/strict";
import { test } from "node:test";
import { readStoredConsentStatus } from "./consent";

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
