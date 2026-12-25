/**
 * The last step of the weekly changelog, run by changelog-publish.yml.
 *
 *   node scripts/changelog/publish.ts sweep
 *   node scripts/changelog/publish.ts merge <pull request number>
 *   node scripts/changelog/publish.ts watch
 *
 * `sweep` squash-merges the open entries of the automation. No person has to
 * review them: an entry merges once the review bot or a teammate has approved its
 * latest commit, every check is green, and every review thread is resolved. A
 * check that failed at random is started again first.
 * GitHub's own auto-merge is not enough, because the ruleset of main requires no
 * check and keeps an approval after a new commit. A change request of a review bot
 * for an older commit is dismissed once the rest is ready, because a bot that has
 * reached its review limit never takes it back. One of a person always holds.
 * To hold an entry back, convert its pull request to a draft, request changes, or
 * leave a comment on a line.
 *
 * `merge` does the same for one pull request, whoever opened it.
 *
 * `watch` opens an issue when a Friday's entry is missing or did not merge.
 *
 * DRY_RUN=1 reads everything and writes nothing.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync } from "node:fs";

/** The GitHub App that opens the weekly pull request. */
const AUTOMATION = "prisma-gremlin";
/** GitHub Apps whose approval is enough, next to that of any teammate. Two, so one can be down. */
export const REVIEW_BOTS = ["prisma-gizmo", "coderabbitai"];
const TEAMMATE = new Set(["OWNER", "MEMBER", "COLLABORATOR"]);
/** Gets the issue when an entry needs a person. Nobody has to review an entry. */
const CONTACT = "vanrensbird";
const BRANCH = /^changelog\/\d{4}-\d{2}-\d{2}$/;
/** Checks the entry itself, so it must have run on the latest commit. */
const ENTRY_CHECK = "Changelog Entry";
const ENTRY = /^apps\/site\/content\/changelog\/(\d{4}-\d{2}-\d{2})\.mdx$/;
const IMAGE = /^apps\/site\/public\/changelog\/[\w.-]+$/;
/** This workflow's own jobs show up as checks of the pull request. */
const OWN_WORKFLOW = "Changelog Publish";
/** Downloads fail now and then in CI, so a failed run gets more chances. */
const MAX_RUN_ATTEMPTS = 4;
const PASSED = new Set(["SUCCESS", "SKIPPED", "NEUTRAL"]);

export interface Check {
  name: string;
  workflow: string | null;
  /** The GitHub Actions run it belongs to, if any. */
  run: number | null;
  state: string | null;
}

/** Null when the account was deleted. */
type Author = { login: string } | null;

/** `gh` calls an app `app/<name>`. GitHub's REST API calls it `<name>[bot]`. */
export const isAutomation = (author: Author | undefined): boolean =>
  author?.login === `app/${AUTOMATION}` || author?.login === `${AUTOMATION}[bot]`;

export interface PullRequest {
  state: string;
  isDraft: boolean;
  isFork: boolean;
  headRefName: string;
  headSha: string;
  reviewDecision: string | null;
  files: string[];
  reviews: {
    id: string;
    login: string;
    isBot: boolean;
    association: string;
    state: string;
    commit: string;
  }[];
  unresolvedThreads: number;
  /** GitHub had more files, reviews, threads or checks than were read. */
  truncated: boolean;
  /** One check run or commit status each. `state` is null while it runs. */
  checks: Check[];
}

export type Decision = {
  action: "merge" | "wait" | "stop" | "retry" | "dismiss";
  reason: string;
  /** For `dismiss`: the outdated reviews of the review bots. */
  reviews?: string[];
  /** For `retry`: the GitHub Actions runs to start again. */
  runs?: number[];
};

export function decide(pull: PullRequest): Decision {
  const stop = (reason: string): Decision => ({ action: "stop", reason });
  const wait = (reason: string): Decision => ({ action: "wait", reason });
  if (pull.state !== "OPEN") return stop("the pull request is not open");
  if (pull.isFork || !BRANCH.test(pull.headRefName)) {
    return stop("this is not a branch of the changelog automation");
  }
  if (pull.isDraft) return stop("the pull request is still a draft");
  if (pull.truncated) return stop("it is too large to check completely, so merge it by hand");
  const entries = pull.files.filter((file) => ENTRY.test(file));
  if (entries.length !== 1 || pull.files.some((file) => !ENTRY.test(file) && !IMAGE.test(file))) {
    return stop("it changes more than one changelog entry and its images, so merge it by hand");
  }

  const checks = pull.checks.filter((check) => check.workflow !== OWN_WORKFLOW);
  const running = checks.filter((check) => check.state === null);
  if (running.length > 0) {
    return wait(`waiting for ${running.map((check) => check.name).join(", ")}`);
  }
  const failed = checks.filter((check) => check.state !== null && !PASSED.has(check.state));
  if (failed.length > 0) {
    const reason = `checks failed: ${failed.map((check) => check.name).join(", ")}`;
    const runs = [...new Set(failed.flatMap((check) => check.run ?? []))];
    // A wrong entry fails the same way again. Other checks fail at random.
    const random = failed.every((check) => check.run !== null && check.name !== ENTRY_CHECK);
    return random ? { action: "retry", reason, runs } : stop(reason);
  }
  if (!checks.some((check) => check.name === ENTRY_CHECK && check.state === "SUCCESS")) {
    return wait(`waiting for ${ENTRY_CHECK}`);
  }
  if (pull.unresolvedThreads > 0) {
    return wait(`${pull.unresolvedThreads} review threads are not resolved`);
  }
  // An approval stays after a new commit, so it has to be for the latest one.
  const approved = pull.reviews.some(
    (review) =>
      review.state === "APPROVED" &&
      review.commit === pull.headSha &&
      (review.isBot ? REVIEW_BOTS.includes(review.login) : TEAMMATE.has(review.association)),
  );
  if (pull.reviewDecision === "CHANGES_REQUESTED") {
    // Reviews come oldest first, and only a reviewer's latest opinion counts.
    const opinions = pull.reviews.filter((review) => review.state !== "COMMENTED");
    const latest = new Map(opinions.map((review) => [`${review.isBot} ${review.login}`, review]));
    const blocking = [...latest.values()].filter((review) => review.state === "CHANGES_REQUESTED");
    const outdated = blocking.every(
      (review) =>
        review.isBot && REVIEW_BOTS.includes(review.login) && review.commit !== pull.headSha,
    );
    if (!approved || blocking.length === 0 || !outdated) {
      return wait("a reviewer requests changes");
    }
    // The bot's earlier requests go too, so that none of them counts again.
    const requests = opinions.filter(
      (review) =>
        review.isBot &&
        review.state === "CHANGES_REQUESTED" &&
        blocking.some(({ login }) => login === review.login),
    );
    return {
      action: "dismiss",
      reason: "a review bot still requests changes to an older commit",
      reviews: requests.map((review) => review.id),
    };
  }
  if (!approved || pull.reviewDecision !== "APPROVED") {
    return wait("the latest commit is not approved yet");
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
      reviews(last: 100) { pageInfo { hasPreviousPage } nodes { id author { __typename login } authorAssociation state commit { oid } } }
      reviewThreads(first: 100) { pageInfo { hasNextPage } nodes { isResolved } }
      commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100) { pageInfo { hasNextPage } nodes {
        __typename
        ... on CheckRun { name conclusion checkSuite { workflowRun { databaseId workflow { name } } } }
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
        id: string;
        author: { __typename: string; login: string } | null;
        authorAssociation: string;
        state: string;
        commit: { oid: string } | null;
      }) => ({
        id: review.id,
        login: review.author?.login ?? "",
        isBot: review.author?.__typename !== "User",
        association: review.authorAssociation,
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
            run: node.checkSuite?.workflowRun?.databaseId ?? null,
            state: node.conclusion,
          }
        : {
            name: node.context,
            workflow: null,
            run: null,
            state: ["PENDING", "EXPECTED"].includes(node.statusState) ? null : node.statusState,
          },
    ),
  };
}

/** The bot token may only push, so this uses the token of the workflow. */
function api(...args: string[]): string {
  const env = { ...process.env, GH_TOKEN: process.env.ACTIONS_TOKEN ?? process.env.GH_TOKEN };
  return execFileSync("gh", ["api", ...args], { encoding: "utf8", env }).trim();
}

function dismiss(reviews: string[]): void {
  for (const review of reviews) {
    api(
      "graphql",
      "-f",
      "query=mutation($id: ID!, $message: String!) { dismissPullRequestReview(input: { pullRequestReviewId: $id, message: $message }) { clientMutationId } }",
      "-f",
      `id=${review}`,
      "-f",
      "message=This review is for an older commit. Every thread is resolved, and the latest commit is approved.",
    );
  }
}

function retry(runs: number[]): void {
  for (const run of runs) {
    const path = `repos/${repository}/actions/runs/${run}`;
    const attempt = Number(api(path, "--jq", ".run_attempt"));
    if (attempt >= MAX_RUN_ATTEMPTS) {
      report(`Run ${run} failed ${attempt} times, so it needs a person.`);
      continue;
    }
    if (!dryRun) api("-X", "POST", `${path}/rerun-failed-jobs`);
    report(`${dryRun ? "Would start" : "Started"} run ${run} again after attempt ${attempt}.`);
  }
}

/** Decides about one pull request, and merges it when it is ready. */
function merge(number: number): Decision {
  let pull = read(number);
  let decision = decide(pull);
  if (decision.action === "dismiss") {
    const reviews = decision.reviews ?? [];
    report(
      `#${number}: ${dryRun ? "would dismiss" : "dismissing"} ${reviews.length} outdated reviews, because ${decision.reason}.`,
    );
    if (dryRun) return decision;
    dismiss(reviews);
    pull = read(number);
    decision = decide(pull);
  }
  if (decision.action === "retry") retry(decision.runs ?? []);
  if (decision.action !== "merge") {
    report(`#${number} is not merged: ${decision.reason}.`);
    return decision;
  }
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
  report(`${dryRun ? "Would merge" : "Merged"} #${number}: ${decision.reason}.`);
  return decision;
}

const message = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Why an open entry is not published. Never throws, so the issue always opens. */
function reasonFor(number: number): string {
  try {
    const { action, reason } = decide(read(number));
    return action === "merge" ? "it is ready, but the merge did not run or was refused" : reason;
  } catch (error) {
    return `its state could not be read (${message(error)})`;
  }
}

/** Every open entry that the automation wrote. Other authors merge their own. */
function sweep(): void {
  const open: { number: number; headRefName: string; author: Author }[] = JSON.parse(
    gh(
      "pr",
      "list",
      "--repo",
      repository,
      "--state",
      "open",
      "--search",
      "head:changelog/",
      "--limit",
      "100",
      "--json",
      "number,headRefName,author",
    ),
  );
  const own = open.filter((pull) => isAutomation(pull.author) && BRANCH.test(pull.headRefName));
  if (own.length === 0) report("No changelog pull request is waiting.");
  for (const pull of own) {
    // One that GitHub refuses must not hold up the others, or hide that it failed.
    try {
      merge(pull.number);
    } catch (error) {
      report(`#${pull.number} could not be merged: ${message(error)}`);
      process.exitCode = 1;
    }
  }
}

function watch(): void {
  const friday = lastFriday(new Date());
  if (existsSync(`apps/site/content/changelog/${friday}.mdx`)) {
    report(`The ${friday} entry is published.`);
    return;
  }
  const pulls: { number: number; state: string; url: string; author: Author }[] = JSON.parse(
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
      "number,state,url,author",
    ),
  );
  const open = pulls.find((pull) => pull.state === "OPEN");
  if (pulls.length > 0 && !open) {
    report(`The ${friday} entry was merged or closed: ${pulls[0]?.url}`);
    return;
  }
  const title = open
    ? `The changelog entry for ${friday} is not published`
    : `No changelog pull request for ${friday}`;
  const next = isAutomation(open?.author)
    ? "Fix that, and it merges within 15 minutes during working hours."
    : "A person opened it, so it does not merge on its own. Fix that, then run **Changelog Publish** with its number.";
  const body = open
    ? `${open.url} is still open: ${reasonFor(open.number)}.\n\n${next} To drop the entry, close the pull request.`
    : `The changelog automation opened no pull request for the week that closed on ${friday} at 10:00 in Berlin.\n\nEither nothing user-facing shipped, and you can close this issue, or the run failed. The troubleshooting section of the automation's \`ChangelogPr.md\` says how to start it again.`;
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
    report(`Would open the issue "${title}" for ${CONTACT}: ${body}`);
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
    CONTACT,
    "--body",
    body,
  );
  report(`Opened ${url}`);
}

if (import.meta.main) {
  const [command, number] = process.argv.slice(2);
  if (command === "sweep") sweep();
  else if (command === "watch") watch();
  else if (command === "merge" && /^\d+$/.test(number ?? "")) {
    // Someone asked for this one, so a refusal has to be visible.
    if (merge(Number(number)).action !== "merge" && !dryRun) process.exitCode = 1;
  } else throw new Error("Usage: publish.ts sweep | merge <pull request number> | watch");
}
