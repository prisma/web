"use client";

import { CheckIcon, ChevronDownIcon, ChevronRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@prisma/eclipse";
import { useDatabaseSelection } from "@/components/database-provider";
import { DATABASES, normalizeDatabase, type Database } from "@/lib/database-selection";
import { withDocsBasePath } from "@/lib/urls";

/**
 * Each database's mark, from the docs' technology logos (the tile-free
 * "simple" versions where they exist), drawn as a silhouette.
 */
const LOGOS: Record<Database, string> = {
  postgresql: "/img/technologies/postgresqlsimple.svg",
  mongodb: "/img/technologies/mongodbsimple.svg",
  mysql: "/img/technologies/mysqlsimple.svg",
  sqlite: "/img/technologies/sqlite.svg",
  sqlserver: "/img/technologies/sqlserver.svg",
  cockroachdb: "/img/technologies/cockroachdb.svg",
};

/**
 * A 14px logo beside a database's name, in grey: the logo is a mask filled
 * with the text colour, so it matches its label in both themes. Decorative;
 * the name says it.
 */
function DatabaseLogo({ id }: { id: Database }) {
  const mask = `url("${withDocsBasePath(LOGOS[id])}") center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      className="size-3.5 shrink-0 bg-current"
      style={{ mask, WebkitMask: mask }}
    />
  );
}

/**
 * The last step of the page's breadcrumb on pages whose code examples come in
 * two or more databases: ORM › Data modeling › PostgreSQL ⌄. It names the
 * database the examples show and switches every database-tabbed example on
 * the page (DatabaseCodeTabs); the choice is remembered across pages and
 * written to `?db=`. Set exactly like the breadcrumb's links (it inherits their
 * font, weight and muted colour, and darkens on hover), with the database's
 * grey logo, a small chevron and a faint tint on hover; the menu lists the page's databases with
 * their logos and a check on the current one. With nothing chosen yet it
 * names the first database, which is what the examples show by default.
 */
export function DatabaseCrumb() {
  const { database, availableDatabases, selectDatabase } = useDatabaseSelection();
  if (availableDatabases.length < 2) return null;

  const options = DATABASES.filter(({ id }) => availableDatabases.includes(id));
  const current = options.find(({ id }) => id === database) ?? options[0];

  return (
    <>
      <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Example database: ${current.label}. Change database`}
          className="-mx-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 [font:inherit] text-inherit transition-colors duration-[120ms] ease-out outline-none hover:bg-fd-foreground/5 hover:text-fd-foreground hover:duration-0 focus-visible:ring-2 focus-visible:ring-fd-primary/50 data-[popup-open]:bg-fd-foreground/5 data-[state=open]:bg-fd-foreground/5 motion-reduce:transition-none"
        >
          <DatabaseLogo id={current.id} />
          {current.label}
          <ChevronDownIcon className="size-3 opacity-70" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="min-w-44 rounded-(--radius-square) border-stroke-neutral p-1 shadow-box-low"
        >
          <DropdownMenuRadioGroup
            value={current.id}
            onValueChange={(value) => {
              const next = normalizeDatabase(value);
              if (next) selectDatabase(next);
            }}
          >
            {options.map(({ id, label }) => (
              // Compact rows in muted ink with a faint tint on hover and
              // focus; the current one in full ink with a trailing check
              // (eclipse's leading bullet slot is hidden).
              <DropdownMenuRadioItem
                key={id}
                value={id}
                className="mb-0 h-8 cursor-pointer gap-2 rounded-[calc(var(--radius-square)-4px)] py-0 pr-2 pl-2.5 text-sm text-fd-foreground/70 focus:bg-fd-foreground/5 focus:text-fd-foreground data-[state=checked]:bg-transparent data-[state=checked]:font-medium data-[state=checked]:text-fd-foreground data-[state=checked]:focus:bg-fd-foreground/5 [&>span:first-child]:hidden"
              >
                <DatabaseLogo id={id} />
                {label}
                {id === current.id && <CheckIcon className="ms-auto size-3.5" aria-hidden="true" />}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
