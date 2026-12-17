/**
 * The last step of the weekly changelog, run by changelog-publish.yml.
 *
 *   node scripts/changelog/publish.ts merge <pull request number>
 *   node scripts/changelog/publish.ts watch
 *
 * `merge` squash-merges a changelog pull request once a listed reviewer has
 * approved its latest commit, every check is green, and every review thread is
 * resolved. GitHub's own auto-merge is not enough, because the ruleset of main
 * accepts the approval of a review bot and requires no check.
 *
 * `watch` opens an issue for the reviewer when a Friday has no entry and no pull
 * request.
 *
 * DRY_RUN=1 reads everything and writes nothing.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

/** GitHub logins whose approval publishes an entry. */
export const REVIEWERS = ["vanrensbird"];
const ENTRY = /^apps\/site\/content\/changelog\/(\d{4}-\d{2}-\d{2})\.mdx$/;
const IMAGE = /^apps\/site\/public\/changelog\/[\w.-]+$/;
/** This workflow's own jobs show up as checks of the pull request. */
const OWN_WORKFLOW = "Changelog Publish";
const PASSED = new Set(["SUCCESS", "SKIPPED", "NEUTRAL"]);

export interface PullRequest {
  state: string;
  isDraft: boolean;
  isFork: boolean;
  headRefName: string;
  headSha: string;
  reviewDecision: string | null;
  files: string[];
  reviews: { login: string; state: string; commit: string }[];
  unresolvedThreads: number;
  /** GitHub had more files, reviews, threads or checks than were read. */
  truncated: boolean;
  /** One check run or commit status each. `state` is null while it runs. */
  checks: { name: string; workflow: string | null; state: string | null }[];
}

export type Decision = { action: "merge" | "wait" | "stop"; reason: string };

export function decide(pull: PullRequest): Decision {
  const stop = (reason: string): Decision => ({ action: "stop", reason });
  if (pull.state !== "OPEN") return stop("the pull request is not open");
  if (pull.isFork || !/^changelog\/\d{4}-\d{2}-\d{2}$/.test(pull.headRefName)) {
    return stop("this is not a branch of the changelog automation");
  }
  if (pull.isDraft) return stop("the pull request is still a draft");
  if (pull.truncated) return stop("it is too large to check completely, so merge it by hand");
  const entries = pull.files.filter((file) => ENTRY.test(file));
  if (entries.length !== 1 || pull.files.some((file) => !ENTRY.test(file) && !IMAGE.test(file))) {
    return stop("it changes more than one changelog entry and its images, so merge it by hand");
  }

  // Comments do not withdraw an approval, so only the latest verdict counts.
  const approved = REVIEWERS.some((login) => {
    const verdict = pull.reviews
      .filter((review) => review.login === login && review.state !== "COMMENTED")
      .at(-1);
    return verdict?.state === "APPROVED" && verdict.commit === pull.headSha;
  });
  if (!approved) {
    return stop(`the latest commit has no approval from ${REVIEWERS.join(" or ")}`);
  }
  if (pull.reviewDecision !== "APPROVED") {
    return stop("another reviewer still requests changes");
  }

  const checks = pull.checks.filter((check) => check.workflow !== OWN_WORKFLOW);
  const failed = checks.filter((check) => check.state !== null && !PASSED.has(check.state));
  if (failed.length > 0) {
    return stop(`checks failed: ${failed.map((check) => check.name).join(", ")}`);
  }
  // Resolving a thread starts no workflow, so this run waits for it.
  if (pull.unresolvedThreads > 0) {
    return { action: "wait", reason: `${pull.unresolvedThreads} review threads are not resolved` };
  }
  const running = checks.filter((check) => check.state === null);
  if (running.length > 0 || checks.length === 0) {
    return {
      action: "wait",
      reason: `waiting for ${running.map((check) => check.name).join(", ") || "checks to start"}`,
    };
  }
  return { action: "merge", reason: "approved, green, and every thread is resolved" };
}

/** The Friday in Berlin on or before `now`, as YYYY-MM-DD. */
export function lastFriday(now: Date): string {
  const berlin = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(now);
  const day = new Date(`${berlin}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 2) % 7));
  return day.toISOString().slice(0, 10);
}

const dryRun = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";
const repository = process.env.GH_REPO ?? "prisma/web";

const gh = (...args: string[]): string => execFileSync("gh", args, { encoding: "utf8" }).trim();

function report(text: string): void {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}

const QUERY = `query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      state isDraft isCrossRepository headRefName headRefOid reviewDecision
      files(first: 100) { pageInfo { hasNextPage } nodes { path } }
      reviews(last: 100) { pageInfo { hasPreviousPage } nodes { author { login } state commit { oid } } }
      reviewThreads(first: 100) { pageInfo { hasNextPage } nodes { isResolved } }
      commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100) { pageInfo { hasNextPage } nodes {
        __typename
        ... on CheckRun { name conclusion checkSuite { workflowRun { workflow { name } } } }
        ... on StatusContext { context statusState: state }
      } } } } } }
    }
  }
}`;

function read(number: number): PullRequest {
  const [owner, name] = repository.split("/");
  const answer = JSON.parse(
    gh(
      "api",
      "graphql",
      "-f",
      `query=${QUERY}`,
      "-f",
      `owner=${owner}`,
      "-f",
      `name=${name}`,
      "-F",
      `number=${number}`,
    ),
  );
  const pull = answer.data.repository.pullRequest;
  const rollup = pull.commits.nodes[0]?.commit.statusCheckRollup?.contexts;
  const contexts: any[] = rollup?.nodes ?? [];
  return {
    state: pull.state,
    isDraft: pull.isDraft,
    isFork: pull.isCrossRepository,
    headRefName: pull.headRefName,
    headSha: pull.headRefOid,
    reviewDecision: pull.reviewDecision,
    files: pull.files.nodes.map((file: { path: string }) => file.path),
    reviews: pull.reviews.nodes.map(
      (review: {
        author: { login: string } | null;
        state: string;
        commit: { oid: string } | null;
      }) => ({
        login: review.author?.login ?? "",
        state: review.state,
        commit: review.commit?.oid ?? "",
      }),
    ),
    truncated: [pull.files, pull.reviews, pull.reviewThreads, rollup].some(
      (list) => list?.pageInfo.hasNextPage || list?.pageInfo.hasPreviousPage,
    ),
    unresolvedThreads: pull.reviewThreads.nodes.filter(
      (thread: { isResolved: boolean }) => !thread.isResolved,
    ).length,
    checks: contexts.map((node) =>
      node.__typename === "CheckRun"
        ? {
            name: node.name,
            workflow: node.checkSuite?.workflowRun?.workflow.name ?? null,
            state: node.conclusion,
          }
        : {
            name: node.context,
            workflow: null,
            state: ["PENDING", "EXPECTED"].includes(node.statusState) ? null : node.statusState,
          },
    ),
  };
}

const POLL_MS = 30_000;
const MAX_POLLS = 100;

async function merge(number: number): Promise<void> {
  let waiting = "";
  for (let poll = 0; poll < MAX_POLLS; poll++) {
    const pull = read(number);
    const { action, reason } = decide(pull);
    if (action === "stop") {
      report(`Not merged: ${reason}.`);
      if (!dryRun) process.exitCode = 1;
      return;
    }
    if (action === "merge") {
      if (!dryRun) {
        gh(
          "pr",
          "merge",
          String(number),
          "--repo",
          repository,
          "--squash",
          "--match-head-commit",
          pull.headSha,
        );
      }
      report(`${dryRun ? "Would merge" : "Merged"} #${number}: ${reason}.`);
      return;
    }
    waiting = reason;
    console.log(reason);
    if (dryRun) {
      report(`Would wait: ${reason}.`);
      return;
    }
    await sleep(POLL_MS);
  }
  report(`Not merged in time: ${waiting}. Run this workflow again with the number.`);
  process.exitCode = 1;
}

function watch(): void {
  const friday = lastFriday(new Date());
  if (existsSync(`apps/site/content/changelog/${friday}.mdx`)) {
    report(`The ${friday} entry is published.`);
    return;
  }
  const pulls = JSON.parse(
    gh(
      "pr",
      "list",
      "--repo",
      repository,
      "--head",
      `changelog/${friday}`,
      "--state",
      "all",
      "--json",
      "url",
    ),
  );
  if (pulls.length > 0) {
    report(`The ${friday} entry has a pull request: ${pulls[0].url}`);
    return;
  }
  const title = `No changelog pull request for ${friday}`;
  const issues = JSON.parse(
    gh(
      "issue",
      "list",
      "--repo",
      repository,
      "--state",
      "all",
      "--search",
      `in:title "${title}"`,
      "--json",
      "title,url",
    ),
  ).filter((issue: { title: string }) => issue.title === title);
  if (issues.length > 0) {
    report(`Already reported: ${issues[0].url}`);
    return;
  }
  if (dryRun) {
    report(`Would open the issue "${title}" for ${REVIEWERS.join(", ")}.`);
    return;
  }
  const url = gh(
    "issue",
    "create",
    "--repo",
    repository,
    "--title",
    title,
    "--assignee",
    REVIEWERS.join(","),
    "--body",
    `The changelog automation opened no pull request for the week that closed on ${friday} at 10:00 in Berlin.\n\nEither nothing user-facing shipped, and you can close this issue, or the run failed. The troubleshooting section of the automation's \`ChangelogPr.md\` says how to start it again.`,
  );
  report(`Opened ${url}`);
}

if (import.meta.main) {
  const [command, number] = process.argv.slice(2);
  if (command === "merge" && /^\d+$/.test(number ?? "")) await merge(Number(number));
  else if (command === "watch") watch();
  else throw new Error("Usage: publish.ts merge <pull request number> | watch");
}
