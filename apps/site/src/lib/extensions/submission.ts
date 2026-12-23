import { z } from "zod";
import {
  extensions,
  getNpmUrl,
  hiddenExtensions,
  MATURITY_LEVELS,
  RESERVED_SLUGS,
  SLUG_PATTERN,
  validateExtensionEntry,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";
import { EXTENSION_KINDS, type ExtensionKind } from "@/components/extensions/kinds";
import { EXTENSION_KEYWORD, prefillFromManifest } from "./npm-manifest";
import { parseExtensionMarkdown, type MarkdownNode } from "@prisma-docs/ui/lib/extension-markdown";

/** Path of the community registry inside the prisma/web repository. */
export const COMMUNITY_REGISTRY_PATH = "packages/ui/src/data/extensions/community.json";

/** Where an extension's "how to use" code for its detail page lives, in prisma/web. */
export const USAGE_SNIPPETS_PATH = "apps/site/src/components/extensions/usage-snippets.ts";

const httpsUrl = z
  .string()
  .trim()
  .min(1, "Add the repository URL.")
  .max(300, "Keep the URL to 300 characters.")
  .url("Use a full URL, such as https://github.com/you/example.")
  .refine((value) => value.startsWith("https://"), "Use an https URL.")
  .refine((value) => !/\s/.test(value), "Remove the spaces from the URL.")
  .refine(
    (value) => {
      if (!URL.canParse(value)) return true;
      const { username, password, port } = new URL(value);
      return !username && !password && !port;
    },
    { message: "Leave the username, password, and port out of the URL." },
  )
  .transform((value) => value.replace(/[?#].*$/, ""));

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
 * One line without `{ } < >`. The summary and the author name are also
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

/** A listing's address is at most this long, as the registry check requires. */
const SLUG_MAX = 64;

/** Letters, digits, and simple punctuation, so that a title reads as a name and holds no markup. */
const LISTING_TITLE = /^[\p{L}\p{N}][\p{L}\p{N} .,&+()'/:_-]*$/u;

/**
 * Shape of the submission form. Shared by the client form and the API route.
 * The form asks for what only the author knows. The listing's address and
 * title come from the package name unless the author chooses them, and the
 * author link from the repository, once npm confirms it.
 */
export const submissionSchema = z.object({
  package: z
    .string()
    .trim()
    .min(1, "Add the package name.")
    .max(214, "npm package names are at most 214 characters.")
    .regex(NPM_PACKAGE_NAME, "Use the name as npm lists it: lowercase, with an optional @scope/."),
  repo: httpsUrl,
  /** The listing's address, prisma.io/extensions/<slug>. Empty means the one from the package name. */
  slug: z
    .string()
    .trim()
    .max(SLUG_MAX, `Keep it to ${SLUG_MAX} characters.`)
    .refine((value) => value === "" || SLUG_PATTERN.test(value), {
      message: "Use lowercase letters and digits, with single dashes between them.",
    })
    .optional(),
  /** The title on its card and page. Empty means the slug. */
  name: z
    .string()
    .trim()
    .max(50, "Keep it to 50 characters.")
    .refine((value) => value === "" || LISTING_TITLE.test(value), {
      message:
        "Start with a letter or digit, and use only letters, digits, spaces, and . , & + ( ) ' / : _ -",
    })
    .optional(),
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
});

export type SubmissionInput = z.infer<typeof submissionSchema>;

/** The listing's address: the one the author chose, or the one from the package name. */
export function listingSlug(input: { package: string; slug?: string }): string {
  return input.slug?.trim() || slugFromPackage(input.package);
}

/** Derive a directory slug (and display name) from an npm package name. */
export function slugFromPackage(packageName: string): string {
  return packageName
    .trim()
    .toLowerCase()
    .replace(/^@[^/]+\//, "")
    .replace(/^(prisma-)?(orm-)?(extension-)?/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The author's link: the owner of a GitHub or GitLab repository, or the
 * repository itself for any other host. Anyone can type any repository, so
 * unless npm lists it for the package the link is the package's npm page.
 */
export function authorUrl(
  input: { package: string; repo: string },
  check: RepositoryCheck,
): string {
  if (check.kind === "unchecked") return getNpmUrl(input);
  const { repo } = input;
  const url = new URL(repo);
  const owner = url.pathname.split("/").filter(Boolean)[0];
  const host = url.hostname.replace(/^www\./, "");
  if (owner && (host === "github.com" || host === "gitlab.com")) {
    return `https://${host}/${owner}`;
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

export function toRegistryEntry(
  input: SubmissionInput,
  addedAt: string,
  repository: RepositoryCheck,
): ExtensionEntry {
  const slug = listingSlug(input);
  const entry: ExtensionEntry = {
    slug,
    name: input.name || slug,
    package: input.package,
    source: "community",
    level: input.level,
    tldr: input.tldr,
    description: input.description,
    // The form can name a database twice (checkbox plus the free-form field).
    databases: [...new Set(input.databases)],
    tags: tagsForKind(input.kind),
    repo: input.repo,
    author: { name: input.authorName, url: authorUrl(input, repository) },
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
    /** The form field the error belongs to, so the form can show it there. */
    public field?: "package" | "repo" | "slug",
  ) {
    super(message);
  }
}

/** The registry entry that already lists this package, hidden entries included. */
export function findListed(packageName: string): { entry: ExtensionEntry; hidden: boolean } | null {
  const name = packageName.trim().toLowerCase();
  const matches = (entry: ExtensionEntry) => entry.package.toLowerCase() === name;
  const shown = extensions.find(matches);
  if (shown) return { entry: shown, hidden: false };
  const hidden = hiddenExtensions.find(matches);
  return hidden ? { entry: hidden, hidden: true } : null;
}

/** Why a listing can't have this address, or null when it can. */
export function slugProblem(slug: string): string | null {
  if (slug.length > SLUG_MAX || !SLUG_PATTERN.test(slug)) {
    return `Choose an address of at most ${SLUG_MAX} lowercase letters, digits, and dashes.`;
  }
  if (
    RESERVED_SLUGS.includes(slug) ||
    [...extensions, ...hiddenExtensions].some((listed) => listed.slug === slug)
  ) {
    return `The address "${slug}" is taken. Choose another one.`;
  }
  return null;
}

/** An address that is free for a package whose short name is taken: its npm scope, then the name. */
export function suggestSlug(packageName: string): string | null {
  const scope = packageName.trim().match(/^@([^/]+)\//)?.[1];
  if (!scope) return null;
  const slug = `${slugFromPackage(scope)}-${slugFromPackage(packageName)}`;
  return slugProblem(slug) === null ? slug : null;
}

/** Reject a package that is already listed, or an address that is taken. */
export function assertNotListed(listing: Pick<ExtensionEntry, "slug" | "package">) {
  if (findListed(listing.package)) {
    throw new SubmissionError(409, `${listing.package} is already listed.`, "package");
  }
  const problem = slugProblem(listing.slug);
  if (problem) throw new SubmissionError(409, problem, "slug");
}

const UPSTREAM_TIMEOUT_MS = 10_000;

/**
 * `fetch` with a deadline, so a stalled npm request fails the
 * submission with a clear status instead of holding the route open until the
 * platform kills it. `read` runs inside the same guard because the deadline
 * also covers the body: once the signal fires, `response.json()` rejects with
 * the same `TimeoutError` the request itself would. A timeout is 504; any
 * other transport failure is 502. A `SubmissionError` thrown by `read` passes
 * through unchanged.
 */
async function fetchUpstream<T>(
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
      `Could not reach the npm registry${timedOut ? " in time" : ""}. Try again in a minute.`,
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
 * What the repository comparison established: the same project, one link
 * pointing inside the other (a view URL on a host that nests projects), or no
 * comparison because npm lists no repository we could read.
 */
export type RepositoryCheck = { kind: "same" | "related"; listed: string } | { kind: "unchecked" };

/** What npm says about a submitted package, for the maintainer who reviews it. */
export type NpmCheck = {
  repository: RepositoryCheck;
  /** Whether its package.json has the keyword that every community extension lists. */
  hasKeyword: boolean;
};

/** Compare the repository npm lists for a package with the one submitted for it. */
export function compareRepositories(
  listed: string | null,
  submitted: string,
): RepositoryCheck | { kind: "different"; listed: string } {
  const listedKey = listed ? repositoryKey(listed) : null;
  const submittedKey = repositoryKey(submitted);
  if (!listedKey || !submittedKey) return { kind: "unchecked" };
  const url = `https://${listedKey}`;
  if (listedKey === submittedKey) return { kind: "same", listed: url };
  return repositoryContains(listedKey, submittedKey)
    ? { kind: "related", listed: url }
    : { kind: "different", listed: url };
}

/**
 * Confirm the package is published, and,
 * given the submitted repository, that it is the one the package's latest
 * release names in `package.json`. That catches a mistyped URL and a listing
 * for someone else's package. A package that names no repository, or one we
 * cannot read, passes as unchecked: the listing then credits nobody, and the
 * issue asks the maintainer to check the repository.
 */
export async function assertPublishedOnNpm(packageName: string, repo?: string): Promise<NpmCheck> {
  const manifest = await fetchNpmManifest(packageName);
  if (manifest === null) {
    throw new SubmissionError(400, `${packageName} is not published on npm.`, "package");
  }

  const { hasKeyword } = prefillFromManifest(manifest);
  if (!repo) return { repository: { kind: "unchecked" }, hasKeyword };
  const repository = compareRepositories(manifestRepository(manifest), repo);
  if (repository.kind === "different") {
    throw new SubmissionError(
      400,
      `npm lists ${repository.listed} for ${packageName}. Use that repository, or fix the repository field in package.json and publish again.`,
      "repo",
    );
  }
  return { repository, hasKeyword };
}

const NEW_ISSUE_URL = "https://github.com/prisma/web/issues/new";
/**
 * The longest link to a prefilled issue, encoded once more. GitHub sends an
 * author who is signed out to a login page whose address holds the link in
 * that form. GitHub kept 7,200 characters there and dropped 7,900, and then the
 * author never comes back to the issue.
 */
export const ISSUE_URL_MAX = 7000;

/**
 * The GitHub issue an author posts to have their extension listed. A
 * maintainer adds it by copying the entry into the registry.
 *
 * A long description doesn't fit in the link. The issue then has a line to
 * replace, and `paste` is what the author copies into it.
 */
export function submissionIssue(
  entry: ExtensionEntry,
  npm: NpmCheck,
): { url: string; paste: string | null } {
  const listing = ["```json", JSON.stringify(entry, null, 2), "```"].join("\n");
  const url = issueUrl(entry, npm, listing);
  if (encodeURIComponent(url).length <= ISSUE_URL_MAX) return { url, paste: null };
  return {
    url: issueUrl(entry, npm, "**Replace this line with the listing you copied from the form.**"),
    paste: listing,
  };
}

function issueUrl(entry: ExtensionEntry, npm: NpmCheck, listing: string): string {
  const listed = npm.repository.kind === "unchecked" ? null : npm.repository.listed;
  const npmPage = getNpmUrl(entry);
  const body = [
    "Please list this extension at https://www.prisma.io/extensions.",
    "",
    listing,
    "",
    `What [npm](${npmPage}) said about \`${entry.package}\` when the form was filled in:`,
    "",
    listed
      ? encodeURIComponent(listed).length <= 300
        ? `- Its repository is \`${listed}\`.`
        : "- It lists a repository for the package, but its address is too long to show here."
      : "- It lists no repository that could be compared with the one in the entry, so the author link goes to npm.",
    npm.hasKeyword
      ? `- The package has the \`${EXTENSION_KEYWORD}\` keyword.`
      : `- The package doesn't have the \`${EXTENSION_KEYWORD}\` keyword.`,
    "",
    "Everything else in the entry is what the submitter wrote.",
    "",
    "For the maintainer who adds it:",
    "",
    "- [ ] Check the above on npm, because this text can be edited before it is posted.",
    "- [ ] The person posting this owns the package, or its owner wants it listed.",
    "- [ ] The package's dependencies and peer dependencies on `@prisma/orm-*` accept the current Prisma ORM release, and its README shows how to register it.",
    "- [ ] If the level is Generally Available, the README and version number don't contradict it, because the directory may feature it.",
    ...(listed
      ? []
      : [
          "- [ ] The repository is the package's own. If so, set `author.url` to its owner's profile.",
        ]),
    `- [ ] Copy the entry into \`${COMMUNITY_REGISTRY_PATH}\`, and set \`addedAt\` to today.`,
    `- [ ] Add a usage example for \`${entry.slug}\` to \`HAND_WRITTEN\` in \`${USAGE_SNIPPETS_PATH}\`, from the README.`,
  ].join("\n");
  const params = new URLSearchParams({
    title: `Extension submission: ${entry.slug}`,
    body,
  });
  return `${NEW_ISSUE_URL}?${params}`;
}
