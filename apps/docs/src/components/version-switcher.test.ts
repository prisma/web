import assert from "node:assert/strict";
import test from "node:test";
import { stayHref, versionChangeAction } from "./version-switcher";

test("choosing the page's own version with nothing pending does nothing", () => {
  assert.equal(versionChangeAction("latest", "latest", null), "none");
});

test("choosing another version switches", () => {
  assert.equal(versionChangeAction("v7", "latest", null), "switch");
});

test("choosing the version a switch is already heading to does nothing", () => {
  assert.equal(versionChangeAction("v7", "latest", "v7"), "none");
});

test("Right then Left before the route changes returns to the page's version", () => {
  // Right: Latest -> v7 starts a switch; Left: back to Latest supersedes it.
  assert.equal(versionChangeAction("v7", "latest", null), "switch");
  assert.equal(versionChangeAction("latest", "latest", "v7"), "stay");
});

test("Right twice before the route changes moves on to the next version", () => {
  assert.equal(versionChangeAction("v7", "latest", null), "switch");
  assert.equal(versionChangeAction("v6", "latest", "v7"), "switch");
});

test("after navigating Back, a lapsed pending switch no longer blocks a click", () => {
  // On /orm/v6/models the reader chose v7, then pressed Back. The switcher
  // drops the pending entry on navigation, so choosing v7 again switches.
  assert.equal(versionChangeAction("v7", "v6", null), "switch");
});

test("cancelling a switch keeps the page's query and fragment", () => {
  assert.equal(
    stayHref("/orm/v6", "?db=mongodb", "#getting-started"),
    "/orm/v6?db=mongodb#getting-started",
  );
  assert.equal(stayHref("/orm/v6", "", ""), "/orm/v6");
});
