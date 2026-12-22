import { repositoryKey } from "./submission";

/** The keyword every community extension lists in its package.json. */
export const EXTENSION_KEYWORD = "prisma-orm-extension";

export type NpmPrefill = {
  version: string | null;
  /** The package.json `description`, the natural one-line summary. */
  summary: string | null;
  /** An https URL for the `repository` field, into the package's folder for a GitHub monorepo. */
  repo: string | null;
  /** The name part of the `author` field. */
  authorName: string | null;
  hasKeyword: boolean;
};

const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

/** `"Jane Doe <jane@example.com> (https://jane.dev)"` or `{ name }` → `"Jane Doe"`. */
function authorName(author: unknown): string | null {
  if (typeof author === "string") return text(author.replace(/\s*[<(].*$/, ""));
  if (author && typeof author === "object") return text((author as { name?: unknown }).name);
  return null;
}

function repoUrl(repository: unknown): string | null {
  const reference =
    typeof repository === "string"
      ? repository
      : repository && typeof repository === "object"
        ? text((repository as { url?: unknown }).url)
        : null;
  const key = reference ? repositoryKey(reference) : null;
  if (!key) return null;
  const directory =
    repository && typeof repository === "object"
      ? text((repository as { directory?: unknown }).directory)
      : null;
  return key.startsWith("github.com/") && directory
    ? `https://${key}/tree/HEAD/${directory.replace(/^\.?\/+|\/+$/g, "")}`
    : `https://${key}`;
}

/**
 * What the submission form can fill in from a package's latest npm manifest
 * (registry.npmjs.org/<name>/latest). Every field is optional in the manifest,
 * so each one comes back null when it is missing or unusable.
 */
export function prefillFromManifest(manifest: unknown): NpmPrefill {
  const data = (manifest && typeof manifest === "object" ? manifest : {}) as Record<
    string,
    unknown
  >;
  const keywords = Array.isArray(data.keywords) ? data.keywords : [];
  return {
    version: text(data.version),
    summary: text(data.description),
    repo: repoUrl(data.repository),
    authorName: authorName(data.author),
    hasKeyword: keywords.some(
      (keyword) => typeof keyword === "string" && keyword.toLowerCase() === EXTENSION_KEYWORD,
    ),
  };
}
