import { CheckBold, Code, Database } from "@/components/icons/forma";
import { cn } from "@/lib/utils";
import { CardChrome, HeroPanel, SectionLabel, StatRow } from "./parts";

// The /orm tour's breadth stop. Review feedback was that the current page makes
// it obvious Prisma works across many databases and the redesign should keep
// that obvious.
//
// Rebuilt for Prisma ORM 8 on 2026-12-20. It used to be a schema.prisma
// `provider` switcher with "the same generated client on every provider",
// which Prisma ORM 8 is not: it ships one library per database, the contract's
// `capabilities` block names the database, and query paths differ by database
// (`db.orm.public.User` on PostgreSQL, `db.orm.users` on MongoDB). So this is
// the list of libraries with their maturity at release 8.0, from the docs'
// supported-databases page, which is also an honest reason PostgreSQL leads.
// No logos: we have no assets for them.

const LIBRARIES = [
  { name: "PostgreSQL", pkg: "orm-postgres", level: "GA", active: true },
  { name: "MongoDB", pkg: "orm-mongo", level: "Early Access" },
  { name: "MySQL", pkg: "orm-mysql", level: "Early Access" },
  { name: "MariaDB", pkg: "orm-mariadb", level: "Early Access" },
  { name: "SQLite", pkg: "orm-sqlite", level: "Early Access" },
  { name: "SQL Server", pkg: "CockroachDB too", level: "Coming" },
];

function Kw({ children }: { children: React.ReactNode }) {
  return <span className="text-prism-cyan-600">{children}</span>;
}

export function AnyDatabase() {
  return (
    <HeroPanel label="Illustration of Prisma ORM 8 across databases: a contract's capabilities block naming PostgreSQL, the import from the PostgreSQL library, and a grid of libraries: PostgreSQL, Generally Available, then MongoDB, MySQL, MariaDB and SQLite in Early Access, with SQL Server and CockroachDB coming">
      <CardChrome
        file="contract.prisma"
        right={
          <span className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[0.5625rem] font-semibold text-muted-foreground">
            one library per database
          </span>
        }
      />

      <div className="flex flex-1 flex-col justify-between gap-2.5 px-5 py-5">
        {/* the line that names the database */}
        <div className="flex flex-col gap-2 font-mono text-[0.6875rem] leading-none text-foreground">
          <p>
            <Kw>capabilities</Kw> {"{"}
          </p>
          <p className="flex items-center gap-2 pl-4">
            <span className="inline-flex items-center rounded-md border border-prism-cyan-200 bg-prism-cyan-50 px-1.5 py-1 font-semibold text-prism-cyan-800">
              +postgres18
            </span>
          </p>
          <p className="pl-4">+postgresDriver</p>
          <p>{"}"}</p>
        </div>

        {/* what the app imports for that database */}
        <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/40 px-3 py-2.5">
          <Code className="size-3 shrink-0 text-foreground" />
          <span className="min-w-0 truncate font-mono text-[0.625rem] text-foreground">
            @prisma/orm-postgres
          </span>
          <span className="ml-auto shrink-0 text-[0.5625rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground/70">
            your app imports
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <SectionLabel>Libraries at release 8.0</SectionLabel>
            <span className="ml-auto font-mono text-[0.5625rem] text-muted-foreground">
              @prisma/
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {LIBRARIES.map(({ name, pkg, level, active }) => (
              <div
                key={name}
                className={cn(
                  "flex items-center gap-2 rounded-md border px-2 py-1.5",
                  active ? "border-prism-cyan-200 bg-prism-cyan-50" : "border-border/70 bg-card",
                )}
              >
                <Database
                  className={cn(
                    "size-3 shrink-0",
                    active ? "text-prism-cyan-700" : "text-muted-foreground/70",
                  )}
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span
                    className={cn(
                      "truncate text-[0.625rem] font-semibold",
                      active ? "text-prism-cyan-800" : "text-foreground",
                    )}
                  >
                    {name}
                  </span>
                  {/* narrow screens trade the package name for the level, so
                      the database names are not truncated in two columns */}
                  <span className="truncate font-mono text-[0.5625rem] text-muted-foreground max-sm:hidden">
                    {pkg}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[0.5625rem] font-semibold sm:hidden",
                      active ? "text-prism-cyan-700" : "text-muted-foreground",
                    )}
                  >
                    {level}
                  </span>
                </span>
                <span
                  className={cn(
                    "ml-auto shrink-0 text-[0.5625rem] font-semibold max-sm:hidden",
                    active ? "text-prism-cyan-700" : "text-muted-foreground",
                  )}
                >
                  {level}
                </span>
                {active ? <CheckBold className="size-2.5 shrink-0 text-prism-cyan-500" /> : null}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col">
          <StatRow label="contract language" value="the same on every database" accent />
          <StatRow label="Prisma ORM 8" value="release candidate" />
        </div>
      </div>
    </HeroPanel>
  );
}
