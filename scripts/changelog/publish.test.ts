import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, isAutomation, lastFriday, type PullRequest, REVIEW_BOTS } from "./publish.ts";

const ready: PullRequest = {
  state: "OPEN",
  isDraft: false,
  isFork: false,
  headRefName: "changelog/2026-12-18",
  headSha: "new",
  reviewDecision: "APPROVED",
  files: ["apps/site/content/changelog/2026-12-18.mdx"],
  reviews: [
    {
      id: "approval",
      login: REVIEW_BOTS[0] ?? "",
      isBot: true,
      association: "NONE",
      state: "APPROVED",
      commit: "new",
    },
  ],
  unresolvedThreads: 0,
  truncated: false,
  checks: [
    { name: "Changelog Entry", workflow: "Changelog Check", run: 1, state: "SUCCESS" },
    { name: "merge", workflow: "Changelog Publish", run: 2, state: null },
  ],
};
const action = (change: Partial<PullRequest>) => decide({ ...ready, ...change }).action;
const person = (association: string, commit = "new") => ({
  id: "person",
  login: "someone",
  isBot: false,
  association,
  state: "APPROVED",
  commit,
});
const bot = {
  id: "bot",
  login: REVIEW_BOTS[0] ?? "",
  isBot: true,
  association: "NONE",
  state: "APPROVED",
};

test("merges without a person once the review bot approves", () => {
  assert.equal(action({}), "merge");
});

test("takes the approval of a teammate, and of nobody else", () => {
  assert.equal(action({ reviews: [person("MEMBER")] }), "merge");
  assert.equal(action({ reviews: [person("NONE")] }), "wait");
  for (const login of REVIEW_BOTS) {
    assert.equal(action({ reviews: [{ ...bot, login, commit: "new" }] }), "merge");
  }
  assert.equal(action({ reviews: [{ ...bot, login: "other-bot", commit: "new" }] }), "wait");
  // A person can register the bot's name without being the bot.
  assert.equal(action({ reviews: [{ ...bot, isBot: false, commit: "new" }] }), "wait");
});

test("waits until the latest commit is approved", () => {
  assert.equal(action({ reviews: [{ ...bot, commit: "old" }] }), "wait");
  assert.equal(action({ reviewDecision: "REVIEW_REQUIRED" }), "wait");
  assert.equal(action({ reviewDecision: "CHANGES_REQUESTED" }), "wait");
});

test("dismisses only a bot's change request for an older commit", () => {
  const request = { ...bot, login: REVIEW_BOTS[1] ?? "", state: "CHANGES_REQUESTED" };
  const approval = { ...bot, commit: "new" };
  const held = (reviews: PullRequest["reviews"], change: Partial<PullRequest> = {}) =>
    decide({ ...ready, reviewDecision: "CHANGES_REQUESTED", reviews, ...change });
  const old = { ...request, id: "old", commit: "old" };

  assert.deepEqual(held([old, { ...old, id: "older" }, approval]).reviews, ["old", "older"]);
  assert.equal(held([old, approval]).action, "dismiss");
  // The latest commit, a person, an unknown bot, or a person who took the bot's name.
  assert.equal(held([{ ...old, commit: "new" }, approval]).action, "wait");
  const human = { ...person("MEMBER", "old"), state: "CHANGES_REQUESTED" };
  assert.equal(held([human, approval]).action, "wait");
  assert.equal(held([old, human, approval]).action, "wait");
  assert.equal(held([{ ...old, login: "other-bot" }, approval]).action, "wait");
  assert.equal(held([{ ...old, isBot: false }, approval]).action, "wait");
  // Only a person's latest opinion counts, and a comment is not one.
  const agreed = person("MEMBER", "old");
  assert.deepEqual(held([human, old, agreed, approval]).reviews, ["old"]);
  assert.equal(held([agreed, old, human, approval]).action, "wait");
  assert.equal(held([old, human, { ...human, state: "COMMENTED" }, approval]).action, "wait");
  // The other bot took its own request back, so there is nothing to dismiss there.
  const withdrawn = { ...old, id: "withdrawn", login: approval.login };
  assert.deepEqual(held([withdrawn, old, approval]).reviews, ["old"]);
  // Nothing is dismissed before the rest is ready.
  assert.equal(held([old]).action, "wait");
  assert.equal(held([old, { ...approval, commit: "old" }]).action, "wait");
  assert.equal(held([old, approval], { unresolvedThreads: 1 }).action, "wait");
  assert.equal(held([old, approval], { checks: [] }).action, "wait");
});

test("waits for checks and open threads", () => {
  const check = (state: string | null) => [
    ...ready.checks,
    { name: "CI", workflow: "CI", run: 3, state },
  ];
  assert.equal(action({ unresolvedThreads: 1 }), "wait");
  assert.equal(action({ checks: check(null) }), "wait");
  assert.equal(action({ checks: [] }), "wait");
  assert.equal(
    action({ checks: [{ name: "CI", workflow: "CI", run: 3, state: "SUCCESS" }] }),
    "wait",
  );
});

test("starts a check again that failed at random, but not a wrong entry", () => {
  const failed = { name: "Build", workflow: "CI", run: 3, state: "FAILURE" };
  const checks = [...ready.checks, failed, { ...failed, name: "Docs" }];
  assert.deepEqual(decide({ ...ready, checks }).runs, [3]);
  assert.equal(action({ checks }), "retry");
  // GitHub starts a run again only once all of its jobs are done.
  assert.equal(action({ checks: [...checks, { ...failed, state: null }] }), "wait");
  assert.equal(action({ checks: [{ ...failed, run: null }] }), "stop");
  assert.equal(action({ checks: [{ ...failed, name: "Changelog Entry" }] }), "stop");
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
