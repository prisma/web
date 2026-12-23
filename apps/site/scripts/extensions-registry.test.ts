/**
 * Pins the contracts the extension directory and its submission flow rely on:
 * the registry loader validates what the site and docs build from, and the
 * submission API writes `community.json` back in exactly the checked-in
 * format, so a submission pull request diffs as one added entry.
 */

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  assertDistinct,
  communityExtensions,
  extensions,
  getExtensionBySlug,
  getCardMaturity,
  hiddenExtensions,
  loadRegistry,
  officialExtensions,
  RESERVED_SLUGS,
  validateExtensionEntry,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";
import {
  assertNotListed,
  assertPublishedOnNpm,
  COMMUNITY_REGISTRY_PATH,
  DESCRIPTION_MAX,
  fetchCurrentRegistry,
  findListed,
  githubOwner,
  pullRequestBody,
  repositoryContains,
  formatRegistry,
  isTrustedOrigin,
  repositoryKey,
  slugFromPackage,
  slugProblem,
  suggestSlug,
  SUMMARY_PLACEHOLDER,
  SubmissionError,
  type NpmCheck,
  submissionSchema,
  toRegistryEntry,
  withoutCode,
} from "@/lib/extensions/submission";
import { prefillFromManifest } from "@/lib/extensions/npm-manifest";
import { AGENT_PROMPT, ENTRY_TYPE_PATH, USAGE_SNIPPETS_PATH } from "@/lib/extensions/agent-prompt";
import { BADGE_PATH, badgeMarkdown } from "@/lib/extensions/badge";
import {
  formatDownloadsCompact,
  formatDownloadsFull,
  getMonthlyDownloads,
  getMonthlyDownloadsFor,
} from "@/lib/extensions/downloads";

const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const REGISTRY_DIR = path.join(REPO_ROOT, "packages/ui/src/data/extensions");

const validInput = {
  package: "prisma-orm-extension-my-thing",
  repo: "https://github.com/someone/prisma-orm-extension-my-thing",
  tldr: "Adds a thing to PostgreSQL columns.",
  description: "A long enough description of the thing this extension adds to a Prisma 8 project.",
  databases: ["postgresql"],
  authorName: "Someone",
  website: "",
  level: "early-access" as const,
};

const CONFIRMED: NpmCheck = { repository: { kind: "same" }, hasKeyword: true };
const NO_REPOSITORY: NpmCheck = { repository: { kind: "unchecked" }, hasKeyword: true };
const NO_KEYWORD: NpmCheck = { repository: { kind: "same" }, hasKeyword: false };

test("every checked-in registry entry validates and slugs are unique across files", () => {
  for (const entry of [...officialExtensions, ...communityExtensions]) {
    assert.deepEqual(validateExtensionEntry(entry), [], entry.slug);
  }
  assert.equal(new Set(extensions.map((entry) => entry.slug)).size, extensions.length);
});

test("hidden entries stay out of the public lists but keep their slug and package reserved", () => {
  const listed = [...officialExtensions, ...communityExtensions, ...extensions];
  for (const file of ["community.json", "official.json"]) {
    const raw = JSON.parse(readFileSync(path.join(REGISTRY_DIR, file), "utf8")) as {
      slug: string;
      hidden?: boolean;
    }[];
    for (const entry of raw) {
      const isListed = listed.some((candidate) => candidate.slug === entry.slug);
      const isHidden = hiddenExtensions.some((candidate) => candidate.slug === entry.slug);
      assert.equal(isListed, entry.hidden !== true, entry.slug);
      assert.equal(isHidden, entry.hidden === true, entry.slug);
    }
  }
  for (const entry of hiddenExtensions) {
    assert.equal(getExtensionBySlug(entry.slug), undefined, entry.slug);
    assert.throws(() => assertNotListed(entry, []), SubmissionError, entry.slug);
  }
  const base = communityExtensions[0]!;
  assert.deepEqual(validateExtensionEntry({ ...base, hidden: true }), []);
  assert.match(validateExtensionEntry({ ...base, hidden: "yes" }).join("; "), /^hidden/);
});

test("validateExtensionEntry rejects malformed entries", () => {
  const base = communityExtensions[0]!;
  const problem = (patch: Record<string, unknown>) =>
    validateExtensionEntry({ ...base, ...patch }).join("; ");
  assert.match(problem({ slug: "Bad Slug" }), /^slug/);
  assert.match(problem({ package: "Not A Package" }), /^package/);
  assert.match(problem({ repo: "http://insecure.example" }), /^repo/);
  assert.match(problem({ databases: [] }), /^databases/);
  assert.match(problem({ databases: ["postgresql", "postgresql"] }), /repeat/);
  assert.match(problem({ tags: ["json", "json"] }), /repeat/);
  assert.match(problem({ tags: ["Middleware"] }), /lowercase/);
  assert.match(problem({ author: { name: "x", url: "ftp://x" } }), /^author/);
  assert.match(problem({ addedAt: "09/09/2026" }), /^addedAt/);
  assert.match(problem({ addedAt: "2026-02-30" }), /^addedAt/);
  assert.match(problem({ addedAt: "2026-13-01" }), /^addedAt/);
  assert.deepEqual(validateExtensionEntry(null), ["entry must be an object"]);
});

test("every entry carries a maturity level or null, and no status", () => {
  const official = officialExtensions[0]!;
  const community = communityExtensions[0]!;
  const problem = (base: object, patch: Record<string, unknown>) =>
    validateExtensionEntry({ ...base, ...patch }).join("; ");
  assert.deepEqual(validateExtensionEntry({ ...official, level: null }), []);
  assert.match(problem(official, { level: "experimental" }), /^level/);
  assert.match(problem(official, { level: undefined }), /^level/);
  assert.deepEqual(validateExtensionEntry(community), []);
  assert.match(problem(official, { status: "stable" }), /^status is no longer used/);
  assert.match(problem(community, { status: "experimental" }), /^status is no longer used/);
  assert.deepEqual(validateExtensionEntry({ ...community, level: "preview" }), []);
  assert.deepEqual(validateExtensionEntry({ ...community, level: null }), []);
  assert.match(problem(community, { level: "experimental" }), /^level/);
  assert.match(problem(community, { level: undefined }), /^level/);
});

test("loadRegistry refuses an entry whose source does not match its file", () => {
  const official = officialExtensions[0]!;
  const community = communityExtensions[0]!;
  assert.deepEqual(loadRegistry([official], "official"), [official]);
  assert.throws(() => loadRegistry([community], "official"), /in official\.json must have source/);
  assert.throws(() => loadRegistry([official], "community"), /in community\.json must have source/);
});

test("entries may share a package only when each names a different module", () => {
  const contrib = (slug: string, module?: string): ExtensionEntry => ({
    ...officialExtensions[0]!,
    slug,
    package: "@prisma/orm-postgres-contrib",
    ...(module ? { module } : {}),
  });
  assertDistinct([contrib("pg-trgm", "pg_trgm"), contrib("ltree", "ltree")]);
  assert.deepEqual(validateExtensionEntry(contrib("pg-trgm", "pg_trgm")), []);
  assert.match(validateExtensionEntry(contrib("x", "../x")).join("; "), /^module/);
  for (const clash of [
    [contrib("a", "ltree"), contrib("b", "ltree")],
    [contrib("a"), contrib("b", "ltree")],
    [contrib("a", "ltree"), contrib("b")],
    [contrib("a"), contrib("b")],
  ]) {
    assert.throws(() => assertDistinct(clash), /must each name a different module/);
  }
  assert.throws(
    () => assertDistinct([contrib("a", "ltree"), contrib("a", "citext")]),
    /Duplicate extension slug "a"/,
  );
});

test("no listing can take the address of another page under /extensions", () => {
  const pages = readdirSync(path.join(REPO_ROOT, "apps/site/src/app/extensions"), {
    withFileTypes: true,
  })
    .filter((item) => item.isDirectory() && !item.name.startsWith("["))
    .map((item) => item.name);
  assert.deepEqual(pages.sort(), [...RESERVED_SLUGS].sort());
  assert.match(
    validateExtensionEntry({ ...communityExtensions[0]!, slug: "submit" }).join("; "),
    /another page's address/,
  );
});

test("cards show every level, and say when an author gave none or the level is theirs", () => {
  const official = officialExtensions[0]!;
  const community = communityExtensions[0]!;
  assert.deepEqual(getCardMaturity({ ...official, level: "ga" }), {
    label: "Generally Available",
    summary: "Finished and safe to build production applications on.",
  });
  assert.deepEqual(getCardMaturity({ ...official, level: "early-access" }), {
    label: "Early Access",
    summary: "For trying out, and it may have known bugs. Any release may break it.",
  });
  assert.equal(getCardMaturity({ ...official, level: null }), null);
  assert.deepEqual(getCardMaturity({ ...community, level: "preview" }), {
    label: "Preview",
    summary:
      "It works for the features it supports. Any release may break it. This level comes from its author.",
  });
  assert.deepEqual(getCardMaturity({ ...community, level: "ga" }), {
    label: "Generally Available",
    summary:
      "Finished and safe to build production applications on. This level comes from its author.",
  });
  assert.equal(getCardMaturity({ ...community, level: null })?.label, "not given by its author");
});

test("formatRegistry reproduces both registry files byte for byte", () => {
  for (const file of ["community.json", "official.json"]) {
    const source = readFileSync(path.join(REGISTRY_DIR, file), "utf8");
    assert.equal(formatRegistry(JSON.parse(source)), source, file);
  }
});

test("COMMUNITY_REGISTRY_PATH is the file the registry loads", () => {
  assert.ok(existsSync(path.join(REPO_ROOT, COMMUNITY_REGISTRY_PATH)));
  assert.equal(path.basename(COMMUNITY_REGISTRY_PATH), "community.json");
});

test("toRegistryEntry derives slug, name, and author link and drops repeated databases", () => {
  const parsed = submissionSchema.parse({
    ...validInput,
    databases: ["postgresql", "PostgreSQL ", "cockroachdb"],
  });
  const entry = toRegistryEntry(parsed, "2026-09-09", CONFIRMED);
  assert.equal(entry.source, "community");
  assert.equal(entry.slug, "my-thing");
  assert.equal(entry.name, "my-thing");
  assert.equal("status" in entry, false);
  assert.equal(entry.level, "early-access");
  assert.equal(entry.author.url, "https://github.com/someone");
  assert.deepEqual(entry.databases, ["postgresql", "cockroachdb"]);
  assert.deepEqual(entry.tags, []);
  assert.equal(entry.addedAt, "2026-09-09");
  assert.equal("docs" in entry, false);
  assert.deepEqual(validateExtensionEntry(entry), []);
});

test("submissionSchema rejects what the registry would reject", () => {
  assert.equal(submissionSchema.safeParse({ ...validInput, package: "Bad Name" }).success, false);
  assert.equal(submissionSchema.safeParse({ ...validInput, databases: [] }).success, false);
  assert.equal(submissionSchema.safeParse({ ...validInput, repo: "http://x.dev" }).success, false);
  assert.equal(submissionSchema.safeParse({ ...validInput, tldr: "short" }).success, false);
  assert.equal(submissionSchema.safeParse({ ...validInput, level: undefined }).success, false);
  assert.equal(submissionSchema.safeParse({ ...validInput, level: "experimental" }).success, false);
});

test("assertPublishedOnNpm maps upstream failures to SubmissionError statuses", async () => {
  const realFetch = globalThis.fetch;
  const stub = (impl: () => Promise<Response>) => {
    globalThis.fetch = impl as typeof fetch;
  };
  const rejectsWithStatus = (status: number) => (error: unknown) =>
    error instanceof SubmissionError && error.status === status;
  try {
    stub(async () => {
      throw new DOMException("timed out", "TimeoutError");
    });
    await assert.rejects(assertPublishedOnNpm("some-package"), rejectsWithStatus(504));
    stub(async () => {
      throw new TypeError("fetch failed");
    });
    await assert.rejects(assertPublishedOnNpm("some-package"), rejectsWithStatus(502));
    stub(async () => new Response("{}", { status: 404 }));
    await assert.rejects(assertPublishedOnNpm("some-package"), rejectsWithStatus(400));
    stub(async () => new Response("{}", { status: 503 }));
    await assert.rejects(assertPublishedOnNpm("some-package"), rejectsWithStatus(502));
    stub(async () => new Response("{}", { status: 200 }));
    await assertPublishedOnNpm("some-package");
    // Malformed JSON passes as a manifest with no metadata...
    stub(async () => new Response("not json", { status: 200 }));
    await assertPublishedOnNpm("some-package");
    // ...but a body that fails to arrive is still an upstream failure.
    stub(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.error(new TypeError("terminated"));
            },
          }),
          { status: 200 },
        ),
    );
    await assert.rejects(assertPublishedOnNpm("some-package"), rejectsWithStatus(502));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("GitHub calls map a body that stalls past the deadline to 504, not 500", async () => {
  const realFetch = globalThis.fetch;
  const config = { token: "t", repo: "prisma/web", baseBranch: "main" };
  const rejectsWithStatus = (status: number) => (error: unknown) =>
    error instanceof SubmissionError && error.status === status;
  try {
    // Headers arrived in time; the JSON body did not. undici rejects the body
    // read with the same TimeoutError as the request would have.
    globalThis.fetch = (async () => {
      const response = new Response("{}", { status: 200 });
      response.json = () => Promise.reject(new DOMException("timed out", "TimeoutError"));
      return response;
    }) as typeof fetch;
    await assert.rejects(fetchCurrentRegistry(config), rejectsWithStatus(504));

    globalThis.fetch = (async () => new Response("nope", { status: 401 })) as typeof fetch;
    await assert.rejects(
      fetchCurrentRegistry(config),
      (error: unknown) =>
        rejectsWithStatus(502)(error) && /GitHub returned 401/.test((error as Error).message),
    );

    const content = Buffer.from(formatRegistry(communityExtensions), "utf8").toString("base64");
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ content, sha: "abc" }), { status: 200 })) as typeof fetch;
    const current = await fetchCurrentRegistry(config);
    assert.equal(current.sha, "abc");
    assert.deepEqual(current.entries, communityExtensions);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("slugFromPackage strips scopes and the conventional prefixes", () => {
  assert.equal(slugFromPackage("prisma-orm-extension-typed-json"), "typed-json");
  assert.equal(slugFromPackage("@scope/prisma-orm-extension-foo-bar"), "foo-bar");
  assert.equal(slugFromPackage("orm-extension-x"), "x");
  assert.equal(slugFromPackage("prisma-extension-autozod"), "autozod");
  assert.equal(slugFromPackage("prisma-foo"), "foo");
  assert.equal(slugFromPackage("prisma-orm-sentry"), "sentry");
  assert.equal(slugFromPackage("@acme/prisma-orm-citext"), "citext");
  assert.equal(slugFromPackage("my.pkg_name"), "my-pkg-name");
  // The server trims the package before deriving the slug; the form must agree.
  assert.equal(slugFromPackage(" prisma-extension-foo "), "foo");
});

test("isTrustedOrigin accepts same-host, production, and local origins only", () => {
  const headers = (origin: string | null, host = "www.prisma.io") =>
    new Headers({ ...(origin === null ? {} : { origin }), host });
  assert.equal(isTrustedOrigin(headers("https://www.prisma.io")), true);
  assert.equal(isTrustedOrigin(headers("https://prisma.io")), true);
  assert.equal(isTrustedOrigin(headers("http://localhost:3000", "localhost:3000")), true);
  assert.equal(isTrustedOrigin(headers("http://127.0.0.1:3000", "127.0.0.1:3000")), true);
  assert.equal(
    isTrustedOrigin(headers("https://site-git-branch.vercel.app", "site-git-branch.vercel.app")),
    true,
  );
  assert.equal(
    isTrustedOrigin(
      new Headers({
        origin: "https://site-git-branch.vercel.app",
        host: "internal",
        "x-forwarded-host": "site-git-branch.vercel.app",
      }),
    ),
    true,
  );
  assert.equal(isTrustedOrigin(headers("https://localhost.attacker.example")), false);
  assert.equal(isTrustedOrigin(headers("https://evil.example")), false);
  assert.equal(isTrustedOrigin(headers("https://evil.example", "evil.example")), true);
  assert.equal(isTrustedOrigin(headers(null)), false);
  assert.equal(isTrustedOrigin(headers("not a url")), false);
});

test("submissionSchema turns away filler in the summary and description", () => {
  const tldrError = (tldr: string) =>
    submissionSchema.safeParse({ ...validInput, tldr }).error?.issues[0]?.message;
  assert.equal(tldrError("Too short."), "Write at least 30 characters.");
  assert.equal(tldrError("Supercalifragilisticexpialidocious extension"), "Use at least 5 words.");
  assert.equal(
    tldrError("Adds aaaaa typed columns to every Postgres table"),
    "Remove the repeated letters.",
  );
  assert.equal(
    tldrError("ADDS TYPED JSON COLUMNS TO POSTGRES TABLES"),
    "Write it in sentence case, not capitals.",
  );
  assert.equal(
    tldrError("asdf asdf this is my extension summary here"),
    "Describe the extension itself.",
  );
  assert.equal(
    tldrError("test testing test testing test test test"),
    "Describe the extension itself.",
  );
  assert.equal(tldrError("tests tests tests tests tests tests"), "Describe the extension itself.");
  // Prose about testing is not filler.
  assert.equal(tldrError("Adds test helpers for testing database constraints."), undefined);
  assert.equal(tldrError(SUMMARY_PLACEHOLDER), "That is the example. Describe your extension.");
  assert.equal(
    tldrError("Typed columns, see https://example.com for all the details"),
    "Leave links out. The repository link is added for you.",
  );
  assert.equal(tldrError("Adds `JSONB` columns typed by a zod schema."), undefined);
  // The description may link to docs; the summary may not.
  assert.equal(
    submissionSchema.safeParse({
      ...validInput,
      description: `${validInput.description} Docs at https://example.com/docs.`,
    }).success,
    true,
  );
});

test("the summary, author name, and databases are one line without markup characters", () => {
  const messages = (patch: object) =>
    submissionSchema
      .safeParse({ ...validInput, ...patch })
      .error?.issues.map((issue) => issue.message) ?? [];
  for (const character of ["{", "}", "<", ">"]) {
    const message = ["Leave out the characters { } < and >."];
    const tldr = `Adds typed ${character} columns to PostgreSQL tables.`;
    assert.deepEqual(messages({ tldr }), message);
    assert.deepEqual(messages({ authorName: `Some${character}one` }), message);
    assert.equal(messages({ databases: [`post${character}gres`] }).length, 1);
  }
  for (const lineBreak of ["\n", "\r", "\u2028"]) {
    const tldr = `Adds typed columns${lineBreak}to PostgreSQL tables.`;
    assert.deepEqual(messages({ tldr }), ["Write it on one line."]);
    assert.deepEqual(messages({ authorName: `Some${lineBreak}one` }), ["Write it on one line."]);
    assert.equal(messages({ databases: [`post${lineBreak}gres`] }).length, 1);
  }
  assert.deepEqual(messages({ tldr: "Adds `JSONB` & [array] columns (typed), 100% checked." }), []);
});

test("repositoryKey reads every repository form npm accepts", () => {
  const key = "github.com/someone/my-thing";
  for (const reference of [
    "https://github.com/someone/my-thing",
    "https://github.com/Someone/My-Thing.git",
    "git+https://github.com/someone/my-thing.git",
    "git://github.com/someone/my-thing.git",
    "git+ssh://git@github.com/someone/my-thing.git",
    "git@github.com:someone/my-thing.git",
    "github:someone/my-thing",
    "someone/my-thing",
    "https://www.github.com/someone/my-thing/tree/main/packages/ext",
  ]) {
    assert.equal(repositoryKey(reference), key, reference);
  }
  assert.equal(repositoryKey("gitlab:someone/my-thing"), "gitlab.com/someone/my-thing");
  // GitLab keeps its groups and subgroups, and stops at /-/.
  assert.equal(
    repositoryKey("https://gitlab.com/group/subgroup/extension.git"),
    "gitlab.com/group/subgroup/extension",
  );
  assert.equal(
    repositoryKey("https://gitlab.com/group/subgroup/extension/-/tree/main"),
    "gitlab.com/group/subgroup/extension",
  );
  // Hosts that nest projects keep the whole path, so sibling projects differ,
  // and words like src or tree can be group names there.
  assert.notEqual(
    repositoryKey("https://git.example.com/group/sub/proj-a"),
    repositoryKey("https://git.example.com/group/sub/proj-b"),
  );
  assert.equal(
    repositoryKey("https://git.example.com/group/sub/proj-a/-/tree/main"),
    "git.example.com/group/sub/proj-a",
  );
  assert.notEqual(
    repositoryKey("https://gitlab.com/acme/tools/src/pkg-a"),
    repositoryKey("https://gitlab.com/acme/tools/src/pkg-b"),
  );
  assert.equal(
    repositoryKey("https://gitlab.com/group/src/extension"),
    "gitlab.com/group/src/extension",
  );
  assert.equal(
    repositoryKey("https://bitbucket.org/someone/my-thing/src/main/packages/a"),
    "bitbucket.org/someone/my-thing",
  );
  // A page inside npm's repository matches it; a sibling project doesn't.
  const listedKey = "git.example.com/group/proj";
  assert.ok(
    repositoryContains(
      listedKey,
      repositoryKey("https://git.example.com/group/proj/commits/main")!,
    ),
  );
  assert.ok(!repositoryContains(listedKey, "git.example.com/group/proj-b"));
  // And the other way: npm lists a view URL, the visitor types the project.
  assert.ok(
    repositoryContains(
      repositoryKey("https://gitlab.com/group/proj/tree/main")!,
      "gitlab.com/group/proj",
    ),
  );
  assert.ok(!repositoryContains("gitlab.com/group/proj-a/tree/main", "gitlab.com/group/proj-b"));
  assert.equal(repositoryKey("not a repository"), null);
  assert.equal(repositoryKey("https://github.com/someone"), null);
});

test("assertPublishedOnNpm rejects a repository npm does not list for the package", async () => {
  const realFetch = globalThis.fetch;
  const manifest = (body: unknown) => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify(body), { status: 200 })) as typeof fetch;
  };
  const repo = "https://github.com/someone/my-thing";
  try {
    manifest({ repository: { type: "git", url: "git+https://github.com/someone/my-thing.git" } });
    assert.deepEqual(await assertPublishedOnNpm("my-thing", repo), {
      repository: { kind: "same" },
      hasKeyword: false,
    });
    // A monorepo package: the repository plus a directory matches a /tree/ URL.
    manifest({
      repository: { url: "https://github.com/someone/my-thing.git", directory: "packages/a" },
    });
    await assertPublishedOnNpm("my-thing", `${repo}/tree/main/packages/a`);
    // No repository, or one that cannot be read: pass, the reviewer sees both.
    manifest({});
    assert.deepEqual(await assertPublishedOnNpm("my-thing", repo), {
      repository: { kind: "unchecked" },
      hasKeyword: false,
    });
    // npm lists a view URL on a host that nests projects: accepted, as related.
    manifest({ repository: "https://gitlab.com/group/proj/tree/main" });
    assert.deepEqual(await assertPublishedOnNpm("my-thing", "https://gitlab.com/group/proj"), {
      repository: { kind: "related", listed: "https://gitlab.com/group/proj/tree/main" },
      hasKeyword: false,
    });
    manifest({ repository: "file:../somewhere" });
    assert.deepEqual(await assertPublishedOnNpm("my-thing", repo), {
      repository: { kind: "unchecked" },
      hasKeyword: false,
    });
    // An owner-only URL can't be compared, so no match is claimed either.
    manifest({ repository: { url: "git+https://github.com/someone/my-thing.git" } });
    assert.deepEqual(await assertPublishedOnNpm("my-thing", "https://github.com/someone"), {
      repository: { kind: "unchecked" },
      hasKeyword: false,
    });

    manifest({ repository: "github:someone-else/their-thing" });
    await assert.rejects(
      assertPublishedOnNpm("my-thing", repo),
      (error: unknown) =>
        error instanceof SubmissionError &&
        error.status === 400 &&
        error.field === "repo" &&
        error.message.startsWith("npm lists https://github.com/someone-else/their-thing for "),
    );

    globalThis.fetch = (async () => new Response("{}", { status: 404 })) as typeof fetch;
    await assert.rejects(
      assertPublishedOnNpm("my-thing", repo),
      (error: unknown) => error instanceof SubmissionError && error.field === "package",
    );
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("prefillFromManifest takes the summary, repository, and author from package.json", () => {
  assert.deepEqual(
    prefillFromManifest({
      version: "1.2.0",
      description: "Typed JSON columns for Prisma ORM 8.",
      repository: { url: "git+https://github.com/someone/mono.git", directory: "packages/json" },
      author: "Jane Doe <jane@example.com> (https://jane.dev)",
      keywords: ["prisma", "Prisma-ORM-Extension"],
    }),
    {
      version: "1.2.0",
      summary: "Typed JSON columns for Prisma ORM 8.",
      repo: "https://github.com/someone/mono/tree/HEAD/packages/json",
      authorName: "Jane Doe",
      hasKeyword: true,
    },
  );
  assert.deepEqual(prefillFromManifest({ author: { name: "Acme" }, repository: "acme/thing" }), {
    version: null,
    summary: null,
    repo: "https://github.com/acme/thing",
    authorName: "Acme",
    hasKeyword: false,
  });
  assert.deepEqual(prefillFromManifest(null), {
    version: null,
    summary: null,
    repo: null,
    authorName: null,
    hasKeyword: false,
  });
});

test("findListed matches the same package only, hidden entries included", () => {
  const listed = extensions[0];
  assert.equal(findListed(listed.package)?.entry.slug, listed.slug);
  assert.equal(findListed(listed.package.toUpperCase())?.hidden, false);
  assert.equal(findListed("prisma-orm-extension-citext")?.entry.slug, "citext");
  assert.equal(findListed("@acme/prisma-orm-extension-citext"), null);

  const hidden = hiddenExtensions[0];
  if (hidden) assert.equal(findListed(hidden.package)?.hidden, true);

  assert.equal(findListed("prisma-orm-extension-nothing-like-this-exists"), null);
});

test("the badge exists and its Markdown links to the extension's page", () => {
  assert.ok(existsSync(path.join(REPO_ROOT, "apps/site/public", BADGE_PATH)));
  assert.equal(
    badgeMarkdown("autozod"),
    "[![Prisma extension](https://www.prisma.io/badges/prisma-extension.svg)](https://www.prisma.io/extensions/autozod)",
  );
});

test("the agent prompt names files that exist in this repository", () => {
  for (const file of [COMMUNITY_REGISTRY_PATH, ENTRY_TYPE_PATH, USAGE_SNIPPETS_PATH]) {
    assert.ok(AGENT_PROMPT.includes(file), `the prompt names ${file}`);
    assert.ok(existsSync(path.join(REPO_ROOT, file)), `${file} exists`);
  }
  assert.ok(
    readFileSync(path.join(REPO_ROOT, ENTRY_TYPE_PATH), "utf8").includes("validateExtensionEntry"),
  );
  assert.ok(
    readFileSync(path.join(REPO_ROOT, USAGE_SNIPPETS_PATH), "utf8").includes("HAND_WRITTEN"),
  );
  assert.doesNotMatch(AGENT_PROMPT, /\u2014/, "no em dashes");
});

test("githubOwner reads the owner of github.com repositories only", () => {
  assert.equal(githubOwner("https://github.com/abzr0o/prisma-extension-autozod"), "abzr0o");
  assert.equal(githubOwner("https://github.com/prisma/orm/tree/HEAD/packages/x"), "prisma");
  assert.equal(githubOwner("https://gitlab.com/someone/thing"), null);
  assert.equal(githubOwner("not a url"), null);
});

test("the pull request mentions the repository's owner only when npm lists the repository", () => {
  const entry = toRegistryEntry(validInput, "2026-12-19", CONFIRMED);
  const confirmed = pullRequestBody(entry, CONFIRMED);
  assert.match(confirmed, /^@someone: npm lists your repository for this package/m);
  assert.match(confirmed, /npm lists the submitted repository for it/);
  assert.match(
    confirmed,
    new RegExp(`Add a usage example for \`${entry.slug}\` to \`HAND_WRITTEN\``),
  );
  assert.match(confirmed, /^- Maturity level: Early Access$/m);
  assert.doesNotMatch(confirmed, /\u2014/, "no em dashes");

  assert.match(confirmed, /^- Databases: `postgresql`$/m);

  const noKeyword = pullRequestBody(entry, NO_KEYWORD);
  assert.doesNotMatch(noKeyword, /@/);
  assert.match(noKeyword, /doesn't have the `prisma-orm-extension` keyword/);

  const unconfirmed = pullRequestBody(entry, NO_REPOSITORY);
  assert.doesNotMatch(unconfirmed, /@/);
  assert.match(unconfirmed, /npm lists no repository we could compare/);
  assert.match(unconfirmed, /^- \[ \] The package is a Prisma ORM extension/m);

  const elsewhere = { ...entry, repo: "https://gitlab.com/someone/thing" };
  assert.doesNotMatch(pullRequestBody(elsewhere, CONFIRMED), /@/);
});

test("the author link is the repository's owner when npm confirms them, else the npm page", () => {
  const link = (repo: string, npm: NpmCheck) =>
    toRegistryEntry({ ...validInput, repo }, "2026-12-23", npm).author.url;
  const repo = "https://github.com/acme/widgets";
  assert.equal(link(repo, CONFIRMED), "https://github.com/acme");
  assert.equal(link("https://www.github.com/acme/widgets", CONFIRMED), "https://github.com/acme");
  for (const npm of [NO_REPOSITORY, NO_KEYWORD]) {
    assert.equal(link(repo, npm), "https://www.npmjs.com/package/prisma-orm-extension-my-thing");
  }
});

test("a repository URL has no credentials or port, and loses its query and fragment", () => {
  const parse = (repo: string) => submissionSchema.shape.repo.safeParse(repo);
  for (const repo of [
    "https://someone@github.com/acme/widgets",
    "https://a:b@acme.dev/a/b",
    "https://acme.dev:8443/a/b",
    `https://acme.dev/${"a".repeat(300)}`,
  ]) {
    assert.equal(parse(repo).success, false, repo);
  }
  assert.equal(parse("https://acme.dev/a/b?x=1#readme").data, "https://acme.dev/a/b");
});

test("an author can choose the listing's address and title", () => {
  const entry = (patch: object) =>
    toRegistryEntry(submissionSchema.parse({ ...validInput, ...patch }), "2026-12-23", CONFIRMED);
  const chosen = entry({ slug: "acme-citext", name: "Case-insensitive text (Acme)" });
  assert.equal(chosen.slug, "acme-citext");
  assert.equal(chosen.name, "Case-insensitive text (Acme)");
  assert.equal(entry({ slug: "", name: "" }).slug, "my-thing");
  assert.equal(entry({ slug: "", name: "" }).name, "my-thing");

  const accepts = (patch: object) =>
    submissionSchema.safeParse({ ...validInput, ...patch }).success;
  for (const slug of ["Acme", "a--b", "-a", "a/b", "../submit", "a b", "a".repeat(65)]) {
    assert.equal(accepts({ slug }), false, slug);
  }
  for (const name of ["@torvalds", "x [y](z)", "<b>x</b>", "{x}", "a | b", "a\nb", "x #1"]) {
    assert.equal(accepts({ name }), false, name);
  }
});

test("an address is refused when another listing or page has it, with a free one suggested", () => {
  assert.match(slugProblem("citext")!, /taken/);
  assert.match(slugProblem("submit")!, /taken/);
  assert.match(slugProblem(hiddenExtensions[0]!.slug)!, /taken/);
  assert.match(slugProblem("fresh", [{ slug: "fresh" }])!, /taken/);
  assert.match(slugProblem("gh-123")!, /without gh-/);
  assert.match(slugProblem("my-gh-123")!, /without gh-/);
  assert.equal(slugProblem("gh-actions"), null);
  assert.match(slugProblem("")!, /^Choose an address/);
  assert.equal(slugProblem("acme-citext"), null);
  assert.equal(suggestSlug("@acme/prisma-orm-extension-citext"), "acme-citext");
  assert.equal(suggestSlug("prisma-orm-extension-citext"), null);
});

test("the description takes up to 4000 characters, in the form and in the registry check", () => {
  const sentence = "Adds typed JSON columns to a Prisma 8 project, checked by a zod schema. ";
  const fits = `${sentence
    .repeat(80)
    .slice(0, DESCRIPTION_MAX - 1)
    .trimEnd()}.`.padEnd(DESCRIPTION_MAX, ".");
  assert.equal(fits.length, DESCRIPTION_MAX);
  assert.equal(submissionSchema.safeParse({ ...validInput, description: fits }).success, true);
  assert.equal(
    submissionSchema.safeParse({ ...validInput, description: `${fits}x` }).success,
    false,
  );
  const entry = toRegistryEntry(submissionSchema.parse(validInput), "2026-12-21", CONFIRMED);
  assert.deepEqual(validateExtensionEntry({ ...entry, description: fits }), []);
  assert.notDeepEqual(validateExtensionEntry({ ...entry, description: `${fits}x` }), []);
});

test("monthly downloads come from npm's last-month count, and a failure gives null", async () => {
  const realFetch = globalThis.fetch;
  const asked: string[] = [];
  try {
    globalThis.fetch = (async (url: string | URL) => {
      asked.push(String(url));
      if (String(url).endsWith("/%40scope%2Fbroken")) return new Response("nope", { status: 404 });
      if (String(url).endsWith("/offline")) throw new TypeError("fetch failed");
      return Response.json({ downloads: 34716, package: "x" });
    }) as typeof fetch;
    assert.equal(await getMonthlyDownloads("@prisma/orm-postgres"), 34716);
    assert.equal(
      asked[0],
      "https://api.npmjs.org/downloads/point/last-month/%40prisma%2Form-postgres",
    );
    // Anything that isn't an npm name is never sent.
    assert.equal(await getMonthlyDownloads("../../registry/x"), null);
    assert.equal(await getMonthlyDownloads("pkg?x=1"), null);
    assert.equal(asked.length, 1);
    assert.equal(await getMonthlyDownloads("@scope/broken"), null);
    assert.equal(await getMonthlyDownloads("offline"), null);
    assert.deepEqual(await getMonthlyDownloadsFor(["a", "@scope/broken", "offline"]), {
      a: 34716,
    });
    asked.length = 0;
    await getMonthlyDownloadsFor(["shared", "shared"]);
    assert.equal(asked.length, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("download counts read as 34.7K on cards and 34,716 in full", () => {
  assert.equal(formatDownloadsCompact(153), "153");
  assert.equal(formatDownloadsCompact(34716), "34.7K");
  assert.equal(formatDownloadsCompact(1808715), "1.8M");
  assert.equal(formatDownloadsFull(34716), "34,716");
});

test("a submission's kind files it under the right section", () => {
  const base = submissionSchema.parse(validInput);
  const tags = (kind?: "middleware" | "database") =>
    toRegistryEntry({ ...base, kind }, "2026-12-21", CONFIRMED).tags;
  assert.deepEqual(tags(), []);
  assert.deepEqual(tags("middleware"), ["middleware"]);
  assert.deepEqual(tags("database"), ["database"]);
  assert.equal(submissionSchema.safeParse({ ...validInput, kind: "plugin" }).success, false);
});

test("code in a Markdown description doesn't trip the checks on the writing", () => {
  const description =
    "Adds a typed JSON column with a schema you write yourself, checked on every write. For example:\n\n```ts\nconst aaaa = asdf();\n```\n\nKeys like `qwerty` work too.";
  assert.equal(submissionSchema.safeParse({ ...validInput, description }).success, true);
  assert.equal(
    submissionSchema.safeParse({ ...validInput, description: `${description} Aaaaaargh.` }).success,
    false,
  );
});

test("indented and unclosed code count as code, and code doesn't make up the word count", () => {
  const prose =
    "Adds a typed JSON column with a schema you write yourself, checked on every write.";
  const indented = `${prose}\n\n    const aaaa = ASDF;\n`;
  const unclosed = `${prose}\n\n\`\`\`ts\nconst aaaa = qwerty();\n`;
  assert.equal(submissionSchema.safeParse({ ...validInput, description: indented }).success, true);
  assert.equal(submissionSchema.safeParse({ ...validInput, description: unclosed }).success, true);
  const mostlyCode =
    "It adds JSON.\n\n```ts\nconst one = two(three, four, five, six, seven, eight, nine, ten);\n```";
  assert.equal(
    submissionSchema.safeParse({ ...validInput, description: mostlyCode }).success,
    false,
  );
});

test("formatting inside a word doesn't split it for the word count", () => {
  assert.equal(withoutCode("Pro**vides** strong**ly** typ**ed**"), "Provides strongly typed");
  assert.equal(withoutCode("One.\n\nTwo"), "One.\nTwo");
  const split =
    "Pro**vides** strong**ly** typ**ed** Post**greSQL** col**umns** wi**th** vali**dation** today.";
  assert.equal(submissionSchema.safeParse({ ...validInput, description: split }).success, false);
});

test("an image inside a word doesn't split it for the word count", () => {
  assert.equal(withoutCode("foo![x](https://example.com/a.png)bar"), "foobar");
  assert.equal(withoutCode("foo![x][logo]bar\n\n[logo]: https://example.com/a.png"), "foobar");
});
