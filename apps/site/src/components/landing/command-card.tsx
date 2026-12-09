// The hero visual of /lp/start: the command and what it prints, so a visitor
// from a ChatGPT answer sees the whole first step before signing up. The
// output lines are a shortened, illustrative copy of what create-db prints;
// the deletion time is left as a placeholder because the CLI prints the real
// one.
const OUTPUT = [
  { text: "◇ Database created successfully!", tone: "text-prism-green-600" },
  { text: "Connection String:", tone: "text-foreground-neutral-weak" },
  { text: "postgres://…@db.prisma.io:5432/postgres", tone: "text-prism-yellow-700" },
  { text: "Claim Your Database", tone: "text-foreground-neutral" },
  { text: "https://create-db.prisma.io/claim?projectID=…", tone: "text-prism-yellow-700" },
];

export function CommandCard() {
  return (
    <figure
      aria-label="Running npx create-db in a terminal"
      className="w-full max-w-[34rem] rounded-xl border border-stroke-neutral bg-background-default p-5 font-mono text-sm shadow-sm"
    >
      <p className="text-foreground-neutral">
        <span aria-hidden className="select-none text-foreground-neutral-weak">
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
      <figcaption className="mt-4 font-sans text-xs text-foreground-neutral-weak">
        No account, no card. Claim it for free to keep it.
      </figcaption>
    </figure>
  );
}
