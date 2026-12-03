/**
 * Real `prisma` CLI output, with its ANSI colours, for `<TerminalOutput capture="…" />`.
 *
 * To refresh one, run the command in a terminal (piped output drops the drawing), for
 * example `script -q out.ansi npx prisma migration graph`, remove the carriage returns
 * and any trailing notices, and paste the result here.
 */
export const captures = {
  "migration-graph-worked-example":
    "\u001b[2m│\u001b[22m  \u001b[36mmigrations:\u001b[39m  migrations\n\n  \u001b[36m○\u001b[39m   \u001b[36me377d00\u001b[39m  \u001b[32m@\u001b[39m\u001b[1mcontract\u001b[22m\n  \u001b[36m│↑\u001b[39m  \u001b[36m20260922T0627_alice_merge\u001b[39m      \u001b[36m1a76a3c\u001b[39m \u001b[2m→\u001b[22m \u001b[36me377d00\u001b[39m  1 ops\n\u001b[37m○\u001b[39m \u001b[36m│\u001b[39m   \u001b[36m5e1f082\u001b[39m\n\u001b[37m│↑\u001b[39m\u001b[36m│\u001b[39m   \u001b[37m20260922T0627_alice_add_phone\u001b[39m  \u001b[36m4437973\u001b[39m \u001b[2m→\u001b[22m \u001b[36m5e1f082\u001b[39m  1 ops\n\u001b[37m│\u001b[39m \u001b[36m○\u001b[39m   \u001b[36m1a76a3c\u001b[39m  \u001b[32m(prod)\u001b[39m\n\u001b[37m│\u001b[39m \u001b[36m│↑\u001b[39m  \u001b[36m20260922T0627_bob_add_avatar\u001b[39m   \u001b[36m4437973\u001b[39m \u001b[2m→\u001b[22m \u001b[36m1a76a3c\u001b[39m  1 ops\n\u001b[37m│\u001b[39m\u001b[36m─╯\u001b[39m\n\u001b[37m○\u001b[39m     \u001b[36m4437973\u001b[39m\n\u001b[37m│↑\u001b[39m    \u001b[37m20260922T0626_init\u001b[39m                   \u001b[2m∅\u001b[22m \u001b[2m→\u001b[22m \u001b[36m4437973\u001b[39m  3 ops\n\u001b[37m○\u001b[39m     \u001b[2m∅\u001b[22m\n\n\u001b[2m1 space(s), 5 contract(s), 4 migration(s)\u001b[22m",
} as const;

export type CaptureName = keyof typeof captures;
