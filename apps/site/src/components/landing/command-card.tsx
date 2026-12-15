// The hero visual of /lp/start: the command and what it prints, so a visitor
// from a ChatGPT answer sees the whole first step before signing up. The
// output lines are a shortened, illustrative copy of what create-db prints;
// the deletion time is left as a placeholder because the CLI prints the real
// one.
const OUTPUT = [
  { text: "◇ Database created successfully!", tone: "text-emerald-700 dark:text-emerald-400" },
  { text: "Connection String:", tone: "text-muted-foreground" },
  { text: "postgres://…@db.prisma.io:5432/postgres", tone: "text-prism-yellow-700" },
  { text: "Claim Your Database", tone: "text-foreground" },
  { text: "https://create-db.prisma.io/claim?projectID=…", tone: "text-prism-yellow-700" },
];

export function CommandCard() {
  return (
    <figure
      aria-label="Running npx create-db in a terminal"
      className="w-full max-w-[34rem] rounded-xl border border-border bg-background p-5 font-mono text-sm shadow-sm"
    >
      <p className="text-foreground">
        <span aria-hidden className="select-none text-muted-foreground">
          ${" "}
        </span>
        npx create-db@latest
      </p>
      <div className="mt-4 space-y-1.5" aria-hidden>
        {OUTPUT.map((line) => (
          <p key={line.text} className={`truncate ${line.tone}`}>
            {line.text}
          </p>
        ))}
      </div>
      <figcaption className="mt-4 font-sans text-xs text-muted-foreground">
        No account, no card. Claim it for free to keep it.
      </figcaption>
    </figure>
  );
}
