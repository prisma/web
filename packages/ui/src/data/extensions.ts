/**
 * Prisma 8 extension directory registry.
 *
 * Two JSON files back the directory at prisma.io/extensions and the catalog
 * in the docs. `official.json` lists packages maintained by Prisma;
 * `community.json` lists packages maintained by everyone else and is the file
 * the submission form appends to. See ./extensions/README.md for the entry
 * shape and the submission flow.
 */
import communityEntries from "./extensions/community.json";
import officialEntries from "./extensions/official.json";

export const EXTENSION_SOURCES = ["official", "community"] as const;
/** Maturity levels of Prisma's versioning policy, which covers official entries only. */
export const MATURITY_LEVELS = ["ga", "release-candidate", "preview", "early-access"] as const;
/** What a community author says about their own package. Not a Prisma maturity level. */
export const COMMUNITY_STATUSES = ["stable", "release-candidate", "experimental"] as const;
/**
 * Databases Prisma 8 ships or plans today. `databases` on an entry is not
 * limited to this list: an extension that adds a new database names it here
 * with its own lowercase slug (for example `cockroachdb`).
 */
export const KNOWN_DATABASES = ["postgresql", "mongodb", "sqlite", "mysql"] as const;

export type ExtensionSource = (typeof EXTENSION_SOURCES)[number];
export type MaturityLevel = (typeof MATURITY_LEVELS)[number];
export type CommunityStatus = (typeof COMMUNITY_STATUSES)[number];

type BaseExtensionEntry = {
  /** URL segment on prisma.io/extensions/<slug>. Lowercase letters, digits, and dashes. */
  slug: string;
  /** Display name. */
  name: string;
  /** npm package name. */
  package: string;
  /** One sentence, shown on cards and in the docs table. */
  tldr: string;
  /** One short paragraph, shown on the detail page. Inline code allowed. */
  description: string;
  /**
   * Lowercase database slugs the extension works with, or, for an extension
   * that adds a database, the database it adds.
   */
  databases: string[];
  /** Lowercase keywords. `middleware` and `database` drive the docs tables. */
  tags: string[];
  /** Source repository URL. */
  repo: string;
  /** Documentation URL, if any. */
  docs?: string;
  /** Runnable example URL, if any. */
  example?: string;
  author: { name: string; url: string };
  /** ISO date (YYYY-MM-DD) the entry was added to the registry. */
  addedAt: string;
  /**
   * `true` keeps the entry in the registry file but off the directory, its
   * detail page, the sitemap, and the docs catalog tables. Delete the field to
   * list the entry again.
   */
  hidden?: boolean;
};

export type OfficialExtensionEntry = BaseExtensionEntry & {
  source: "official";
  /** The package's maturity level, or `null` for a package that keeps its own version numbers. */
  level: MaturityLevel | null;
};

export type CommunityExtensionEntry = BaseExtensionEntry & {
  source: "community";
  status: CommunityStatus;
};

export type ExtensionEntry = OfficialExtensionEntry | CommunityExtensionEntry;

export const EXTENSION_SOURCE_LABELS: Record<ExtensionSource, string> = {
  official: "By Prisma",
  community: "Community",
};

const DATABASE_LABELS: Record<string, string> = {
  postgresql: "PostgreSQL",
  mongodb: "MongoDB",
  sqlite: "SQLite",
  mysql: "MySQL",
  mariadb: "MariaDB",
  cockroachdb: "CockroachDB",
  mssql: "SQL Server",
  indexeddb: "IndexedDB",
};

/** Display name for a database slug; unknown slugs are capitalized. */
export function getDatabaseLabel(slug: string): string {
  return DATABASE_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

export const MATURITY_LEVEL_LABELS: Record<MaturityLevel, string> = {
  ga: "Generally Available",
  "release-candidate": "Release Candidate",
  preview: "Preview",
  "early-access": "Early Access",
};
export const NO_MATURITY_LEVEL_LABEL = "No maturity level";
export const MATURITY_LEVELS_URL = "/docs/versioning-and-support#maturity-levels";

export const COMMUNITY_STATUS_LABELS: Record<CommunityStatus, string> = {
  stable: "Stable",
  "release-candidate": "Release candidate",
  experimental: "Experimental",
};

/**
 * A submission only asks the author whether the extension is still experimental,
 * so that is the only status shown as the author's claim.
 */
export function describeCommunityStatus(status: "experimental"): string {
  return `The author marks it ${status}`;
}

export function getMaturityLabel(entry: OfficialExtensionEntry): string {
  return entry.level === null ? NO_MATURITY_LEVEL_LABEL : MATURITY_LEVEL_LABELS[entry.level];
}

/**
 * The badge a card or detail page shows next to the name, or `null` for none.
 * A GA official entry and a community entry its author does not mark
 * experimental get no badge.
 */
export function getMaturityBadge(
  entry: ExtensionEntry,
): { label: string; title: string; href?: string } | null {
  if (entry.source === "community") {
    if (entry.status !== "experimental") return null;
    return {
      label: COMMUNITY_STATUS_LABELS.experimental,
      title: describeCommunityStatus(entry.status),
    };
  }
  if (entry.level === "ga") return null;
  return {
    label: getMaturityLabel(entry),
    title:
      entry.level === null
        ? "Keeps its own version numbers, so Prisma's versioning policy does not cover it"
        : "Maturity level under Prisma's versioning policy",
    href: MATURITY_LEVELS_URL,
  };
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATABASE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NPM_PACKAGE_PATTERN = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** YYYY-MM-DD and a date that exists on the calendar (2026-02-30 does not). */
function isCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isNonEmptyString(value: unknown, max = 500): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function isOneOf<T extends readonly string[]>(values: T, value: unknown): value is T[number] {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

/**
 * Validate one registry entry. Returns a list of problems; an empty list means
 * the entry is valid. Used at module load (so a bad JSON edit fails the build)
 * and by the submission API before it opens a pull request.
 */
export function validateExtensionEntry(input: unknown): string[] {
  const problems: string[] = [];
  if (typeof input !== "object" || input === null) return ["entry must be an object"];
  const entry = input as Record<string, unknown>;

  if (!isNonEmptyString(entry.slug, 64) || !SLUG_PATTERN.test(entry.slug)) {
    problems.push("slug must be lowercase letters, digits, and dashes");
  }
  if (!isNonEmptyString(entry.name, 80)) problems.push("name is required (max 80 characters)");
  if (!isNonEmptyString(entry.package, 214) || !NPM_PACKAGE_PATTERN.test(entry.package)) {
    problems.push("package must be a valid npm package name");
  }
  if (!isOneOf(EXTENSION_SOURCES, entry.source)) {
    problems.push(`source must be one of ${EXTENSION_SOURCES.join(", ")}`);
  }
  if (entry.source === "official") {
    if (entry.level !== null && !isOneOf(MATURITY_LEVELS, entry.level)) {
      problems.push(`level must be one of ${MATURITY_LEVELS.join(", ")}, or null`);
    }
    if (entry.status !== undefined) problems.push("status is for community entries; use level");
  } else if (entry.source === "community") {
    if (!isOneOf(COMMUNITY_STATUSES, entry.status)) {
      problems.push(`status must be one of ${COMMUNITY_STATUSES.join(", ")}`);
    }
    if (entry.level !== undefined) problems.push("level is for official entries only");
  }
  if (!isNonEmptyString(entry.tldr, 140)) problems.push("tldr is required (max 140 characters)");
  if (!isNonEmptyString(entry.description, 600)) {
    problems.push("description is required (max 600 characters)");
  }
  if (
    !Array.isArray(entry.databases) ||
    entry.databases.length === 0 ||
    entry.databases.length > 6 ||
    !entry.databases.every(
      (database) => isNonEmptyString(database, 32) && DATABASE_SLUG_PATTERN.test(database),
    )
  ) {
    problems.push("databases must list 1 to 6 lowercase database slugs, such as postgresql");
  } else if (new Set(entry.databases).size !== entry.databases.length) {
    problems.push("databases must not repeat a slug");
  }
  if (
    !Array.isArray(entry.tags) ||
    entry.tags.length > 8 ||
    !entry.tags.every((tag) => isNonEmptyString(tag, 32) && tag === tag.toLowerCase())
  ) {
    problems.push("tags must be an array of up to 8 short lowercase strings");
  } else if (new Set(entry.tags).size !== entry.tags.length) {
    problems.push("tags must not repeat");
  }
  if (!isHttpsUrl(entry.repo)) problems.push("repo must be an https URL");
  if (entry.docs !== undefined && !isHttpsUrl(entry.docs)) {
    problems.push("docs must be an https URL when set");
  }
  if (entry.example !== undefined && !isHttpsUrl(entry.example)) {
    problems.push("example must be an https URL when set");
  }
  const author = entry.author as Record<string, unknown> | undefined;
  if (
    typeof author !== "object" ||
    author === null ||
    !isNonEmptyString(author.name, 80) ||
    !isHttpsUrl(author.url)
  ) {
    problems.push("author must have a name and an https url");
  }
  if (!isNonEmptyString(entry.addedAt, 10) || !isCalendarDate(entry.addedAt)) {
    problems.push("addedAt must be a real ISO date (YYYY-MM-DD)");
  }
  if (entry.hidden !== undefined && typeof entry.hidden !== "boolean") {
    problems.push("hidden must be true or false when set");
  }
  return problems;
}

function loadRegistry(entries: unknown[], source: ExtensionSource): ExtensionEntry[] {
  const file = `${source}.json`;
  const seen = new Set<string>();
  return entries.map((entry, index) => {
    const problems = validateExtensionEntry(entry);
    if (problems.length > 0) {
      throw new Error(`Invalid extension entry #${index + 1} in ${file}: ${problems.join("; ")}`);
    }
    const valid = entry as ExtensionEntry;
    if (valid.source !== source) {
      throw new Error(`Extension "${valid.slug}" in ${file} must have source "${source}"`);
    }
    if (seen.has(valid.slug)) {
      throw new Error(`Duplicate extension slug "${valid.slug}" in ${file}`);
    }
    seen.add(valid.slug);
    return valid;
  });
}

const registeredOfficial = loadRegistry(officialEntries, "official");
const registeredCommunity = loadRegistry(communityEntries, "community");

/**
 * Entries marked `hidden: true`. They are left out of every list below, so
 * nothing public shows them, but their slug and package stay reserved.
 */
export const hiddenExtensions: ExtensionEntry[] = [
  ...registeredOfficial,
  ...registeredCommunity,
].filter((entry) => entry.hidden === true);

export const officialExtensions: ExtensionEntry[] = registeredOfficial.filter(
  (entry) => entry.hidden !== true,
);
export const communityExtensions: ExtensionEntry[] = registeredCommunity.filter(
  (entry) => entry.hidden !== true,
);

/** Every registry entry, official first, each group sorted by name. */
export const extensions: ExtensionEntry[] = [
  ...[...officialExtensions].sort((a, b) => a.name.localeCompare(b.name)),
  ...[...communityExtensions].sort((a, b) => a.name.localeCompare(b.name)),
];

for (const entry of registeredCommunity) {
  if (registeredOfficial.some((official) => official.slug === entry.slug)) {
    throw new Error(
      `Extension slug "${entry.slug}" exists in both official.json and community.json`,
    );
  }
}

/** Every database slug any entry mentions, known ones first. */
export function getListedDatabases(entries: ExtensionEntry[] = extensions): string[] {
  const seen = new Set(entries.flatMap((entry) => entry.databases));
  const known = KNOWN_DATABASES.filter((database) => seen.has(database));
  const rest = [...seen]
    .filter((database) => !(KNOWN_DATABASES as readonly string[]).includes(database))
    .sort();
  return [...known, ...rest];
}

export function isMiddleware(entry: ExtensionEntry): boolean {
  return entry.tags.includes("middleware");
}

export function isDatabase(entry: ExtensionEntry): boolean {
  return entry.tags.includes("database");
}

export function getExtensionBySlug(slug: string): ExtensionEntry | undefined {
  return extensions.find((entry) => entry.slug === slug);
}

/** The shell command that adds the package to a project. */
export function getInstallCommand(entry: ExtensionEntry): string {
  return `npm install ${entry.package}`;
}

export function getNpmUrl(entry: ExtensionEntry): string {
  return `https://www.npmjs.com/package/${entry.package}`;
}

/** Absolute URL of the entry's page in the directory. */
export function getExtensionDirectoryUrl(entry: ExtensionEntry): string {
  return `https://www.prisma.io/extensions/${entry.slug}`;
}
