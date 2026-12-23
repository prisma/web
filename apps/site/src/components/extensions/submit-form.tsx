"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, CircleCheck, LoaderCircle, Plus } from "lucide-react";
import {
  KNOWN_DATABASES,
  MATURITY_LEVELS,
  MATURITY_LEVELS_URL,
  MATURITY_LEVEL_LABELS,
  MATURITY_LEVEL_SUMMARIES,
  getDatabaseLabel,
  getExtensionBySlug,
} from "@prisma-docs/ui/data/extensions";
import type { ExtensionEntry, MaturityLevel } from "@prisma-docs/ui/data/extensions";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Github } from "@/components/icons/forma";
import { RiGrokAiFill, RiOpenaiFill } from "react-icons/ri";
import {
  SiClaude,
  SiCline,
  SiCursor,
  SiGithubcopilot,
  SiGooglegemini,
  SiPerplexity,
  SiWindsurf,
} from "react-icons/si";
import { BADGE_PATH, badgeMarkdown } from "@/lib/extensions/badge";
import { EXTENSION_KEYWORD, type NpmPrefill } from "@/lib/extensions/npm-manifest";
import {
  DESCRIPTION_MAX,
  DESCRIPTION_PLACEHOLDER,
  SUMMARY_PLACEHOLDER,
  authorUrl,
  compareRepositories,
  findListed,
  listingSlug,
  slugFromPackage,
  slugProblem,
  submissionSchema,
  suggestSlug,
  tagsForKind,
} from "@/lib/extensions/submission";
import { cn } from "@/lib/utils";
import { AgentPromptBlock } from "./agent-prompt-block";
import { CopyBlock } from "./copy-block";
import { eclipseButton } from "./eclipse-button";
import { ExtensionCard, LABEL, LINK_UNDERLINE } from "./extension-card";
import { ExtensionMarkdown } from "./extension-markdown";
import { MarkdownToolbar, markdownKeyDown } from "./markdown-toolbar";
import type { ExtensionKind } from "./kinds";
import { MONO } from "./mono";

type FormState = {
  package: string;
  repo: string;
  /** The title, empty to use the address. */
  name: string;
  /** The listing's address, empty to use the one from the package name. */
  slug: string;
  tldr: string;
  description: string;
  databases: string[];
  /** Databases outside KNOWN_DATABASES, comma separated, for an extension that adds one. */
  otherDatabases: string;
  authorName: string;
  /** What it adds: where the directory files it, and the label on its card. */
  kind: ExtensionKind;
  /** Null until the author picks one. */
  level: MaturityLevel | null;
  website: string;
};

const initialState: FormState = {
  package: "",
  repo: "",
  name: "",
  slug: "",
  tldr: "",
  description: "",
  databases: ["postgresql"],
  otherDatabases: "",
  authorName: "",
  kind: "column-types",
  level: null,
  website: "",
};

type FieldKey =
  | "package"
  | "repo"
  | "name"
  | "slug"
  | "tldr"
  | "description"
  | "level"
  | "databases"
  | "authorName";

/** Form order, so the first invalid field gets focus after a failed submit. */
const FIELD_ORDER: FieldKey[] = [
  "package",
  "repo",
  "name",
  "slug",
  "tldr",
  "description",
  "level",
  "databases",
  "authorName",
];

type Result =
  | { kind: "idle" }
  | { kind: "submitting" }
  | {
      kind: "success";
      prUrl: string | null;
      /** The slug the listing was submitted under, for the badge link. */
      slug: string;
    }
  | { kind: "fallback"; message: string; url: string }
  | {
      kind: "error";
      message: string;
      /** The banner sums up field errors, so it goes once they are all fixed. */
      aboutFields: boolean;
    };

/** The npm lookup run when focus leaves the package field. */
type Lookup =
  | { name: string; state: "loading" }
  | {
      name: string;
      state: "found";
      version: string | null;
      hasKeyword: boolean;
      /** The repository npm lists, if it lists one. */
      repo: string | null;
      downloads: number | null;
    }
  | { name: string; state: "missing" }
  | { name: string; state: "unavailable" };

const FILL_LABELS = { tldr: "summary", repo: "repository", authorName: "author" } as const;
type FillKey = keyof typeof FILL_LABELS;

/** How long a field filled from npm keeps its cyan wash before it fades. */
const FLASH_MS = 1600;

/**
 * The wash on a field npm just filled, Eclipse's weak neutral background, and
 * the slow transition that fades it out. Neutral on purpose: it confirms, it
 * does not celebrate.
 */
const FLASH = "bg-secondary";
const FADE =
  "transition-[color,background-color,border-color,box-shadow] duration-700 motion-reduce:transition-none";

/** Marks a field npm filled in, until it is edited: Eclipse's neutral meta text. */
function FromNpm() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Check aria-hidden className="size-3" />
      From npm
    </span>
  );
}

/** Text fields checked on their own when focus leaves them. */
type TextFieldKey = "package" | "repo" | "name" | "slug" | "tldr" | "description" | "authorName";

const COMMUNITY_JSON =
  "https://github.com/prisma/web/blob/main/packages/ui/src/data/extensions/community.json";
const TEXT_LINK = `font-medium text-foreground underline ${LINK_UNDERLINE}`;

/**
 * Eclipse's input at its 2xl size (36px), on the site's tokens, the same
 * control the directory's toolbar uses. The site does not build Eclipse's own
 * tokens, so its components cannot be used here directly.
 */
const CONTROL =
  "h-9 border-input bg-background px-3 text-foreground shadow-none placeholder:text-muted-foreground md:text-sm";

/** Code inside running text: a light chip, as on the extension pages, so it reads apart from the words. */
const CODE_CHIP = cn(
  "rounded bg-contrast/[0.06] px-1 py-px text-[0.8125rem] text-foreground",
  MONO,
);

/** Eclipse's checkbox: a white box with a dark tick, its border unchanged when checked. */
const CHECKBOX =
  "size-4 rounded-[0.375rem] bg-background shadow-none data-[state=checked]:border-input data-[state=checked]:bg-background dark:data-[state=checked]:bg-background data-[state=checked]:text-foreground [&_svg]:size-3";

/** Eclipse's character count badge: neutral, warning from 80%, error at the limit. */
function CharCount({ value, max, id }: { value: string; max: number; id: string }) {
  const count = value.length;
  const tone =
    count >= max
      ? "bg-prism-red-50 text-prism-red-700 dark:bg-prism-red-950/60 dark:text-prism-red-400"
      : count >= 0.8 * max
        ? "bg-prism-yellow-50 text-prism-yellow-700 dark:bg-prism-yellow-950/60 dark:text-prism-yellow-400"
        : "bg-secondary text-muted-foreground";
  return (
    <span id={id} className={cn("rounded-md px-1.5 py-0.5 text-xs tabular-nums", tone)}>
      {count}/{max}
    </span>
  );
}

/**
 * Fields whose Field shows a hint under them even without an error, so their
 * control points at it. Keep in step with the `hint` props below.
 */
const FIELDS_WITH_HINTS: ReadonlySet<string> = new Set([
  "package",
  "name",
  "slug",
  "tldr",
  "description",
  "authorName",
]);

/**
 * Eclipse's vertical field: a strong label, the control, then one line under
 * it that is the hint or, once there is one, the error. The line is linked to
 * the control with aria-describedby by its id, `${htmlFor}-note`.
 */
function Field({
  label,
  htmlFor,
  hint,
  error,
  aside,
  live = false,
  filled = false,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  aside?: React.ReactNode;
  /** Announce changes to the note, for one that updates on its own. */
  live?: boolean;
  /** Filled in from npm and not edited since. */
  filled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
            {label}
          </Label>
          {filled ? <FromNpm /> : null}
        </div>
        {aside}
      </div>
      {children}
      {error ? (
        <p
          id={`${htmlFor}-note`}
          aria-live={live ? "polite" : undefined}
          className="text-sm text-destructive"
        >
          {error}
        </p>
      ) : hint || live ? (
        <p
          id={`${htmlFor}-note`}
          aria-live={live ? "polite" : undefined}
          className="text-sm text-muted-foreground"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** A group of fields under Eclipse's legend role, with a hairline above it. */
function Group({
  legend,
  description,
  children,
}: {
  legend: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="min-w-0 border-t border-border pt-8 first-of-type:border-t-0 first-of-type:pt-0">
      {/* The legend is the fieldset's first child, so it names the group.
          Floated, it sits in the flow instead of on the top border. */}
      <legend className="float-left w-full p-0 font-heading text-base font-semibold text-foreground">
        {legend}
      </legend>
      <p className="clear-left pt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-7 flex flex-col gap-7">{children}</div>
    </fieldset>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

/** The entry the directory card is drawn from, with stand-ins for empty fields. */
function previewEntry(
  form: FormState,
  databases: string[],
  npm: { repo: string | null; hasKeyword: boolean } | null,
): ExtensionEntry {
  const slug = listingSlug(form);
  const repo = form.repo.trim();
  const packageName = form.package.trim() || "prisma-orm-extension-example";
  const comparison = compareRepositories(
    npm?.repo ?? null,
    repo.startsWith("https://") ? repo : "",
  );
  return {
    slug: slug || "example",
    name: form.name.trim() || slug || "example",
    package: packageName,
    source: "community",
    level: form.level,
    tldr: form.tldr.trim() || "Your one-line summary, as it appears in the directory.",
    description: form.description,
    databases,
    tags: tagsForKind(form.kind),
    repo,
    author: {
      name: form.authorName.trim() || "Your name",
      url: authorUrl(
        { package: packageName, repo },
        {
          repository: comparison.kind === "different" ? { kind: "unchecked" } : comparison,
          hasKeyword: npm?.hasKeyword ?? false,
        },
      ),
    },
    addedAt: today(),
  };
}

/**
 * The listing as it will appear: its card in the directory, with the
 * description added below it as the "What it does" section of its own page.
 * The card is inert, since its links point at a listing that does not exist
 * yet. The description has no controls, so it stays readable to screen
 * readers.
 */
function Preview({
  entry,
  slug,
  downloads,
}: {
  entry: ExtensionEntry;
  slug: string;
  downloads: number | null;
}) {
  const description = entry.description.trim();
  return (
    <div>
      <h2 className={cn(LABEL, "mb-3")}>Preview</h2>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {/* The card's own frame gives way to the one around both parts. */}
        <ul inert className="grid [&>li]:rounded-none [&>li]:border-0">
          <ExtensionCard entry={entry} downloads={downloads} showKind downloadsPlaceholder />
        </ul>
        <div className="flex flex-col gap-3 border-t border-border px-4 py-4">
          <p className="text-xs text-muted-foreground">
            On its own page, under &quot;What it does&quot;
          </p>
          {description ? (
            <ExtensionMarkdown text={description} className="break-words text-sm" />
          ) : (
            <p className="text-sm text-muted-foreground">Your description goes here.</p>
          )}
          <p className="rounded-md border border-dashed border-border px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            Then the setup example, taken from your README.
          </p>
        </div>
      </div>
      <p className={cn("mt-2 truncate text-xs text-muted-foreground", MONO)}>
        prisma.io/extensions/{slug || "example"}
      </p>
    </div>
  );
}

const REQUIREMENTS: React.ReactNode[] = [
  "Publish it to npm.",
  <>
    Add the keyword <code className={CODE_CHIP}>prisma-orm-extension</code> to its package.json, so
    people can also find it by searching npm.
  </>,
  "Build it for Prisma ORM 8. The directory lists Prisma ORM 8 extensions only.",
  "Show in its README the code a project adds to use it. That setup example goes on its page.",
];

function Requirements({ className }: { className?: string }) {
  return (
    <div className={className}>
      <h2 className={LABEL}>Before you submit</h2>
      <p className="mt-3 text-sm text-muted-foreground">Your package needs to be ready:</p>
      <ul className="mt-2.5 flex flex-col gap-2 text-sm text-muted-foreground">
        {REQUIREMENTS.map((item, index) => (
          <li key={index} className="flex gap-2.5">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const KIND_CHOICES: { value: ExtensionKind; label: string; hint: string }[] = [
  { value: "database", label: "Database support", hint: "Lets Prisma ORM use a database" },
  {
    value: "column-types",
    label: "Column types",
    hint: "New column types, with their indexes and queries",
  },
  { value: "middleware", label: "Middleware", hint: "Runs around your queries, like a cache" },
];

const NEXT_STEPS = [
  {
    title: "Pull request",
    body: "Your agent or this form opens a pull request on GitHub that adds your extension to the directory.",
  },
  {
    title: "Review",
    body: "A Prisma maintainer checks the listing, usually within 10 working days, and adds the setup example from your README if the pull request doesn't have one yet.",
  },
  {
    title: "Listed",
    body: "Once it's merged, your extension appears at prisma.io/extensions with the next site update.",
  },
];

function NextSteps() {
  return (
    <div>
      <h2 className={LABEL}>What happens next</h2>
      <ol className="mt-3 flex flex-col gap-2.5 text-sm text-muted-foreground">
        {NEXT_STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-2.5">
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-[0.6875rem] text-foreground",
                MONO,
              )}
            >
              {index + 1}
            </span>
            <span>
              <span className="font-medium text-foreground">{step.title}:</span> {step.body}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-muted-foreground">
        Rather edit the file yourself? Add an entry to{" "}
        {/* The GitHub mark says where the link goes; the underline stays on the name. */}
        <a href={COMMUNITY_JSON} className={TEXT_LINK} rel="noopener noreferrer">
          <Github aria-hidden className="mr-1 inline-block size-4 align-[-0.1875em]" />
          community.json
          <span className="sr-only"> on GitHub</span>
        </a>{" "}
        modelled on the ones already there, and open the pull request yourself.
      </p>
      <p className="mt-5 text-sm text-muted-foreground">
        No GitHub account? Keep the link the form gives you: anyone can read the pull request and
        the reviewer&apos;s questions. To answer them, you need a free GitHub account.
      </p>
    </div>
  );
}

/** Decorative marks of coding agents, single-colour in the muted grey. */
const AGENT_MARKS = [
  { name: "Claude", Icon: SiClaude },
  { name: "Codex", Icon: RiOpenaiFill },
  { name: "Cursor", Icon: SiCursor },
  { name: "GitHub Copilot", Icon: SiGithubcopilot },
  { name: "Gemini", Icon: SiGooglegemini },
  { name: "Windsurf", Icon: SiWindsurf },
  { name: "Cline", Icon: SiCline },
  { name: "Grok", Icon: RiGrokAiFill },
  { name: "Perplexity", Icon: SiPerplexity },
] as const;

/**
 * The agent route, offered before the form: a prompt for a coding agent working
 * in the extension's own repository, which writes the listing from the code,
 * adds the usage example the form cannot collect, and opens the pull request.
 */
function AgentRoute({ className }: { className?: string }) {
  return (
    <section aria-labelledby="agent-route" className={cn("flex flex-col gap-7", className)}>
      <div className="flex items-center justify-between gap-6 sm:gap-10">
        <div>
          <h2 id="agent-route" className="font-heading text-base font-semibold text-foreground">
            Submit with your coding agent
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            Open Claude Code, Codex, or another coding agent in your extension&apos;s repository and
            paste this prompt. It reads your code, writes your extension&apos;s entry and a setup
            example, and opens a pull request that adds it to the directory.
          </p>
        </div>
        {/* Decorative: three rows of marks, about the height of the heading and
            two lines of text, hidden from assistive technology. */}
        <div
          aria-hidden
          className="grid shrink-0 grid-cols-3 place-items-center gap-x-4 gap-y-3 text-muted-foreground sm:gap-x-5"
        >
          {AGENT_MARKS.map(({ name, Icon }) => (
            <Icon key={name} className="size-4" />
          ))}
        </div>
      </div>
      <AgentPromptBlock />
    </section>
  );
}

export function SubmitExtensionForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [showOther, setShowOther] = useState(false);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  /** The registry entry that already lists the package, found when focus leaves the field. */
  const [listed, setListed] = useState<ReturnType<typeof findListed>>(null);
  /** Fields filled from npm and not edited since, and those still in their wash. */
  const [filledKeys, setFilledKeys] = useState<FillKey[]>([]);
  const [flashKeys, setFlashKeys] = useState<FillKey[]>([]);
  /** The package name being looked up, cleared when the field changes so a late answer is dropped. */
  /** Bumped by every lookup and package edit; a response from an older run is dropped. */
  const lookupRun = useRef(0);
  /** The lookup as last set, so a repeat blur can reuse its result. */
  const lookupRef = useRef<Lookup | null>(null);
  useEffect(() => {
    lookupRef.current = lookup;
  }, [lookup]);
  /** The form as last rendered, so a lookup that lands late sees what the visitor typed meanwhile. */
  const latestForm = useRef(form);
  useEffect(() => {
    latestForm.current = form;
  }, [form]);
  /** The success panel's heading, focused when the form is replaced by it. */
  const successHeading = useRef<HTMLHeadingElement>(null);

  // The submit button disappears with the form, so move focus to the outcome;
  // focusing the heading also has screen readers announce it.
  useEffect(() => {
    if (result.kind === "success") successHeading.current?.focus();
  }, [result.kind]);

  const clearIssue = (key: string) =>
    setIssues((previous) => {
      if (!(key in previous)) return previous;
      const { [key]: _cleared, ...rest } = previous;
      return rest;
    });

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    // Editing a field clears its error until focus leaves it or the next submit.
    clearIssue(key === "otherDatabases" ? "databases" : key);
    if (key === "package") {
      clearIssue("slug");
      // The filled values stay, but they no longer vouch for this package.
      lookupRun.current += 1;
      lookupRef.current = null;
      setLookup(null);
      setListed(null);
      setFilledKeys([]);
      setFlashKeys([]);
    } else if (key in FILL_LABELS) {
      setFilledKeys((previous) => previous.filter((filled) => filled !== key));
      setFlashKeys((previous) => previous.filter((filled) => filled !== key));
    }
  };

  /**
   * Look the package up on npm (through /api/extensions/npm) and fill the
   * summary, repository, and author from its latest package.json, into fields
   * that are still empty only. The server checks again on submit.
   */
  const lookUp = async (name: string) => {
    const missingMessage = `${name} is not published on npm. Publish it, then submit.`;
    const previous = lookupRef.current;
    if (previous?.name === name) {
      // Same package again: keep a lookup in flight or found, and show a
      // missing result again (the blur check cleared it). A failed one retries.
      if (previous.state === "loading" || previous.state === "found") return;
      if (previous.state === "missing") {
        setIssues((issues) => ({ ...issues, package: missingMessage }));
        return;
      }
    }
    const run = ++lookupRun.current;
    const isCurrent = () => lookupRun.current === run;
    const start: Lookup = { name, state: "loading" };
    lookupRef.current = start;
    setLookup(start);
    const settle = (next: Lookup) => {
      if (!isCurrent()) return;
      lookupRef.current = next;
      setLookup(next);
    };

    let body: { found?: boolean; prefill?: NpmPrefill; downloads?: number | null };
    try {
      const response = await fetch(`/api/extensions/npm?package=${encodeURIComponent(name)}`, {
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(String(response.status));
      body = await response.json();
    } catch {
      settle({ name, state: "unavailable" });
      return;
    }
    if (!isCurrent()) return;
    if (!body.found || !body.prefill) {
      settle({ name, state: "missing" });
      setIssues((previous) => ({
        ...previous,
        package: missingMessage,
      }));
      return;
    }
    const prefill = body.prefill;

    const candidates = {
      tldr: prefill.summary && prefill.summary.length <= 140 ? prefill.summary : null,
      repo: prefill.repo,
      authorName: prefill.authorName,
    };
    // Decide against the form as it is now, not as it was when the lookup
    // started: a field typed into meanwhile is the visitor's, not npm's.
    const filled = (Object.keys(candidates) as (keyof typeof candidates)[]).filter(
      (key) => candidates[key] && !latestForm.current[key].trim(),
    );
    setForm((previous) => {
      const next = { ...previous };
      for (const key of filled) if (!next[key].trim()) next[key] = candidates[key] ?? "";
      return next;
    });
    for (const key of filled) clearIssue(key);
    setFilledKeys(filled);
    setFlashKeys(filled);
    setTimeout(() => setFlashKeys([]), FLASH_MS);
    settle({
      name,
      state: "found",
      version: prefill.version,
      hasKeyword: prefill.hasKeyword,
      repo: prefill.repo,
      downloads: typeof body.downloads === "number" ? body.downloads : null,
    });
  };

  /**
   * When focus leaves a text field, check it against the same schema the
   * submit uses, so a malformed URL or package name shows at once. An empty
   * field is left alone: tabbing through the form should not paint it red.
   */
  const check = (key: TextFieldKey) => {
    const value = form[key];
    if (key === "slug") checkSlug();
    if (!value.trim()) return;
    const parsed = submissionSchema.shape[key].safeParse(value);
    if (parsed.success) {
      if (key !== "slug") clearIssue(key);
    } else setIssues((previous) => ({ ...previous, [key]: parsed.error.issues[0].message }));
    if (key === "package" && parsed.success) {
      // Already listed: say so and skip the npm lookup, which would only fill
      // the form for a submission the server will refuse.
      const hit = findListed(value);
      setListed(hit);
      if (!hit) {
        checkSlug();
        void lookUp(value.trim());
      }
    }
  };

  /** Say so as soon as the address, chosen or from the package name, can't be used. */
  const checkSlug = () => {
    const applies = form.package.trim() && !findListed(form.package);
    const problem = applies ? slugProblem(listingSlug(form)) : null;
    if (problem) setIssues((previous) => ({ ...previous, slug: problem }));
    else clearIssue("slug");
  };

  const packageHint =
    lookup?.state === "loading" ? (
      "Looking it up on npm…"
    ) : lookup?.state === "unavailable" ? (
      "Couldn't reach npm. Fill in the fields yourself; they're checked again when you submit."
    ) : lookup?.state === "found" ? (
      // The "From npm" ticks say what was filled; this line only confirms the find.
      <>
        Found{lookup.version ? ` v${lookup.version}` : ""} on npm
        {lookup.hasKeyword ? (
          "."
        ) : (
          <>
            , without the{" "}
            <code className={cn("whitespace-nowrap text-[0.8125rem]", MONO)}>
              {EXTENSION_KEYWORD}
            </code>{" "}
            keyword. Add it and publish again to have your profile linked.
          </>
        )}
      </>
    ) : null;
  const repoHint =
    lookup?.state === "found" && !lookup.repo
      ? "npm lists no repository for this package. Add one to package.json and publish again to have your profile linked."
      : null;
  const listedNote = listed ? (
    listed.hidden ? (
      "Already in the directory's registry."
    ) : (
      <>
        Already listed.{" "}
        <Link
          href={`/extensions/${listed.entry.slug}`}
          className="font-medium underline underline-offset-4"
        >
          See its page
        </Link>
      </>
    )
  ) : null;
  const slug = listingSlug(form);
  const slugOwner = issues.slug ? getExtensionBySlug(slug) : undefined;
  const suggestedSlug = slugOwner ? suggestSlug(form.package) : null;
  const slugError = slugOwner ? (
    <>
      Another package,{" "}
      <Link
        href={`/extensions/${slugOwner.slug}`}
        className="font-medium underline underline-offset-4"
      >
        {slugOwner.package}
      </Link>
      , already uses the address {slug}. Choose a different one
      {suggestedSlug ? `, such as ${suggestedSlug}` : ""}.
    </>
  ) : (
    issues.slug
  );

  const databases = [
    ...new Set([
      ...form.databases,
      ...form.otherDatabases
        .split(",")
        .map((database) => database.trim().toLowerCase())
        .filter(Boolean),
    ]),
  ];

  const payload = () => ({
    package: form.package,
    repo: form.repo,
    name: form.name,
    slug: form.slug,
    tldr: form.tldr,
    description: form.description,
    databases,
    authorName: form.authorName,
    kind: form.kind,
    level: form.level,
    website: form.website,
  });

  /**
   * aria props for a control: invalid state, and the note line under it when
   * there is one (an error, or a hint that is always shown: see
   * FIELDS_WITH_HINTS, which covers the package field's npm status).
   */
  const describe = (key: FieldKey, extra?: string) => ({
    "aria-invalid": Boolean(issues[key] || (key === "package" && listed)) || undefined,
    "aria-describedby":
      [extra, issues[key] || FIELDS_WITH_HINTS.has(key) ? `${key}-note` : null]
        .filter(Boolean)
        .join(" ") || undefined,
  });

  const fail = (message: string, collected: Record<string, string>) => {
    setIssues(collected);
    setResult({ kind: "error", message, aboutFields: Object.keys(collected).length > 0 });
    const first = FIELD_ORDER.find((key) => collected[key]);
    if (!first) return;
    // After the render that marks the field, so the screen reader reads its error.
    requestAnimationFrame(() => {
      const target =
        first === "databases"
          ? document.getElementById(`database-${KNOWN_DATABASES[0]}`)
          : first === "level"
            ? document.getElementById(`level-${MATURITY_LEVELS[0]}`)
            : document.getElementById(first);
      target?.focus();
    });
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = payload();

    const hit = findListed(data.package);
    if (hit) {
      setListed(hit);
      fail("Some fields need attention.", { package: "Already listed." });
      return;
    }

    const local = submissionSchema.safeParse(data);
    const badSlug = data.package.trim() ? slugProblem(listingSlug(data)) : null;
    if (!local.success || badSlug) {
      const collected: Record<string, string> = {};
      for (const issue of local.error?.issues ?? []) {
        const key = String(issue.path[0] ?? "form");
        if (!collected[key]) collected[key] = issue.message;
      }
      if (badSlug && !collected.slug) collected.slug = badSlug;
      fail("Some fields need attention.", collected);
      return;
    }

    setResult({ kind: "submitting" });
    try {
      const response = await fetch("/api/extensions/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        prUrl?: string | null;
        slug?: string;
        error?: string;
        fallbackUrl?: string;
        issues?: { path: string; message: string }[];
      };
      if (response.ok && json.ok) {
        setResult({
          kind: "success",
          prUrl: json.prUrl ?? null,
          slug: json.slug ?? listingSlug(data),
        });
        return;
      }
      if (json.fallbackUrl) {
        setResult({
          kind: "fallback",
          message: json.error ?? "Automatic submission is unavailable.",
          url: json.fallbackUrl,
        });
        return;
      }
      const collected: Record<string, string> = {};
      for (const issue of json.issues ?? []) {
        // Array items report as "databases.0"; the form shows errors per field.
        const key = issue.path.split(".")[0] || "form";
        if (!collected[key]) collected[key] = issue.message;
      }
      fail(json.error ?? "Submission failed.", collected);
    } catch {
      fail("Network error. Try again.", {});
    }
  };

  const found = lookup?.state === "found" && lookup.name === form.package.trim() ? lookup : null;
  const entry = previewEntry(form, databases, found);
  const previewDownloads = found?.downloads ?? null;
  const preview = <Preview entry={entry} slug={slug} downloads={previewDownloads} />;

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,44rem)_minmax(0,22rem)] lg:justify-between xl:grid-cols-[minmax(0,44rem)_minmax(0,24rem)]">
      <div className="min-w-0">
        {result.kind === "success" ? (
          <div className="flex flex-col items-start rounded-xl border border-border bg-card p-6 sm:p-8">
            <CircleCheck
              aria-hidden
              className="size-6 text-prism-cyan-700 dark:text-prism-cyan-400"
            />
            <h2
              ref={successHeading}
              tabIndex={-1}
              className="mt-4 font-heading text-xl font-semibold text-foreground outline-none sm:text-2xl"
            >
              Pull request opened
            </h2>
            <p className="mt-2 max-w-[56ch] text-muted-foreground">
              A maintainer reviews it, and the listing goes live on the next deploy after the merge.
            </p>
            <p className="mt-3 max-w-[56ch] text-muted-foreground">
              The reviewer asks any questions on the pull request. To get them by email, sign in to
              GitHub and choose Subscribe there. Without a GitHub account, keep the link and check
              it from time to time: anyone can read it. To answer, you need a free GitHub account.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              {result.prUrl ? (
                <a
                  href={result.prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(eclipseButton(), "h-9 px-5")}
                >
                  <Github aria-hidden className="size-4" />
                  View the pull request
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : null}
              <Link
                href="/extensions"
                className={`inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:underline ${LINK_UNDERLINE}`}
              >
                <ArrowLeft aria-hidden className="size-4" />
                All extensions
              </Link>
            </div>

            {/* Something to take away: a README badge that links to the listing. */}
            <div className="mt-8 w-full border-t border-border pt-6">
              <h3 className={LABEL}>Add the badge to your README</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                It links to your extension&apos;s page once the listing is live.
              </p>
              {/* A plain img: a static SVG at its own size, nothing to optimise. */}
              <img
                src={BADGE_PATH}
                alt="Prisma extension"
                width={138}
                height={20}
                className="mt-4"
              />
              <CopyBlock
                className="mt-4"
                value={badgeMarkdown(result.slug)}
                copyLabel="Copy Markdown"
              />
            </div>
          </div>
        ) : (
          <>
            <Requirements className="mb-8 rounded-xl border border-border bg-surface p-5 lg:hidden" />
            <AgentRoute />
            <div className="my-8 flex items-center gap-4 text-sm text-muted-foreground">
              <span aria-hidden className="h-px flex-1 bg-border" />
              <h2>Or fill in the form</h2>
              <span aria-hidden className="h-px flex-1 bg-border" />
            </div>
            <form onSubmit={onSubmit} noValidate className="relative flex flex-col gap-8">
              <Group
                legend="Your npm package"
                description="Type its name as npm lists it. When you move on to the next field, we look it up and fill in the summary, repository, and author we find there. You can change any of them."
              >
                <div className="grid gap-7 md:grid-cols-2 md:gap-5">
                  <Field
                    label="npm package"
                    htmlFor="package"
                    hint={packageHint}
                    error={listedNote ?? issues.package}
                    live
                  >
                    <div className="relative">
                      <Input
                        id="package"
                        className={cn(CONTROL, MONO, "pr-9")}
                        value={form.package}
                        placeholder="prisma-orm-extension-example"
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) => update("package", event.target.value)}
                        onBlur={() => check("package")}
                        required
                        {...describe("package")}
                      />
                      {/* Where the npm lookup is: working, then a tick once found. */}
                      {lookup?.state === "loading" ? (
                        <LoaderCircle
                          aria-hidden
                          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground motion-reduce:animate-none"
                        />
                      ) : lookup?.state === "found" ? (
                        <Check
                          aria-hidden
                          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                      ) : null}
                    </div>
                  </Field>
                  <Field
                    label="Source repository"
                    htmlFor="repo"
                    filled={filledKeys.includes("repo")}
                    hint={repoHint}
                    error={issues.repo}
                  >
                    <Input
                      id="repo"
                      className={cn(CONTROL, FADE, flashKeys.includes("repo") && FLASH)}
                      type="url"
                      inputMode="url"
                      value={form.repo}
                      placeholder="https://github.com/you/example"
                      onChange={(event) => update("repo", event.target.value)}
                      onBlur={() => check("repo")}
                      required
                      {...describe("repo", repoHint && !issues.repo ? "repo-note" : undefined)}
                    />
                  </Field>
                  <Field
                    label="Title (optional)"
                    htmlFor="name"
                    hint="The name on its card, such as Case-insensitive text."
                    error={issues.name}
                  >
                    <Input
                      id="name"
                      className={CONTROL}
                      value={form.name}
                      maxLength={50}
                      placeholder={slug || "example"}
                      autoComplete="off"
                      onChange={(event) => update("name", event.target.value)}
                      onBlur={() => check("name")}
                      {...describe("name")}
                    />
                  </Field>
                  <Field
                    label="Address (optional)"
                    htmlFor="slug"
                    hint={`Its page will be prisma.io/extensions/${slug || "example"}. Choose with care: links to it break if it changes.`}
                    error={slugError}
                    live
                  >
                    <Input
                      id="slug"
                      className={cn(CONTROL, MONO)}
                      value={form.slug}
                      maxLength={64}
                      placeholder={slugFromPackage(form.package) || "example"}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      onChange={(event) => update("slug", event.target.value)}
                      onBlur={() => check("slug")}
                      {...describe("slug")}
                    />
                  </Field>
                </div>
              </Group>

              <Group
                legend="Summary and description"
                description={
                  'The summary is the line on its card in the directory. The description is the "What it does" section on its own page. The preview shows both.'
                }
              >
                <Field
                  label="One-line summary"
                  htmlFor="tldr"
                  hint="One sentence, at least 30 characters."
                  filled={filledKeys.includes("tldr")}
                  error={issues.tldr}
                  aside={<CharCount id="tldr-count" value={form.tldr} max={140} />}
                >
                  <Input
                    id="tldr"
                    className={cn(CONTROL, FADE, flashKeys.includes("tldr") && FLASH)}
                    value={form.tldr}
                    maxLength={140}
                    placeholder={SUMMARY_PLACEHOLDER}
                    onChange={(event) => update("tldr", event.target.value)}
                    onBlur={() => check("tldr")}
                    required
                    {...describe("tldr", "tldr-count")}
                  />
                </Field>
                <Field
                  label="Description"
                  htmlFor="description"
                  hint={
                    <>
                      Markdown, like a short README, at least 80 characters. Type it, or use the
                      buttons to add paragraphs, lists, links, and code such as{" "}
                      <code className={CODE_CHIP}>`citext`</code>. Leave out setup steps: we take
                      the setup example from your README and show it under your description.
                    </>
                  }
                  error={issues.description}
                  aside={
                    <CharCount
                      id="description-count"
                      value={form.description}
                      max={DESCRIPTION_MAX}
                    />
                  }
                >
                  <div>
                    <MarkdownToolbar
                      field={descriptionRef}
                      controls="description"
                      maxLength={DESCRIPTION_MAX}
                      onChange={(text) => update("description", text)}
                    />
                    <Textarea
                      ref={descriptionRef}
                      id="description"
                      className="min-h-40 rounded-t-none border-input bg-background px-3 text-foreground shadow-none placeholder:text-muted-foreground md:text-sm"
                      value={form.description}
                      maxLength={DESCRIPTION_MAX}
                      placeholder={DESCRIPTION_PLACEHOLDER}
                      onChange={(event) => update("description", event.target.value)}
                      onKeyDown={(event) =>
                        markdownKeyDown(event, DESCRIPTION_MAX, (text) =>
                          update("description", text),
                        )
                      }
                      onBlur={() => check("description")}
                      required
                      {...describe("description", "description-count")}
                    />
                  </div>
                </Field>
              </Group>

              <Group
                legend="Category, maturity level, databases and author"
                description="Shown on its card in the directory."
              >
                <fieldset className="flex min-w-0 flex-col gap-2">
                  <legend className="mb-2 text-sm font-semibold text-foreground">Category</legend>
                  <p className="-mt-1 mb-1 text-sm text-muted-foreground">
                    Pick the one that fits best. It decides which section of the directory lists it,
                    and the label on its card.
                  </p>
                  {/* Eclipse's choice card, as for the databases, with one choice. */}
                  <div className="grid gap-2 sm:grid-cols-3">
                    {KIND_CHOICES.map((choice) => (
                      <label
                        key={choice.value}
                        className="flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground transition-colors hover:border-foreground/40 has-[:checked]:border-foreground has-[:checked]:bg-secondary/60"
                      >
                        <input
                          type="radio"
                          name="kind"
                          value={choice.value}
                          checked={form.kind === choice.value}
                          onChange={() => update("kind", choice.value)}
                          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-foreground"
                        />
                        <span className="flex flex-col">
                          <span className="font-medium">{choice.label}</span>
                          <span className="text-xs text-muted-foreground">{choice.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset
                  className="flex min-w-0 flex-col gap-2"
                  aria-describedby={issues.level ? "level-note" : undefined}
                >
                  <legend className="mb-2 text-sm font-semibold text-foreground">
                    Maturity level
                  </legend>
                  <p className="-mt-1 mb-1 text-sm text-muted-foreground">
                    How far people can rely on it. You choose it, and Prisma doesn&apos;t check it.
                    Your version numbers stay your own. To change the level later, open a pull
                    request that edits your entry in{" "}
                    <a href={COMMUNITY_JSON} className={TEXT_LINK} rel="noopener noreferrer">
                      community.json
                    </a>
                    . The card shows the level you choose.{" "}
                    <a href={MATURITY_LEVELS_URL} className={TEXT_LINK}>
                      What each level means
                    </a>
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {MATURITY_LEVELS.map((level) => (
                      <label
                        key={level}
                        className="flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground transition-colors hover:border-foreground/40 has-[:checked]:border-foreground has-[:checked]:bg-secondary/60"
                      >
                        <input
                          type="radio"
                          id={`level-${level}`}
                          name="level"
                          value={level}
                          checked={form.level === level}
                          onChange={() => update("level", level)}
                          required
                          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-foreground"
                        />
                        <span className="flex flex-col">
                          <span className="font-medium">{MATURITY_LEVEL_LABELS[level]}</span>
                          <span className="text-xs text-muted-foreground">
                            {MATURITY_LEVEL_SUMMARIES[level]}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {issues.level ? (
                    <p id="level-note" className="text-sm text-destructive">
                      {issues.level}
                    </p>
                  ) : null}
                </fieldset>
                <fieldset
                  className="flex min-w-0 flex-col gap-2"
                  aria-describedby={issues.databases ? "databases-note" : undefined}
                >
                  <legend className="mb-2 text-sm font-semibold text-foreground">
                    Databases it supports
                  </legend>
                  <p className="-mt-1 mb-1 text-sm text-muted-foreground">
                    Tick each one it works with. For one not listed, add it under Another database.
                  </p>
                  {/* Eclipse's choice card: the label is the card, outlined when checked. */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {KNOWN_DATABASES.map((database) => (
                      <label
                        key={database}
                        htmlFor={`database-${database}`}
                        className="flex h-10 cursor-pointer items-center gap-2.5 rounded-md border border-input bg-background px-3 text-sm text-foreground transition-colors hover:border-foreground/40 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-secondary/60"
                      >
                        <Checkbox
                          id={`database-${database}`}
                          className={CHECKBOX}
                          checked={form.databases.includes(database)}
                          onCheckedChange={(checked) =>
                            update(
                              "databases",
                              checked === true
                                ? [...form.databases, database]
                                : form.databases.filter((item) => item !== database),
                            )
                          }
                        />
                        {getDatabaseLabel(database)}
                      </label>
                    ))}
                  </div>
                  {showOther || form.otherDatabases ? (
                    <Input
                      id="otherDatabases"
                      className={cn(CONTROL, "mt-1")}
                      value={form.otherDatabases}
                      placeholder="cockroachdb, duckdb"
                      aria-label="Other databases, comma separated"
                      autoFocus={showOther && !form.otherDatabases}
                      onChange={(event) => update("otherDatabases", event.target.value)}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowOther(true)}
                      className="-my-2 inline-flex w-fit cursor-pointer items-center gap-1 py-2 text-sm font-medium text-foreground hover:underline decoration-prism-cyan-400/60 decoration-2 underline-offset-4"
                    >
                      <Plus aria-hidden className="size-4" />
                      Another database
                    </button>
                  )}
                  {issues.databases ? (
                    <p id="databases-note" className="text-sm text-destructive">
                      {issues.databases}
                    </p>
                  ) : null}
                </fieldset>

                <Field
                  label="Author or organization"
                  htmlFor="authorName"
                  hint="Your name or your company's, as it should appear on the card."
                  filled={filledKeys.includes("authorName")}
                  error={issues.authorName}
                >
                  <Input
                    id="authorName"
                    className={cn(
                      CONTROL,
                      FADE,
                      "md:max-w-[calc(50%-0.625rem)]",
                      flashKeys.includes("authorName") && FLASH,
                    )}
                    value={form.authorName}
                    autoComplete="organization"
                    onChange={(event) => update("authorName", event.target.value)}
                    onBlur={() => check("authorName")}
                    required
                    {...describe("authorName")}
                  />
                </Field>
              </Group>

              {/* Honeypot: hidden from people, filled by bots. */}
              <div
                className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
                aria-hidden
              >
                <label>
                  Website
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(event) => update("website", event.target.value)}
                  />
                </label>
              </div>

              <div className="lg:hidden">{preview}</div>

              <div className="flex flex-col gap-4 border-t border-border pt-8">
                {result.kind === "error" &&
                (!result.aboutFields || Object.keys(issues).length > 0) ? (
                  <div
                    role="alert"
                    className="rounded-md bg-prism-red-50 p-4 text-sm text-prism-red-700 dark:bg-prism-red-950/40 dark:text-prism-red-400"
                  >
                    {result.message}
                  </div>
                ) : null}
                {result.kind === "fallback" ? (
                  <div
                    role="alert"
                    className="flex flex-col items-start gap-3 rounded-md bg-prism-yellow-50 p-4 text-sm text-prism-yellow-700 dark:bg-prism-yellow-950/40 dark:text-prism-yellow-400"
                  >
                    <p>{result.message}</p>
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={eclipseButton({ variant: "outline" })}
                    >
                      Open the prefilled GitHub issue
                      <ArrowUpRight aria-hidden className="size-4" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </div>
                ) : null}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <button
                    type="submit"
                    disabled={result.kind === "submitting"}
                    className={cn(eclipseButton(), "h-9 w-full px-5 disabled:opacity-60 sm:w-auto")}
                  >
                    <Github aria-hidden className="size-4" />
                    {result.kind === "submitting" ? "Opening pull request…" : "Open pull request"}
                  </button>
                  <p className="text-sm text-muted-foreground">
                    We open it on{" "}
                    <a
                      href="https://github.com/prisma/web"
                      className={TEXT_LINK}
                      rel="noopener noreferrer"
                    >
                      prisma/web
                    </a>{" "}
                    for you and show you the link, so you don&apos;t need a GitHub account. The
                    review happens there, in public.
                  </p>
                </div>
              </div>
            </form>
          </>
        )}
      </div>

      <aside className="flex flex-col gap-10 lg:sticky lg:top-24 lg:self-start">
        <div className="hidden lg:block">{preview}</div>
        <Requirements className="hidden lg:block" />
        <NextSteps />
      </aside>
    </div>
  );
}
