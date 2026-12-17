import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, isAutomation, lastFriday, type PullRequest, REVIEW_BOT } from "./publish.ts";

const ready: PullRequest = {
  state: "OPEN",
  isDraft: false,
  isFork: false,
  headRefName: "changelog/2026-12-18",
  headSha: "new",
  reviewDecision: "APPROVED",
  files: ["apps/site/content/changelog/2026-12-18.mdx"],
  reviews: [
    { login: REVIEW_BOT, isBot: true, association: "NONE", state: "APPROVED", commit: "new" },
  ],
  unresolvedThreads: 0,
  truncated: false,
  checks: [
    { name: "Changelog Entry", workflow: "Changelog Check", state: "SUCCESS" },
    { name: "merge", workflow: "Changelog Publish", state: null },
  ],
};
const action = (change: Partial<PullRequest>) => decide({ ...ready, ...change }).action;
const person = (association: string, commit = "new") => ({
  login: "someone",
  isBot: false,
  association,
  state: "APPROVED",
  commit,
});
const bot = { login: REVIEW_BOT, isBot: true, association: "NONE", state: "APPROVED" };

test("merges without a person once the review bot approves", () => {
  assert.equal(action({}), "merge");
});

test("takes the approval of a teammate, and of nobody else", () => {
  assert.equal(action({ reviews: [person("MEMBER")] }), "merge");
  assert.equal(action({ reviews: [person("NONE")] }), "wait");
  assert.equal(action({ reviews: [{ ...bot, login: "coderabbitai", commit: "new" }] }), "wait");
  // A person can register the bot's name without being the bot.
  assert.equal(action({ reviews: [{ ...bot, isBot: false, commit: "new" }] }), "wait");
});

test("waits until the latest commit is approved", () => {
  assert.equal(action({ reviews: [{ ...bot, commit: "old" }] }), "wait");
  assert.equal(action({ reviewDecision: "REVIEW_REQUIRED" }), "wait");
  assert.equal(action({ reviewDecision: "CHANGES_REQUESTED" }), "wait");
});

test("waits for checks and open threads, and stops when a check fails", () => {
  const check = (state: string | null) => [...ready.checks, { name: "CI", workflow: "CI", state }];
  assert.equal(action({ unresolvedThreads: 1 }), "wait");
  assert.equal(action({ checks: check(null) }), "wait");
  assert.equal(action({ checks: [] }), "wait");
  assert.equal(action({ checks: [{ name: "CI", workflow: "CI", state: "SUCCESS" }] }), "wait");
  assert.equal(action({ checks: check("FAILURE") }), "stop");
});

test("stops on drafts, forks, other files, and partial data", () => {
  assert.equal(action({ truncated: true }), "stop");
  assert.equal(action({ isDraft: true }), "stop");
  assert.equal(action({ isFork: true }), "stop");
  assert.equal(action({ headRefName: "changelog/other" }), "stop");
  assert.equal(action({ files: [...ready.files, "apps/site/src/app/page.tsx"] }), "stop");
  assert.equal(action({ files: [...ready.files, "apps/site/public/changelog/a.png"] }), "merge");
});

test("knows the pull requests of the automation", () => {
  assert.equal(isAutomation({ login: "app/prisma-gremlin" }), true);
  assert.equal(isAutomation({ login: "prisma-gremlin[bot]" }), true);
  // Anyone can register a plain login.
  assert.equal(isAutomation({ login: "prisma-gremlin" }), false);
  assert.equal(isAutomation(null), false);
});

test("finds the Friday that closed the week, in Berlin", () => {
  assert.equal(lastFriday(new Date("2026-12-18T15:30:00Z")), "2026-12-18");
  assert.equal(lastFriday(new Date("2026-12-17T22:59:00Z")), "2026-12-11");
  assert.equal(lastFriday(new Date("2026-12-17T23:01:00Z")), "2026-12-18");
  assert.equal(lastFriday(new Date("2026-12-21T09:00:00Z")), "2026-12-18");
});
