// Copy and transcripts for the homepage comparison (comparison.tsx), shared
// with its Markdown rendition (lib/markdown/home.ts) so the two can't drift.
//
// Both transcripts deploy the same preview of `feature/checkout`. The vendor
// side is the CLI path an agent takes without Neon's Vercel integration:
// neonctl creates the branch and prints its connection string, then
// `vercel env add <name> <environment> <git-branch>` stores it for that
// branch's previews before `vercel deploy`. The Prisma side is
// `prisma deploy --environment` (docs: cli/deploy) and the resource tree it
// prints (docs: compute/deploy-on-push); the ids and URL are illustrative.

/** A command. Where the column is narrow it wraps after `head` with a
    shell line continuation, so no line scrolls sideways. */
export type CommandLine = { kind: "command"; head: string; tail?: string };
/** Output, dimmed. `tree` marks the resource tree's branch glyph. */
export type OutputLine = { kind: "output"; text: string; tree?: string; accent?: boolean };
export type TerminalLine = CommandLine | OutputLine;

export type Transcript = {
  name: string;
  /** Counted from `lines`, shown beside the name. */
  meta: string;
  lines: TerminalLine[];
  caption: string;
};

export const COMPARISON_HEADING = "Two vendors to wire, or one command to run";

export const COMPARISON_INTRO =
  "Your agent can ship a preview of a feature branch either way. Only one of them has it " +
  "carry a secret from one vendor to the other.";

export const VENDOR_TRANSCRIPT: Transcript = {
  name: "Neon + Vercel",
  meta: "2 CLIs · 4 commands",
  lines: [
    { kind: "command", head: "neonctl branches create", tail: "--name feature/checkout" },
    { kind: "command", head: "neonctl connection-string", tail: "feature/checkout" },
    { kind: "output", text: "postgresql://neondb_owner:••••@ep-…aws.neon.tech/neondb" },
    { kind: "command", head: "vercel env add DATABASE_URL", tail: "preview feature/checkout" },
    { kind: "output", text: "? What’s the value of DATABASE_URL? ••••••••" },
    { kind: "command", head: "vercel deploy" },
  ],
  caption:
    "Two accounts, two consoles, and a connection string your agent copies from one into the other.",
};

export const PRISMA_TRANSCRIPT: Transcript = {
  name: "Prisma",
  meta: "1 command",
  lines: [
    { kind: "command", head: "npx prisma deploy", tail: "--environment feature/checkout" },
    { kind: "output", text: "storefront" },
    { kind: "output", tree: "├─", text: "db    postgres-database db_7q2k9x" },
    { kind: "output", tree: "└─", text: "web   compute-service cps_4m8d1z" },
    // indented to sit under the resource kinds above
    { kind: "output", tree: "  ", text: "      https://k2x9qf.ewr.prisma.build", accent: true },
  ],
  caption:
    "One project. The database and the app deploy together, already connected, in the same region.",
};

export const COMPARISON_POINTS = [
  {
    lead: "One platform, one region.",
    rest: "Hosting, database, and ORM built to work together.",
  },
  {
    lead: "A preview database per branch,",
    rest: "wired to its preview deployment.",
  },
  {
    lead: "Spend limits on every paid tier,",
    rest: "so your bill stops where you tell it to.",
  },
] as const;

/** The transcript as a shell session, for the Markdown rendition. */
export function transcriptText(transcript: Transcript): string {
  return transcript.lines
    .map((line) =>
      line.kind === "command"
        ? `$ ${line.head}${line.tail ? ` ${line.tail}` : ""}`
        : `${line.tree ? `${line.tree} ` : ""}${line.text}`.trimEnd(),
    )
    .join("\n");
}
