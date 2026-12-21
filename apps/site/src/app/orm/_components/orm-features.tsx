import Link from "next/link";
import { CodeBlock, Pre } from "@prisma/eclipse";
import {
  ArrowRight,
  Check,
  Code,
  FileCode2,
  Gauge,
  type LucideIcon,
  Puzzle,
  ShieldCheck,
  SquareTerminal,
} from "lucide-react";
import type {
  OrmFeatureTile,
  OrmFeatureVisual,
  OrmWorkflowFile,
} from "@/components/product/content/orm";
import { cn } from "@/lib/utils";
import { highlight, type Rule, TONE, tone } from "./orm-workflow";

/**
 * What's new in Prisma ORM 8 (2026-12-21): option A3 from the canvas. Six
 * tiles in a grid, each a visual in a fixed-height grey panel over a title,
 * one sentence and three points, from ormFeatures
 * (components/product/content/orm.ts). Only the queries tile shows code; the
 * others show the thing itself (the migration graph, the packages, the
 * benchmark, the command), so the section doesn't repeat the walkthrough
 * above it.
 *
 * Eclipse values written out, as in orm-workflow.tsx: stroke-neutral
 * #e5e5e4, background-neutral #f4f5f7, foreground-neutral #3a3b3c, -weak
 * #646567, -weaker #909193, ORM cyan #007f8d (the ticks, the Production tag and focus). The
 * photo behind each panel fades in on hover; nothing else moves.
 */

const ICONS: Record<OrmFeatureTile["id"], LucideIcon> = {
  agent: ShieldCheck,
  query: Code,
  contract: FileCode2,
  extensions: Puzzle,
  speed: Gauge,
  start: SquareTerminal,
};

// The feature photos product-features.tsx puts behind its cards, with the
// same crops, cycled across the tiles. Here they stay hidden until a tile is
// hovered, then fade in behind its visual (2026-12-21).
const PHOTOS = [
  "brand-orm bg-[position:0%_65%]",
  "brand-postgres bg-[position:50%_55%]",
  "brand-compute bg-[position:20%_90%]",
];

// The walkthrough's colours, with PascalCase names (models, types) and
// single-quoted strings coloured too, since these snippets use both.
const RULES: Record<OrmWorkflowFile["kind"], Rule[]> = {
  prisma: [
    { re: /^\/\/.*/, tone: "cm" },
    { re: /^(model|type)\b/, tone: "kw", word: true },
    { re: /^[A-Z]\w*\??/, tone: "ty", word: true },
  ],
  ts: [
    { re: /^\/\/.*/, tone: "cm" },
    { re: /^(const|await)\b/, tone: "kw", word: true },
    { re: /^'[^']*'/, tone: "str" },
    { re: /^[A-Z]\w*/, tone: "ty", word: true },
  ],
  terminal: [{ re: /^\$ /, tone: "dim" }],
};

/** A small Eclipse CodeBlock for a tile's panel. */
function Snippet({ file }: { file: OrmWorkflowFile }) {
  return (
    <CodeBlock
      title={file.name}
      icon={<FileCode2 className="size-3.5 text-[#909193]" strokeWidth={1.75} aria-hidden />}
      allowCopy={false}
      className="m-0 min-w-0 rounded-xl border-[#e5e5e4] bg-white text-[#3a3b3c] [&>div:first-child]:h-9 [&>div:first-child]:border-[#eeeeed] [&>div:first-child]:px-4 [&>div:first-child]:studio-mono [&>div:first-child]:text-[0.75rem] [&>div:first-child]:text-[#3a3b3c]"
      viewportProps={{ className: "max-h-none bg-white py-3" }}
    >
      <Pre className="m-0 bg-transparent p-0">
        <code className="studio-mono text-[0.75rem] leading-[1.7]">
          {file.code.split("\n").map((line, n) => (
            // Lines are fixed text, so the index is a stable key.
            // eslint-disable-next-line react/no-array-index-key
            <span key={n} className="block min-h-[1.7em] px-4">
              {highlight(line, RULES[file.kind]).map((t, k) =>
                t.tone ? (
                  // eslint-disable-next-line react/no-array-index-key
                  <span key={k} style={tone(TONE[t.tone])}>
                    {t.text}
                  </span>
                ) : (
                  t.text
                ),
              )}
            </span>
          ))}
        </code>
      </Pre>
    </CodeBlock>
  );
}

/**
 * The post's migration graph, after Alice's and Bob's branches merge: one
 * contract, two migrations out of it, two into main. Production's way to main
 * is the ink edge; the rest are grey.
 */
function MigrationGraph({ caption }: { caption: string }) {
  const node = (x: number, y: number, stroke = "#121212", r = 6) => (
    <circle cx={x} cy={y} r={r} fill="#fff" stroke={stroke} strokeWidth={2} />
  );
  const label = (
    x: number,
    y: number,
    text: string,
    fill = "#646567",
    weight = 400,
    anchor: "middle" | "start" = "middle",
  ) => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={10.5}
      fontWeight={weight}
      fill={fill}
      className="studio-mono"
    >
      {text}
    </text>
  );
  return (
    <svg viewBox="0 0 380 200" role="img" aria-label={caption} className="block h-auto w-full">
      <g fill="none" strokeWidth={2}>
        <path d="M30 100 C70 100 80 50 120 50" stroke="#e5e5e4" />
        <path d="M30 100 C70 100 80 150 120 150" stroke="#e5e5e4" />
        <path d="M120 150 C220 150 250 100 340 100" stroke="#e5e5e4" />
        <path d="M120 50 C220 50 250 100 340 100" stroke="#121212" />
      </g>
      {node(30, 100, "#909193")}
      {node(120, 50, "#121212")}
      {node(120, 150)}
      {node(340, 100, "#121212", 8)}
      <circle cx={340} cy={100} r={3} fill="#121212" />
      {label(58, 62, "add_order")}
      {label(58, 146, "add_message")}
      {label(240, 42, "add_message_after_order", "#121212", 500)}
      {label(240, 170, "add_order_after_message")}
      {label(120, 30, "Production", "#121212", 500)}
      {label(120, 178, "Bob")}
      {label(340, 128, "main", "#121212", 500)}
    </svg>
  );
}

function Visual({ visual }: { visual: OrmFeatureVisual }) {
  switch (visual.kind) {
    case "graph":
      // On a white card like the other visuals, so its labels stay readable
      // over the photo.
      return (
        <div className="rounded-xl border border-[#e5e5e4] bg-white px-2 py-1">
          <MigrationGraph caption={visual.caption} />
        </div>
      );
    case "code":
      return (
        <div
          className={cn(
            "grid items-start gap-2.5",
            visual.files.length > 1 && "sm:grid-cols-[1.1fr_1fr]",
          )}
        >
          {visual.files.map((file) => (
            <Snippet key={file.name} file={file} />
          ))}
        </div>
      );
    case "packages":
      return (
        <ul aria-label={visual.caption} className="flex flex-wrap gap-1.5">
          {visual.packages.map((pkg) => (
            <li key={pkg.name}>
              <Link
                href={pkg.href}
                className={cn(
                  "flex h-7 items-center rounded-lg border border-[#e5e5e4] bg-white px-2.5 studio-mono text-[0.75rem] transition-colors hover:border-[#c4c5c7] hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d]",
                  pkg.byPrisma ? "text-[#121212]" : "text-[#646567]",
                )}
              >
                {pkg.name}
              </Link>
            </li>
          ))}
        </ul>
      );
    case "bars": {
      const max = Math.max(...visual.rows.map((row) => row.value));
      return (
        <figure className="m-0 rounded-xl border border-[#e5e5e4] bg-white px-4 pb-4 pt-3.5">
          <figcaption className="flex justify-between text-[0.75rem] font-medium text-[#646567]">
            <span>{visual.label}</span>
            <span>{visual.note}</span>
          </figcaption>
          <dl className="m-0 mt-1">
            {visual.rows.map((row) => (
              <div
                key={row.name}
                className="mt-2.5 grid grid-cols-[7.5rem_minmax(0,1fr)_3.25rem] items-center gap-2.5"
              >
                <dt
                  className={cn(
                    "text-[0.8125rem] font-medium",
                    row.ours ? "text-[#121212]" : "text-[#646567]",
                  )}
                >
                  {row.name}
                </dt>
                <span aria-hidden className="block h-2.5 rounded-full bg-[#f4f5f7]">
                  <span
                    className={cn(
                      "block h-2.5 rounded-full",
                      row.ours
                        ? "bg-[#121212]"
                        : row.value === max
                          ? "bg-[#909193]"
                          : "bg-[#d4d4d3]",
                    )}
                    style={{ width: `${(row.value / max) * 100}%` }}
                  />
                </span>
                <dd
                  className={cn(
                    "m-0 text-right studio-mono text-[0.8125rem] font-medium",
                    row.ours ? "text-[#121212]" : "text-[#646567]",
                  )}
                >
                  {row.value.toLocaleString("en-GB")}
                </dd>
              </div>
            ))}
          </dl>
        </figure>
      );
    }
    case "command":
      return (
        <div className="flex flex-col gap-4 rounded-xl border border-[#e5e5e4] bg-white p-4">
          <div className="rounded-lg border border-[#e5e5e4] bg-[#f9f9fa] px-4 py-3 studio-mono text-[0.875rem] font-medium text-[#121212]">
            <span aria-hidden className="text-[#909193]">
              ${" "}
            </span>
            {visual.command}
          </div>
          <ul className="flex flex-wrap items-center gap-1.5">
            {visual.databases.map((db) => (
              <li key={db.name} className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "flex h-7 items-center rounded-lg border border-[#e5e5e4] bg-white px-2.5 text-[0.8125rem] font-medium",
                    db.production ? "text-[#121212]" : "text-[#646567]",
                  )}
                >
                  {db.name}
                </span>
                {db.production ? (
                  <span className="mr-1.5 text-[0.6875rem] font-medium text-[#007f8d]">
                    Production
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="m-0 text-[0.75rem] leading-snug text-[#646567]">{visual.note}</p>
        </div>
      );
  }
}

function Tile({ tile, index }: { tile: OrmFeatureTile; index: number }) {
  const Icon = ICONS[tile.id];
  return (
    <li className="group/tile flex flex-col rounded-2xl border border-[#e5e5e4] bg-white p-3">
      {/* From two columns up, every panel is the same height and centres
          its visual, so the titles of a row line up. In one column the panel
          takes the height its visual needs. */}
      <div className="relative isolate flex flex-col justify-center overflow-hidden rounded-xl bg-[#f4f5f7] p-4 sm:p-5 md:h-[16.75rem]">
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 -z-10 bg-cover opacity-0 transition-opacity duration-500 ease-out [filter:saturate(1.45)_contrast(1.04)] group-hover/tile:opacity-100 motion-reduce:transition-none",
            PHOTOS[index % PHOTOS.length],
          )}
        />
        <Visual visual={tile.visual} />
      </div>
      <div className="flex grow flex-col px-4 pb-4 pt-5">
        <h3 className="flex items-center gap-2.5 text-[1.1875rem] leading-[1.3]">
          <Icon aria-hidden className="size-[1.125rem] shrink-0" strokeWidth={1.75} />
          {tile.title}
        </h3>
        <p className="mt-2.5 text-pretty text-[0.9375rem] leading-[1.55] text-muted-foreground">
          {tile.description}
        </p>
        <ul className="mt-2">
          {tile.points.map((point) => (
            <li
              key={point}
              className="mt-1.5 flex gap-2.5 text-[0.875rem] leading-[1.5] text-[#121212]"
            >
              <Check
                aria-hidden
                className="mt-[0.1875rem] size-[0.9375rem] shrink-0 text-[#007f8d]"
                strokeWidth={2}
              />
              {point}
            </li>
          ))}
        </ul>
        {tile.link ? (
          <Link
            href={tile.link.href}
            className="group/more mt-auto inline-flex items-center self-start pt-4 gap-1.5 text-[0.875rem] font-medium text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#007f8d]"
          >
            {tile.link.label}
            <ArrowRight
              aria-hidden
              className="size-3.5 transition-transform group-hover/more:translate-x-0.5"
              strokeWidth={1.75}
            />
          </Link>
        ) : null}
      </div>
    </li>
  );
}

export function OrmFeatures({
  headline,
  bridge,
  link,
  tiles,
}: {
  headline: string;
  bridge: string;
  link: { label: string; href: string };
  tiles: OrmFeatureTile[];
}) {
  return (
    <section
      aria-labelledby="orm-features-heading"
      // A full-width hairline between the walkthrough and this section, ruled
      // like the logo band above them (2026-12-21).
      className="border-t border-black/[0.08] bg-white px-4 py-24 sm:px-8 sm:py-32"
    >
      <div className="mx-auto max-w-site">
        <h2
          id="orm-features-heading"
          className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
        >
          {headline}
        </h2>
        <p className="mt-5 max-w-[50rem] text-pretty text-lg leading-relaxed text-muted-foreground">
          {bridge}
        </p>
        <ul className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {tiles.map((tile, i) => (
            <Tile key={tile.id} tile={tile} index={i} />
          ))}
        </ul>
        <Link
          href={link.href}
          className="group/link mt-10 inline-flex items-center gap-1.5 text-[0.9375rem] font-medium text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#007f8d]"
        >
          {link.label}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform group-hover/link:translate-x-0.5"
            strokeWidth={1.75}
          />
        </Link>
      </div>
    </section>
  );
}
