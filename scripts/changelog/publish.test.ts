import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, lastFriday, type PullRequest, REVIEWERS } from "./publish.ts";

const ready: PullRequest = {
  state: "OPEN",
  isDraft: false,
  isFork: false,
  headRefName: "changelog/2026-12-18",
  headSha: "new",
  reviewDecision: "APPROVED",
  files: ["apps/site/content/changelog/2026-12-18.mdx"],
  reviews: [{ login: REVIEWERS[0] ?? "", state: "APPROVED", commit: "new" }],
  unresolvedThreads: 0,
  truncated: false,
  checks: [
    { name: "Changelog Entry", workflow: "Changelog Check", state: "SUCCESS" },
    { name: "merge", workflow: "Changelog Publish", state: null },
  ],
};
const action = (change: Partial<PullRequest>) => decide({ ...ready, ...change }).action;
const review = (login: string, state: string, commit = "new") => ({ login, state, commit });
const person = REVIEWERS[0] ?? "";

test("merges an approved, green entry", () => {
  assert.equal(action({}), "merge");
  assert.equal(
    action({ reviews: [review(person, "APPROVED"), review(person, "COMMENTED")] }),
    "merge",
  );
});

test("the approval of a bot, of someone else, or of an older commit is not enough", () => {
  assert.equal(action({ reviews: [review("prisma-gizmo", "APPROVED")] }), "stop");
  assert.equal(
    action({ reviews: [review("coderabbitai", "APPROVED"), review("x", "APPROVED")] }),
    "stop",
  );
  assert.equal(action({ reviews: [review(person, "APPROVED", "old")] }), "stop");
  assert.equal(
    action({ reviews: [review(person, "APPROVED"), review(person, "CHANGES_REQUESTED")] }),
    "stop",
  );
});

test("waits for checks and open threads, and stops when a check fails", () => {
  assert.equal(action({ unresolvedThreads: 1 }), "wait");
  assert.equal(action({ checks: [{ name: "CI", workflow: "CI", state: null }] }), "wait");
  assert.equal(action({ checks: [] }), "wait");
  assert.equal(action({ checks: [{ name: "CI", workflow: "CI", state: "FAILURE" }] }), "stop");
});

test("stops on requested changes, drafts, forks, other files, and partial data", () => {
  assert.equal(action({ truncated: true }), "stop");
  assert.equal(action({ reviewDecision: "CHANGES_REQUESTED" }), "stop");
  assert.equal(action({ isDraft: true }), "stop");
  assert.equal(action({ isFork: true }), "stop");
  assert.equal(action({ headRefName: "changelog/other" }), "stop");
  assert.equal(action({ files: [...ready.files, "apps/site/src/app/page.tsx"] }), "stop");
  assert.equal(action({ files: [...ready.files, "apps/site/public/changelog/a.png"] }), "merge");
});

test("finds the Friday that closed the week, in Berlin", () => {
  assert.equal(lastFriday(new Date("2026-12-18T15:30:00Z")), "2026-12-18");
  assert.equal(lastFriday(new Date("2026-12-17T22:59:00Z")), "2026-12-11");
  assert.equal(lastFriday(new Date("2026-12-17T23:01:00Z")), "2026-12-18");
  assert.equal(lastFriday(new Date("2026-12-21T09:00:00Z")), "2026-12-18");
});
