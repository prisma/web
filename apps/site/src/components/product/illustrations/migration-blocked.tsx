import { Shield } from "@/components/icons/forma";
import { cn } from "@/lib/utils";
import { CardChrome, HeroPanel } from "./parts";

// The /orm tour's migration-safety stop: `migration plan` stopping before a
// change that would lose data. In Prisma ORM 8 it is the plan, not the apply,
// that asks: before it writes a migration that drops a field holding data, it
// asks whether the field was renamed (`--rename`) or should go (`--delete`),
// and it never connects to a database (docs: migration-plan, how migrations
// work). So this is the plan for renaming User.email to User.handle.
//
// Simplified on 2026-12-20 to the Eclipse design system's patterns: the
// operations as a vertical Steps list, Badges for status, and one error Alert
// for the question, with the "nothing written" box and the stat rows gone so
// the panel breathes like the Contract tab. The site app does not load
// Eclipse's tokens (its compiled CSS has no bg-background-error,
// rounded-square or type-text-* utilities), so the Eclipse components would
// render unstyled here. These follow their markup with Eclipse's token values,
// which are the brand prism scales already in the site:
//   background-error #ffeeee = prism-red-50, foreground-error #d02344 = prism-red-600
//   background-neutral #f5f5f4, foreground-neutral #3a3b3c, stroke-neutral #e5e5e4
//   background-neutral-reverse #2a2a2a (the Steps counter)
//   Badge: h-element-md (1.5rem), px-2, rounded-square (0.625rem), text-xs strong
//   Alert: rounded-md, p-4, gap-3, text-sm, no border

const STEPS = [
  { op: 'Add column "handle" to "user"', destructive: false },
  { op: 'Create unique index on "user"."handle"', destructive: false },
  { op: 'Drop column "email" from "user"', destructive: true },
];

/** Eclipse Badge, md: error, or neutral on white where it sits on an Alert. */
function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "error" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-[0.625rem] px-2 text-xs font-semibold",
        tone === "error" ? "bg-prism-red-50 text-prism-red-600" : "bg-white text-[#3a3b3c]",
      )}
    >
      {label}
    </span>
  );
}

export function MigrationBlocked() {
  return (
    <HeroPanel label="Illustration of Prisma ORM planning a migration that would lose data: three planned operations, the last a destructive drop of a column, and Prisma asking whether the column was renamed or should be deleted before it writes anything">
      <CardChrome
        file="prisma migration plan"
        right={<Badge label="Needs an answer" tone="error" />}
      />

      {/* centred in the panel, which keeps the tour's shared height */}
      <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-6">
        <p className="flex items-center gap-1.5 font-mono text-xs leading-none text-foreground">
          <span className="text-prism-cyan-500">$</span>
          prisma migration plan --name add_handle
        </p>

        {/* Eclipse Steps, vertical: a numbered counter on a rule */}
        <ol className="relative flex flex-col gap-4 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-px before:bg-[#e5e5e4]">
          {STEPS.map(({ op, destructive }, i) => (
            <li key={op} className="relative flex items-center gap-3">
              <span
                className={cn(
                  "z-10 flex size-6 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold",
                  destructive ? "bg-prism-red-600 text-white" : "bg-[#2a2a2a] text-white",
                )}
              >
                {i + 1}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 font-mono text-xs leading-snug",
                  destructive ? "text-prism-red-600" : "text-foreground",
                )}
              >
                {op}
              </span>
              {destructive ? <Badge label="Destructive" tone="error" /> : null}
            </li>
          ))}
        </ol>

        {/* Eclipse Alert, error variant */}
        <div className="flex items-start gap-3 rounded-md bg-prism-red-50 p-4 text-sm text-prism-red-600">
          <Shield className="mt-0.5 size-4 shrink-0" />
          <div className="flex min-w-0 flex-col gap-3">
            <p className="leading-relaxed">
              <span className="font-semibold">User.email</span> holds data. Did you rename it, or
              should it go?
            </p>
            <div className="flex flex-wrap gap-2 font-mono">
              <Badge label="--rename User.email:User.handle" />
              <Badge label="--delete User.email" />
            </div>
          </div>
        </div>
      </div>
    </HeroPanel>
  );
}
