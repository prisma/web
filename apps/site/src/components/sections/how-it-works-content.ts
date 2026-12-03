// The three steps of the homepage's "How it works" (how-it-works.tsx), shared
// with its Markdown rendition (lib/markdown/home.ts) so the two can't drift.

export type Step = {
  number: string;
  title: string;
  /** Body copy; `contract.prisma`-style backticks render as inline code. */
  body: string;
};

export const STEPS: Step[] = [
  {
    number: "1",
    title: "Define",
    body:
      "Write your data model once in `contract.prisma`, or have your agent write it for you. " +
      "It's the shared contract your ORM, migrations, and data layer are all built around.",
  },
  {
    number: "2",
    title: "Deploy",
    body:
      "Add Prisma Postgres and Compute when you're ready to ship. Your app and database deploy " +
      "together on one platform, in the same region, in one project.",
  },
  {
    number: "3",
    title: "Iterate",
    body:
      "Your agent reads logs, fixes what broke, and redeploys through one CLI. The loop runs " +
      "for as long as you need it to.",
  },
];
