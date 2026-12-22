import { Console, Table } from "@/components/icons/forma";
import { IconTile } from "@/components/brand/icon-tile";
import { LearnMore } from "@/components/brand/learn-more";
import { ConnectorStrip } from "@/components/sections/connector-strip";
import { OrmIllustration } from "@/components/sections/orm-illustration";
import { PostgresIllustration } from "@/components/sections/postgres-illustration";
import { ComputeIllustration } from "@/components/sections/compute-illustration";
import { GlassPrismSpin } from "@/components/brand/glass-prism-spin";
import { Pattern } from "@/components/brand/pattern";
import { Texture } from "@/components/brand/texture";
import { Reveal } from "@/components/motion/reveal";
import { RoleKicker } from "@/components/brand/role-kicker";

// Spectrum gradient matching the brand CTA glow (see prism-button.tsx).
const SPECTRUM =
  "linear-gradient(85deg, #01d7e4 0%, #f3c306 25%, #f37a03 50%, #f43531 74%, #f00e5c 100%)";

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-pretty text-sm font-medium leading-relaxed text-foreground/75">
      <span aria-hidden className="mt-[0.6em] size-1 shrink-0 rounded-full bg-foreground/40" />
      <span>{children}</span>
    </li>
  );
}

type ProductCopy = { body: string; bullets: React.ReactNode[] };

// The copy a page can swap in: each product row's lede and bullets, and the
// two cross-stack tools' descriptions. Everything else (headings, kickers,
// connector strips, links) is the bento's own.
export type StackBentoContent = {
  orm: ProductCopy;
  postgres: ProductCopy;
  compute: ProductCopy;
  studio: { body: React.ReactNode };
  cli: { body: React.ReactNode };
};

// The homepage copy, used when a page passes no `content`.
const HOME_CONTENT: StackBentoContent = {
  orm: {
    body: "A declarative, type-safe schema rebuilt in native TypeScript, the shared contract your whole stack and your agent are built around.",
    bullets: [
      "Schema-as-LLM-context: small, dense, machine-readable",
      "Errors structured for agent consumption, not just human-readable",
      "Rebuilt in native TypeScript for the fastest type-checking at scale",
      "Free, open-source, the foundation 500K+ developers already trust",
    ],
  },
  postgres: {
    body: "Managed Postgres already wired to your schema and co-located with your app hosting, on infrastructure built for single-digit ms boot times.",
    bullets: [
      "Unikernel microVMs on bare metal, single-digit ms boot",
      "Operation-based pricing with spend limits, no bill shock",
      "A preview database per feature branch, integrated with hosting previews",
      "Works with any ORM if you're not using Prisma's",
      "Query Insights built in: spot slow queries and get an agent-ready prompt to fix them",
    ],
  },
  compute: {
    body: "TypeScript app hosting on the same platform and in the same region as your database, so your agent can deploy, debug, and redeploy end-to-end.",
    bullets: [
      "Bun runtime on bare metal",
      "Co-located with Prisma Postgres, single-digit ms query latency",
      "WebSocket servers and streaming HTTP responses",
      "Use waitUntil for short background tasks. Run continuous workers separately.",
      <>
        Built-in cron <em>(coming soon)</em>
      </>,
      // A plain <a>: /docs is another zone (lib/zones.ts). The homepage's
      // Markdown rendition (lib/markdown/home.ts) carries the same link.
      <>
        Versioned deployments with preview URLs,{" "}
        <a
          href="/docs/compute/deploy-on-push"
          className="underline decoration-contrast/20 underline-offset-4 transition-colors hover:decoration-contrast/60"
        >
          deploy by git push
        </a>{" "}
        or CLI
      </>,
    ],
  },
  studio: {
    body: "Visual data browser and editor built into the Console. See what your agent did to your database, collaborate with teammates without SQL, embeddable in your own apps.",
  },
  cli: {
    body: (
      <>
        The agent interface for the full platform. Structured output and{" "}
        <code className="whitespace-nowrap rounded bg-muted px-1.5 py-0.5 font-mono text-[0.8125em]">
          --json
        </code>{" "}
        modes everywhere, with full parity between CLI and API so anything your agent can run, it
        can also call programmatically.
      </>
    ),
  },
};

// The TypeScript stack as a bento: three products as three-steps-style cards
// (wash illustration + content), joined by the files that integrate them,
// closed by the cross-stack tools. Wrapped panel with the hero's prismatic
// backdrop and grain; `wrapped={false}` drops the panel and its backdrop for
// pages where the section above is already a wrapped panel.
export function StackBento({
  content = HOME_CONTENT,
  wrapped = true,
}: {
  content?: StackBentoContent;
  wrapped?: boolean;
}) {
  const { orm, postgres, compute, studio, cli } = content;

  const bento = (
    <>
      <Reveal className="mx-auto flex max-w-3xl flex-col items-start text-left md:items-center md:text-center">
        <h2 className="max-w-[24ch] text-balance text-[clamp(2.125rem,3.5vw,3rem)] leading-[1.1]">
          The TypeScript stack, integrated by design
        </h2>
        <p className="mt-5 max-w-[64ch] text-pretty text-lg leading-relaxed text-muted-foreground">
          ORM, database, and hosting designed to work together, so your agent can build, deploy, and
          iterate without coordinating between vendors.
        </p>
      </Reveal>

      <div className="mx-auto mt-16 flex max-w-site flex-col">
        {/* Prisma ORM — the foundation, full width */}
        <Reveal className="overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card">
          <div className="grid lg:grid-cols-2">
            <OrmIllustration />
            <div className="p-7 max-lg:order-last sm:p-9 lg:order-first">
              <RoleKicker color="bg-prism-cyan-400">Type-safe data layer</RoleKicker>
              <h3 className="mt-3 text-2xl">Prisma ORM</h3>
              <p className="mt-3 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {orm.body}
              </p>
              <ul className="mt-5 flex flex-col gap-3">
                {orm.bullets.map((bullet, i) => (
                  <Bullet key={i}>{bullet}</Bullet>
                ))}
              </ul>
              <LearnMore href="/orm" product="Prisma ORM" />
            </div>
          </div>
        </Reveal>

        <ConnectorStrip
          file="contract.prisma"
          caption="The shared contract across your stack"
          gradient="from-prism-cyan-400 to-prism-yellow-400"
        />

        {/* Prisma Postgres — full-width row, illustration left */}
        <Reveal className="overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card">
          <div className="grid lg:grid-cols-2">
            <PostgresIllustration />
            <div className="p-7 sm:p-9">
              <RoleKicker color="bg-prism-yellow-400">Managed database</RoleKicker>
              <h3 className="mt-3 text-2xl">Prisma Postgres</h3>
              <p className="mt-3 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {postgres.body}
              </p>
              <ul className="mt-5 flex flex-col gap-3">
                {postgres.bullets.map((bullet, i) => (
                  <Bullet key={i}>{bullet}</Bullet>
                ))}
              </ul>
              <LearnMore href="/postgres" product="Prisma Postgres" />
            </div>
          </div>
        </Reveal>

        <ConnectorStrip
          file="prisma.config.ts"
          caption="One config, both products"
          gradient="from-prism-yellow-400 to-prism-red-500"
        />

        {/* Prisma Compute — full-width row, illustration right */}
        <Reveal className="overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card">
          <div className="grid lg:grid-cols-2">
            <ComputeIllustration />
            <div className="flex flex-col p-7 max-lg:order-last sm:p-9 lg:order-first">
              <RoleKicker color="bg-prism-red-500">App hosting</RoleKicker>
              <h3 className="mt-3 text-2xl">Prisma Compute</h3>
              <p className="mt-3 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {compute.body}
              </p>
              <ul className="mt-5 flex flex-col gap-3">
                {compute.bullets.map((bullet, i) => (
                  <Bullet key={i}>{bullet}</Bullet>
                ))}
              </ul>
              <LearnMore href="/compute" product="Prisma Compute" className="mt-auto pt-5" />
            </div>
          </div>
        </Reveal>

        {/* Working across the stack — half the connector-strip gap: close
            enough to read as part of the stack, distinct from the wired
            product rows */}
        <Reveal className="relative mt-20 overflow-hidden rounded-2xl border border-contrast/[0.06] bg-card p-7 sm:p-9">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.04] grayscale [mask-image:linear-gradient(to_bottom,black,transparent_55%)]"
          >
            <Pattern className="h-full w-full" scale={2.5} />
          </div>
          <h3 className="text-2xl">Working across the stack</h3>
          <div className="mt-7 grid gap-10 lg:grid-cols-2">
            <div>
              <IconTile className="size-14">
                <Table className="size-6 text-foreground" />
              </IconTile>
              <h4 className="mt-5 text-xl">Prisma Studio</h4>
              <em className="mt-0.5 block text-sm text-muted-foreground">to inspect your data</em>
              <p className="mt-3 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {studio.body}
              </p>
              <LearnMore href="/studio" product="Prisma Studio" />
            </div>
            <div>
              <IconTile className="size-14">
                <Console className="size-6 text-foreground" />
              </IconTile>
              <h4 className="mt-5 text-xl">CLI + Management API</h4>
              <em className="mt-0.5 block text-sm text-muted-foreground">to stay in the loop</em>
              <p className="mt-3 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {cli.body}
              </p>
              <LearnMore href="/docs" product="the CLI and Management API" />
            </div>
          </div>
        </Reveal>
      </div>
    </>
  );

  if (!wrapped) {
    return <section className="bg-background px-4 py-24 sm:px-8 sm:py-32">{bento}</section>;
  }

  return (
    <section className="bg-background px-3 py-3 sm:px-4">
      <div className="relative mx-auto max-w-[96rem] overflow-hidden rounded-[1.5rem] border border-contrast/[0.06] bg-background">
        {/* prismatic backdrop — the hero's treatment with the wash spread
            wider across the panel: broad spectral blooms along the bottom
            edge, beam fan rising from below, dispersing to white above */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44rem] overflow-hidden"
        >
          <div
            className="prism-glow absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
            style={{
              background: [
                "radial-gradient(72% 58% at 14% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 30%, transparent), transparent 72%)",
                "radial-gradient(64% 52% at 50% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 24%, transparent), transparent 70%)",
                "radial-gradient(68% 54% at 88% 100%, color-mix(in srgb, var(--color-prism-red-400) 26%, transparent), transparent 72%)",
              ].join(","),
            }}
          />
          <div className="absolute bottom-[-24rem] left-[6%] h-[60rem] w-56 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 dark:bg-prism-cyan-500/30 blur-[96px]" />
          <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-64 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 dark:bg-prism-yellow-600/40 blur-[104px]" />
          <div className="absolute bottom-[-28rem] right-[4%] h-[60rem] w-56 origin-bottom rotate-[28deg] bg-prism-red-300/50 dark:bg-prism-red-500/30 blur-[96px]" />
          <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-t from-transparent via-background/60 to-background" />
        </div>
        {/* the glass triangle — the classic prism — rising out of the corner
            where the spectrum concentrates behind it */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute bottom-[-14rem] right-[-10rem] h-[34rem] w-[52rem] rounded-full opacity-30 blur-[90px] dark:opacity-10"
            style={{ backgroundImage: SPECTRUM }}
          />
          <GlassPrismSpin
            shape="triangle"
            tint="ink"
            className="bottom-[-2rem] left-[-9rem] w-[34rem] max-md:bottom-[-1rem] max-md:left-[-6rem] max-md:w-[18rem]"
          />
        </div>
        <Texture opacity={0.06} blend="multiply" />

        <div className="relative px-4 py-20 sm:px-8 sm:py-24">{bento}</div>
      </div>
    </section>
  );
}
