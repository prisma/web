import { z } from "zod";
import {
  extensions,
  hiddenExtensions,
  MATURITY_LEVELS,
  MATURITY_LEVEL_LABELS,
  validateExtensionEntry,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";
import { EXTENSION_KINDS, type ExtensionKind } from "@/components/extensions/kinds";
import { parseExtensionMarkdown, type MarkdownNode } from "@prisma-docs/ui/lib/extension-markdown";

/** Path of the community registry inside the prisma/web repository. */
export const COMMUNITY_REGISTRY_PATH = "packages/ui/src/data/extensions/community.json";

/** Where an extension's "how to use" code for its detail page lives, in prisma/web. */
export const USAGE_SNIPPETS_PATH = "apps/site/src/components/extensions/usage-snippets.ts";

const httpsUrl = z
  .string()
  .trim()
  .min(1, "Add the repository URL.")
  .url("Use a full URL, such as https://github.com/you/example.")
  .refine((value) => value.startsWith("https://"), "Use an https URL.");

/** The form's example text, rejected if it comes back unchanged. */
export const SUMMARY_PLACEHOLDER = "Typed JSON columns described and enforced by a zod schema.";
export const DESCRIPTION_PLACEHOLDER =
  "What your extension does for a Prisma ORM project, and the problem it solves.\n\n- Anything the database needs installed first, such as a Postgres extension\n- What it doesn't do yet";

/**
 * The longest description, in characters: Markdown for the "What it does"
 * section of the extension's page. The registry check uses the same cap.
 */
export const DESCRIPTION_MAX = 4000;

const countWords = (value: string) =>
  value.split(/\s+/).filter((word) => /[a-z]/i.test(word)).length;

/**
 * Keyboard mash, lorem ipsum, or nothing but test words. Prose that mentions
 * testing (an extension for test helpers, say) is fine.
 */
function isFiller(value: string) {
  return /lorem ipsum|asdf|qwerty/i.test(value) || /^\W*(?:test(?:s|ing)?\b\W*)+$/i.test(value);
}

/**
 * The words of a Markdown text without its code: the text of every node
 * except code blocks (fenced, indented, or left unclosed) and inline code.
 * Parsed with the same parser that renders descriptions, so what counts as
 * code here is exactly what the page shows as code.
 */
export function withoutCode(markdown: string): string {
  // Inline pieces join as written, so **bold** inside a word stays one word;
  // each block ends with a line break, so blocks never run together.
  const textOf = (node: MarkdownNode): string => {
    if (node.type === "code" || node.type === "inlineCode" || node.type === "html") return "";
    if (node.type === "text") return node.value ?? "";
    if (node.type === "break") return "\n";
    const inner = (node.children ?? []).map(textOf).join("");
    return INLINE.has(node.type) ? inner : `${inner}\n`;
  };
  return textOf(parseExtensionMarkdown(markdown)).trim();
}

// Images render as nothing, so they join the text around them like other inline nodes.
const INLINE = new Set([
  "emphasis",
  "strong",
  "delete",
  "link",
  "linkReference",
  "image",
  "imageReference",
]);

/**
 * One line without `{ } < >`. The summary, author name, and databases are also
 * listed in the docs, whose pages use those characters as markup.
 */
function singleLine<T extends z.ZodType<string>>(schema: T) {
  return schema
    .refine((value) => !/[\r\n\u2028\u2029]/.test(value), { message: "Write it on one line." })
    .refine((value) => !/[{}<>]/.test(value), { message: "Leave out the characters { } < and >." });
}

/**
 * Text a person wrote about the extension: long enough to say something, and
 * free of the obvious filler (keyboard mashing, all capitals, the form's own
 * example). A maintainer still reads every submission; this keeps the junk
 * from reaching them.
 */
function prose(options: {
  min: number;
  max: number;
  minWords: number;
  placeholder: string;
  allowLinks: boolean;
  /** Markdown: its code is left out of the word count and the checks on the writing. */
  markdown?: boolean;
}) {
  // Parsed once per value, and not at all past the length limit, which
  // rejects it anyway: the checks below run even after .max() fails.
  let last: { value: string; writing: string } | undefined;
  const writing = (value: string) => {
    if (!options.markdown || value.length > options.max) return value;
    if (last?.value !== value) last = { value, writing: withoutCode(value) };
    return last.writing;
  };
  return z
    .string()
    .trim()
    .min(options.min, `Write at least ${options.min} characters.`)
    .max(options.max, `Keep it to ${options.max} characters.`)
    .refine((value) => countWords(writing(value)) >= options.minWords, {
      message: `Use at least ${options.minWords} words.`,
    })
    .refine((value) => !/([a-z])\1{3,}/i.test(writing(value)), {
      message: "Remove the repeated letters.",
    })
    .refine((value) => !/[A-Z]/.test(writing(value)) || /[a-z]/.test(writing(value)), {
      message: "Write it in sentence case, not capitals.",
    })
    .refine((value) => !isFiller(writing(value)), { message: "Describe the extension itself." })
    .refine((value) => value !== options.placeholder, {
      message: "That is the example. Describe your extension.",
    })
    .refine((value) => options.allowLinks || !/https?:\/\/|www\./i.test(value), {
      message: "Leave links out. The repository link is added for you.",
    });
}

/** A valid npm package name: lowercase, with an optional `@scope/`. */
export const NPM_PACKAGE_NAME = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

/**
 * Shape of the submission form. Shared by the client form and the API route.
 * The form asks for what only the author knows; slug, display name, and the
 * author link are derived from the package name and repository.
 */
export const submissionSchema = z.object({
  package: z
    .string()
    .trim()
    .min(1, "Add the package name.")
    .max(214, "npm package names are at most 214 characters.")
    .regex(NPM_PACKAGE_NAME, "Use the name as npm lists it: lowercase, with an optional @scope/."),
  repo: httpsUrl,
  tldr: singleLine(
    prose({
      min: 30,
      max: 140,
      minWords: 5,
      placeholder: SUMMARY_PLACEHOLDER,
      allowLinks: false,
    }),
  ),
  description: prose({
    min: 80,
    max: DESCRIPTION_MAX,
    minWords: 12,
    placeholder: DESCRIPTION_PLACEHOLDER,
    allowLinks: true,
    markdown: true,
  }),
  databases: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase names such as cockroachdb."),
    )
    .min(1, "Pick at least one database.")
    .max(6, "List at most six databases."),
  authorName: singleLine(
    z
      .string()
      .trim()
      .min(1, "Add your name or your organization's.")
      .max(80, "Keep it to 80 characters."),
  ),
  /** What it adds, which files it under Databases, Column types, or Middleware. */
  kind: z.enum(EXTENSION_KINDS).optional(),
  level: z.enum(MATURITY_LEVELS, { message: "Pick the level that fits your package." }),
  /** Honeypot. Real users never fill it; the route drops anything that does. */
  website: z.string().optional(),
});

export type SubmissionInput = z.infer<typeof submissionSchema>;

/** Derive a directory slug (and display name) from an npm package name. */
export function slugFromPackage(packageName: string): string {
  return packageName
    .trim()
    .toLowerCase()
    .replace(/^@[^/]+\//, "")
    .replace(/^(prisma-)?(orm-)?extension-/, "")
    .replace(/^prisma-/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The author's profile link: the owner of a GitHub or GitLab repository, or
 * the repository itself for any other host.
 */
export function authorUrlFromRepo(repo: string): string {
  const url = new URL(repo);
  const owner = url.pathname.split("/").filter(Boolean)[0];
  if (owner && (url.hostname === "github.com" || url.hostname === "gitlab.com")) {
    return `${url.origin}/${owner}`;
  }
  return repo;
}

/**
 * The registry's tags for what an extension adds: the directory files an
 * entry tagged `database` or `middleware` under those, and anything else
 * under column types.
 */
export function tagsForKind(kind: ExtensionKind = "column-types"): string[] {
  return kind === "column-types" ? [] : [kind];
}

export function toRegistryEntry(input: SubmissionInput, addedAt: string): ExtensionEntry {
  const slug = slugFromPackage(input.package);
  const entry: ExtensionEntry = {
    slug,
    name: slug,
    package: input.package,
    source: "community",
    level: input.level,
    tldr: input.tldr,
    description: input.description,
    // The form can name a database twice (checkbox plus the free-form field).
    databases: [...new Set(input.databases)],
    tags: tagsForKind(input.kind),
    repo: input.repo,
    author: { name: input.authorName, url: authorUrlFromRepo(input.repo) },
    addedAt,
  };
  const problems = validateExtensionEntry(entry);
  if (problems.length > 0) throw new SubmissionError(400, problems.join("; "));
  return entry;
}

export class SubmissionError extends Error {
  constructor(
    public status: number,
    message: string,
    public fallbackUrl?: string,
    /** The form field the error belongs to, so the form can show it there. */
    public field?: "package" | "repo",
  ) {
    super(message);
  }
}

/**
 * The registry entry a package would collide with, by package name or by the
 * slug derived from it, including hidden entries: the same rules
 * `assertNotListed` applies on the server, so the form can say so at once.
 */
export function findListed(packageName: string): { entry: ExtensionEntry; hidden: boolean } | null {
  const name = packageName.trim().toLowerCase();
  const slug = slugFromPackage(name);
  const matches = (entry: ExtensionEntry) =>
    entry.package.toLowerCase() === name || (slug !== "" && entry.slug === slug);
  const shown = extensions.find(matches);
  if (shown) return { entry: shown, hidden: false };
  const hidden = hiddenExtensions.find(matches);
  return hidden ? { entry: hidden, hidden: true } : null;
}

/** Reject entries that collide with anything already listed. */
export function assertNotListed(entry: ExtensionEntry, current: ExtensionEntry[]) {
  const all = [...extensions, ...hiddenExtensions, ...current];
  if (all.some((listed) => listed.slug === entry.slug)) {
    throw new SubmissionError(409, `An extension with the slug "${entry.slug}" is already listed.`);
  }
  if (all.some((listed) => listed.package === entry.package)) {
    throw new SubmissionError(409, `${entry.package} is already listed.`);
  }
}

const UPSTREAM_TIMEOUT_MS = 10_000;

/**
 * `fetch` with a deadline, so a stalled npm or GitHub request fails the
 * submission with a clear status instead of holding the route open until the
 * platform kills it. `read` runs inside the same guard because the deadline
 * also covers the body: once the signal fires, `response.json()` rejects with
 * the same `TimeoutError` the request itself would. A timeout is 504; any
 * other transport failure is 502. A `SubmissionError` thrown by `read` passes
 * through unchanged.
 */
async function fetchUpstream<T>(
  what: string,
  url: string,
  init: RequestInit,
  read: (response: Response) => Promise<T>,
): Promise<T> {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    return await read(response);
  } catch (error) {
    if (error instanceof SubmissionError) throw error;
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new SubmissionError(
      timedOut ? 504 : 502,
      `Could not reach ${what}${timedOut ? " in time" : ""}. Try again in a minute.`,
    );
  }
}

const SHORTHAND_HOSTS: Record<string, string> = {
  github: "github.com",
  gitlab: "gitlab.com",
  bitbucket: "bitbucket.org",
};

const OWNER_NAME_HOSTS = new Set(["github.com", "bitbucket.org"]);

/**
 * Whether two repository keys name the same project, allowing either to be a
 * page inside the other: on hosts that nest projects a view URL such as
 * /tree/main or /commits/main keeps its extra segments, whether npm lists it
 * or the visitor types it. Sibling projects (proj-a, proj-b) never match.
 */
export function repositoryContains(listedKey: string, submittedKey: string): boolean {
  return (
    submittedKey === listedKey ||
    submittedKey.startsWith(`${listedKey}/`) ||
    listedKey.startsWith(`${submittedKey}/`)
  );
}

/**
 * Reduce a repository reference to `host/owner/name`, lowercased, so the forms
 * npm accepts compare equal to the URL someone types: `git+https://…`,
 * `git://…`, `git+ssh://git@…`, `git@host:owner/name.git`, `github:owner/name`,
 * and the bare `owner/name` GitHub shorthand. On GitHub and Bitbucket anything
 * past the name (a monorepo's `/tree/main/packages/x`) is ignored; elsewhere
 * the key is the full project path. Null when it is none of these.
 */
export function repositoryKey(reference: string): string | null {
  let value = reference.trim();
  const shorthand = value.match(/^(?:(github|gitlab|bitbucket):)?([\w.-]+)\/([\w.-]+)$/i);
  if (shorthand) {
    const host = SHORTHAND_HOSTS[(shorthand[1] ?? "github").toLowerCase()];
    value = `https://${host}/${shorthand[2]}/${shorthand[3]}`;
  }
  const scp = value.match(/^[\w.-]+@([\w.-]+):(?!\/\/)(.+)$/);
  if (scp) value = `https://${scp[1]}/${scp[2]}`;
  value = value.replace(/^git\+/, "");

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!url.hostname) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const segments = url.pathname.split("/").filter(Boolean);
  // GitHub and Bitbucket repositories are owner/name, and anything after it
  // (/tree/main/packages/a, /src/main) points inside one. GitLab and other
  // servers nest projects in groups, where any word can be a group name, so
  // keep the whole path up to GitLab's /-/ view marker. A view URL on such a
  // host still matches its repository through repositoryContains.
  const end = segments.indexOf("-");
  const path = OWNER_NAME_HOSTS.has(host)
    ? segments.slice(0, 2)
    : segments.slice(0, end === -1 ? undefined : end);
  if (path.length < 2) return null;
  return `${host}/${path
    .join("/")
    .toLowerCase()
    .replace(/\.git$/, "")}`;
}

/** The repository URL of an npm manifest's `repository` field, if it has one. */
function manifestRepository(manifest: unknown): string | null {
  if (!manifest || typeof manifest !== "object") return null;
  const repository = (manifest as { repository?: unknown }).repository;
  if (typeof repository === "string") return repository;
  if (repository && typeof repository === "object") {
    const url = (repository as { url?: unknown }).url;
    if (typeof url === "string") return url;
  }
  return null;
}

/**
 * The package's latest manifest (registry.npmjs.org/<name>/latest), or null
 * when it is not published. Reads `latest`, not the whole package document,
 * which can run to megabytes for a package with many releases. A manifest
 * that is not JSON comes back as an empty object: it is still published.
 */
export async function fetchNpmManifest(packageName: string): Promise<unknown> {
  return fetchUpstream(
    "the npm registry",
    `https://registry.npmjs.org/${encodeURIComponent(packageName)}/latest`,
    { headers: { accept: "application/json" } },
    async (response) => {
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new SubmissionError(502, "Could not reach the npm registry. Try again in a minute.");
      }
      // Malformed JSON reads as a manifest with no metadata; a timeout or a
      // dropped connection while reading the body is still an upstream error.
      const manifest = await response.json().catch((error: unknown) => {
        if (error instanceof SyntaxError) return null;
        throw error;
      });
      return (manifest ?? {}) as unknown;
    },
  );
}

/**
 * Confirm the package is published before we open a pull request for it, and,
 * given the submitted repository, that it is the one the package's latest
 * release names in `package.json`. That catches a mistyped URL and a listing
 * for someone else's package. A package that names no repository, or one we
 * cannot read, passes: the reviewer still sees both links in the pull request.
 */
/**
 * What the repository comparison established: the same project, one link
 * pointing inside the other (a view URL on a host that nests projects), or no
 * comparison because npm lists no repository we could read.
 */
export type RepositoryCheck =
  | { kind: "same" }
  | { kind: "related"; listed: string }
  | { kind: "unchecked" };

export async function assertPublishedOnNpm(
  packageName: string,
  repo?: string,
): Promise<{ repository: RepositoryCheck }> {
  const manifest = await fetchNpmManifest(packageName);
  if (manifest === null) {
    throw new SubmissionError(400, `${packageName} is not published on npm.`, undefined, "package");
  }

  if (!repo) return { repository: { kind: "unchecked" } };
  const listed = manifestRepository(manifest);
  const listedKey = listed ? repositoryKey(listed) : null;
  const submittedKey = repositoryKey(repo);
  if (listedKey && submittedKey && !repositoryContains(listedKey, submittedKey)) {
    throw new SubmissionError(
      400,
      `npm lists https://${listedKey} for ${packageName}. Use that repository, or fix the repository field in package.json and publish again.`,
      undefined,
      "repo",
    );
  }
  // Say exactly what was established, so the pull request claims no more.
  if (!listedKey || !submittedKey) return { repository: { kind: "unchecked" } };
  if (listedKey === submittedKey) return { repository: { kind: "same" } };
  return { repository: { kind: "related", listed: `https://${listedKey}` } };
}

const SCALAR = String.raw`(?:"[^"\n]*"|-?\d+(?:\.\d+)?|true|false|null)`;
const SCALAR_ARRAY = new RegExp(String.raw`\[\n\s+(${SCALAR}(?:,\n\s+${SCALAR})*)\n\s+\]`, "g");

/**
 * Print the registry the way the checked-in file is formatted: two-space JSON
 * with scalar arrays (`databases`, `tags`) on one line and objects expanded,
 * which is what `oxfmt` keeps the file as. Keeps the pull request diff to the
 * added entry only. `apps/site/scripts/extensions-registry.test.ts` checks it
 * reproduces both registry files byte for byte.
 */
export function formatRegistry(entries: ExtensionEntry[]): string {
  const json = JSON.stringify(entries, null, 2).replace(
    SCALAR_ARRAY,
    (_match, items: string) => `[${items.split(/,\n\s+/).join(", ")}]`,
  );
  return `${json}\n`;
}

/**
 * Only accept posts from our own pages. Browsers set `Origin` on cross-site
 * POSTs and a page cannot forge it, so matching it against the request host
 * (plus the production hosts and local development) keeps third-party sites
 * from submitting through a visitor's browser.
 */
export function isTrustedOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  return (
    (host !== null && url.host === host) ||
    url.host === "prisma.io" ||
    url.host === "www.prisma.io" ||
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1"
  );
}

/** A prefilled GitHub issue for when automatic pull requests are unavailable. */
export function buildFallbackIssueUrl(repo: string, entry: ExtensionEntry): string {
  const title = `Extension submission: ${entry.name}`;
  const body = [
    `Please add this extension to \`${COMMUNITY_REGISTRY_PATH}\`.`,
    "",
    "```json",
    JSON.stringify(entry, null, 2),
    "```",
  ].join("\n");
  const params = new URLSearchParams({ title, body, labels: "extensions" });
  return `https://github.com/${repo}/issues/new?${params.toString()}`;
}

type GitHubConfig = { token: string; repo: string; baseBranch: string };

export function getGitHubConfig(): GitHubConfig | null {
  const token = process.env.GITHUB_EXTENSIONS_TOKEN;
  if (!token) return null;
  return {
    token,
    repo: process.env.EXTENSIONS_REPO ?? "prisma/web",
    baseBranch: process.env.EXTENSIONS_BASE_BRANCH ?? "main",
  };
}

async function github<T>(
  config: GitHubConfig,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = init.method ?? "GET";
  return fetchUpstream(
    "GitHub",
    `https://api.github.com${path}`,
    {
      method,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${config.token}`,
        "x-github-api-version": "2022-11-28",
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    },
    async (response) => {
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new SubmissionError(
          502,
          `GitHub returned ${response.status} for ${method} ${path}: ${detail.slice(0, 200)}`,
        );
      }
      return (await response.json()) as T;
    },
  );
}

/** Read the community registry as it is on the base branch right now. */
export async function fetchCurrentRegistry(
  config: GitHubConfig,
): Promise<{ entries: ExtensionEntry[]; sha: string }> {
  const file = await github<{ content: string; sha: string }>(
    config,
    `/repos/${config.repo}/contents/${COMMUNITY_REGISTRY_PATH}?ref=${encodeURIComponent(config.baseBranch)}`,
  );
  const decoded = Buffer.from(file.content, "base64").toString("utf8");
  return { entries: JSON.parse(decoded) as ExtensionEntry[], sha: file.sha };
}

/**
 * The GitHub user or organization that owns a github.com repository URL, or
 * null for other hosts and anything that is not a plain login.
 */
export function githubOwner(repo: string): string | null {
  try {
    const url = new URL(repo);
    if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
    const owner = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(owner) ? owner : null;
  } catch {
    return null;
  }
}

/**
 * The description of a submission's pull request. The pull request is opened
 * by the site's token, not the submitter, so it mentions the repository's
 * owner: GitHub then notifies them and they can answer review questions. A
 * form submission carries no usage example, so the checklist asks the
 * reviewer to add one from the README before merging.
 */
export function pullRequestBody(
  entry: ExtensionEntry,
  { repository = { kind: "unchecked" } }: { repository?: RepositoryCheck } = {},
): string {
  const owner = githubOwner(entry.repo);
  return [
    `Adds **${entry.name}** (\`${entry.package}\`) to the community extension directory.`,
    "",
    `> ${entry.tldr}`,
    "",
    `- Maturity level: ${entry.level === null ? "none" : MATURITY_LEVEL_LABELS[entry.level]}`,
    `- Databases: ${entry.databases.join(", ")}`,
    `- Source: ${entry.repo}`,
    `- Author: [${entry.author.name}](${entry.author.url})`,
    "",
    "Submitted through https://www.prisma.io/extensions/submit. The entry passed schema",
    "validation and the package resolves on npm.",
    repository.kind === "same"
      ? "npm lists this repository for it."
      : repository.kind === "related"
        ? `npm lists ${repository.listed}, a page in the same repository.`
        : "npm lists no repository we could compare.",
    ...(owner
      ? ["", `@${owner}: this pull request lists your extension. Review questions will come here.`]
      : []),
    "",
    "Before merging:",
    "",
    "- [ ] It targets Prisma ORM 8, and its README shows how to register it.",
    `- [ ] Add a usage example for \`${entry.slug}\` to \`HAND_WRITTEN\` in \`${USAGE_SNIPPETS_PATH}\`, from the README's registration code: ${entry.repo}#readme`,
    "",
    "The docs catalog table regenerates on push.",
  ].join("\n");
}

/** Create a branch, commit the updated registry, and open the pull request. */
export async function openPullRequest(
  config: GitHubConfig,
  entry: ExtensionEntry,
  current: { entries: ExtensionEntry[]; sha: string },
  checks: { repository?: RepositoryCheck } = {},
): Promise<{ url: string; number: number }> {
  const base = await github<{ object: { sha: string } }>(
    config,
    `/repos/${config.repo}/git/ref/heads/${encodeURIComponent(config.baseBranch)}`,
  );
  const branch = `extensions/add-${entry.slug}-${Date.now().toString(36)}`;
  await github(config, `/repos/${config.repo}/git/refs`, {
    method: "POST",
    body: { ref: `refs/heads/${branch}`, sha: base.object.sha },
  });

  const next = [...current.entries, entry].sort((a, b) => a.name.localeCompare(b.name));
  await github(config, `/repos/${config.repo}/contents/${COMMUNITY_REGISTRY_PATH}`, {
    method: "PUT",
    body: {
      message: `feat(extensions): list ${entry.name}`,
      content: Buffer.from(formatRegistry(next), "utf8").toString("base64"),
      sha: current.sha,
      branch,
    },
  });

  const body = pullRequestBody(entry, checks);

  const pull = await github<{ html_url: string; number: number }>(
    config,
    `/repos/${config.repo}/pulls`,
    {
      method: "POST",
      body: {
        title: `feat(extensions): list ${entry.name}`,
        head: branch,
        base: config.baseBranch,
        body,
        maintainer_can_modify: true,
      },
    },
  );

  // Labels are best effort: a missing label must not fail the submission.
  await github(config, `/repos/${config.repo}/issues/${pull.number}/labels`, {
    method: "POST",
    body: { labels: ["extensions"] },
  }).catch(() => undefined);

  return { url: pull.html_url, number: pull.number };
}
