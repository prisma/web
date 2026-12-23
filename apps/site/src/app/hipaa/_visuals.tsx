import { ArrowRight } from "@/components/icons/forma";
import {
  CardChrome,
  RayFrame,
  SectionLabel,
  SurfaceCard,
} from "@/components/product/illustrations/parts";

// The migration abstraction on /hipaa, built from the product-page
// illustration parts so it reads as the same family as /postgres. Every label
// is a phrase the page's copy already uses.

// `to` reads as data arriving in Prisma Postgres, `from` as data leaving it.
function Command({ cmd, from, to }: { cmd: string; from?: string; to?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/40 p-2.5 font-mono">
      <span className="text-prism-cyan-500">$</span>
      <span className="text-foreground">{cmd}</span>
      {from || to ? (
        <span className="ml-auto flex items-center gap-1.5 text-muted-foreground">
          {from}
          <ArrowRight className="size-3 shrink-0 text-muted-foreground/70" />
          {to}
        </span>
      ) : null}
    </div>
  );
}

// "Already running Postgres somewhere else?" — in with pg_dump and pg_restore,
// out the same way, on the /postgres ray photo.
export function HipaaMigrateVisual() {
  return (
    <RayFrame
      photo="bg-[url('/brand/feature-postgres.jpg')] bg-[position:50%_55%]"
      className="min-h-[20rem]"
    >
      <SurfaceCard label="Illustration of moving to standard PostgreSQL: data comes in with pg_dump and pg_restore and leaves the same way, with any Postgres client or driver connecting and Prisma ORM optional">
        <CardChrome file="psql" />
        <div className="flex flex-1 flex-col justify-center gap-4 px-5 py-4 text-[0.6875rem] leading-none">
          <div className="flex flex-col gap-2">
            <SectionLabel>Bring your data in</SectionLabel>
            <Command cmd="pg_dump" />
            <Command cmd="pg_restore" to="Prisma Postgres" />
          </div>
          <div className="flex flex-col gap-2">
            <SectionLabel>Your data leaves the same way</SectionLabel>
            <Command cmd="pg_dump" from="Prisma Postgres" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["Any Postgres client or driver", "Prisma ORM optional"].map((c) => (
              <span
                key={c}
                className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </SurfaceCard>
    </RayFrame>
  );
}
