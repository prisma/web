"use client";

// Prisma Studio, rebuilt in HTML to match the page's own Studio captures
// (public/illustrations/studio): the same 1002x606 panel, 53px toolbar, 40px
// header and 39px rows in monospace, fixed 200px columns that run off the
// panel's edge, Studio's lucide icons and the same sample data (no pagination
// footer: the page crops each grid at the bottom). Each scene is drawn at that
// native size and scaled to its frame by <StudioFrame>, so its proportions
// always match the real UI.
// Decorative: frames are aria-hidden and the page supplies the alt text.

import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Code,
  Columns3Cog,
  Database,
  FileCode2,
  Filter,
  History,
  Info,
  Key,
  KeyRound,
  Maximize2,
  Minus,
  PanelLeftOpen,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  Search,
  SquareArrowOutUpRight,
  SquareTerminal,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const PANEL_W = 1002;
export const PANEL_H = 606;

const INK = "text-foreground";
const MUTED = "text-[#7a7b7d] dark:text-muted-foreground";
const LINE = "border-[#e7e7e8] dark:border-border";
const ICON = { size: 16, strokeWidth: 1.6 } as const;
const SMALL_ICON = { size: 13, strokeWidth: 1.6 } as const;

/* ------------------------------------------------------------------ frame */

/**
 * Scales a scene drawn at PANEL_W wide to the frame's width. The frame sets
 * its own height (aspect or fixed); the scene fills it, clipped at the bottom.
 */
export function StudioFrame({
  children,
  className,
  canvas = false,
  fit = false,
  height: fixedHeight,
}: {
  children: React.ReactNode;
  className?: string;
  /** Studio's grey canvas around the panel, as in the hero capture. */
  canvas?: boolean;
  /** Show the whole panel, scaled to fit the frame's width and height. */
  fit?: boolean;
  /** Draw this many px of the panel's height in the frame's height, widening
   *  the panel to fill the frame's width at that scale. */
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBox({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const wide = fixedHeight !== undefined && box !== null && box.w > 0 && box.h > 0;
  const fixedScale = wide ? box.h / fixedHeight : 1;
  const design = wide ? box.w / fixedScale : canvas ? PANEL_W + 36 : PANEL_W;
  const designH = canvas ? PANEL_H + 36 : PANEL_H;
  // A hidden frame measures 0 wide: leave it unscaled.
  const scale = wide
    ? fixedScale
    : box && box.w > 0
      ? fit
        ? Math.min(box.w / design, box.h / designH)
        : box.w / design
      : 1;
  return (
    <div ref={ref} aria-hidden className={cn("relative overflow-hidden", className)}>
      <div
        className={cn("absolute left-0 top-0 origin-top-left", canvas && "bg-surface p-[18px]")}
        style={{
          width: design,
          height: fit ? designH : box ? box.h / scale : undefined,
          transform: `scale(${scale})`,
          // fit: right-aligned and vertically centred in the frame
          ...(fit && box && box.w > 0
            ? { left: box.w - design * scale, top: (box.h - designH * scale) / 2 }
            : {}),
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- primitives */

function Panel({
  children,
  className,
  fill = false,
}: {
  children: React.ReactNode;
  className?: string;
  /** Take the frame's full height instead of Studio's native 606px. */
  fill?: boolean;
}) {
  return (
    <div
      className={cn(
        "studio-panel relative flex h-full flex-col overflow-hidden rounded-[10px] border bg-card font-sans",
        LINE,
        INK,
        className,
      )}
      style={{ width: "100%", height: fill ? undefined : PANEL_H }}
    >
      {children}
    </div>
  );
}

function Toolbar({
  title,
  table = false,
  right,
  children,
}: {
  title: string;
  table?: boolean;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex h-[53px] shrink-0 items-center gap-[18px] border-b px-[18px]", LINE)}>
      <PanelLeftOpen {...ICON} className={MUTED} />
      <span className="text-[15px] font-semibold">{title}</span>
      {table ? (
        <>
          <Search {...ICON} className={INK} />
          <span className="flex items-center gap-1">
            <Filter {...ICON} />
            <ChevronDown {...SMALL_ICON} className={MUTED} />
          </span>
          <span className="flex items-center gap-1.5 text-[14px]">
            <Plus {...ICON} /> Insert row
          </span>
        </>
      ) : null}
      {children}
      <span className="ml-auto flex items-center gap-6">
        {table ? (
          <>
            <History {...ICON} />
            <Columns3Cog {...ICON} />
            <RefreshCw {...ICON} />
          </>
        ) : null}
        {right}
      </span>
    </div>
  );
}

type Col = {
  name: string;
  type?: string;
  required?: boolean;
  pk?: boolean;
  fk?: boolean;
  /** pin and sort controls at the header's right */
  controls?: boolean;
  width?: number;
};

const Badge = ({ kind }: { kind: "pk" | "fk" | "null" }) =>
  kind === "pk" ? (
    <span className="inline-flex size-[18px] items-center justify-center rounded-full bg-[#fdf3d0] text-[#b88a0b] dark:bg-prism-yellow-950 dark:text-prism-yellow-400">
      <KeyRound size={11} strokeWidth={1.8} />
    </span>
  ) : kind === "fk" ? (
    <span className="inline-flex size-[18px] items-center justify-center rounded-full bg-[#d9f6fb] text-[#0e9fb5] dark:bg-prism-cyan-950 dark:text-prism-cyan-400">
      <Key size={11} strokeWidth={1.8} />
    </span>
  ) : (
    <span className="inline-flex size-[18px] items-center justify-center rounded-full bg-[#eeeff1] text-[11px] text-[#7a7b7d] dark:bg-border dark:text-muted-foreground">
      ?
    </span>
  );

function Grid({
  cols,
  rows,
  selected,
  rowSelector = true,
}: {
  cols: Col[];
  rows: React.ReactNode[][];
  /** [row, col] of the cell with Studio's cyan focus ring */
  selected?: [number, number];
  rowSelector?: boolean;
}) {
  return (
    <table
      className="shrink-0 table-fixed border-collapse studio-mono text-[13px]"
      // A fixed table only honours its column widths with an explicit width;
      // like Studio, it runs past the panel's edge.
      style={{ width: (rowSelector ? 35 : 0) + cols.reduce((sum, c) => sum + (c.width ?? 200), 0) }}
    >
      <colgroup>
        {rowSelector ? <col style={{ width: 35 }} /> : null}
        {cols.map((c) => (
          <col key={c.name} style={{ width: c.width ?? 200 }} />
        ))}
      </colgroup>
      <thead>
        <tr className={cn("h-[40px] border-b", LINE)}>
          {rowSelector ? <th className={cn("border-r", LINE)} /> : null}
          {cols.map((c) => (
            <th
              key={c.name}
              className={cn("border-r px-2 text-left text-[12.5px] font-normal", LINE)}
            >
              <span className="flex items-center gap-1.5">
                {c.pk ? <Badge kind="pk" /> : null}
                {c.fk ? <Badge kind="fk" /> : null}
                {c.required ? (
                  <span className="text-[#e5484d] dark:text-prism-red-400">*</span>
                ) : null}
                <span className="truncate">
                  <span className="font-semibold">{c.name}</span>{" "}
                  {c.type ? <span className={MUTED}>{c.type}</span> : null}
                </span>
                {c.controls ? (
                  <span className={cn("ml-auto flex shrink-0 items-center gap-2.5", MUTED)}>
                    <Pin {...SMALL_ICON} />
                    <ArrowUp {...SMALL_ICON} />
                  </span>
                ) : null}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r} className={cn("h-[39px] border-b", LINE)}>
            {rowSelector ? <td className={cn("border-r", LINE)} /> : null}
            {row.map((cell, c) => (
              <td key={c} className={cn("relative truncate border-r px-2", LINE)}>
                {cell}
                {selected && selected[0] === r && selected[1] === c ? (
                  <span className="pointer-events-none absolute inset-0 border-2 border-[#7fdcec] dark:border-prism-cyan-500" />
                ) : null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const RelationButton = () => (
  <span className="float-right inline-flex h-[25px] w-[33px] items-center justify-center rounded-md border border-[#dcdcde] dark:border-border-strong">
    <ArrowRight size={14} strokeWidth={1.6} />
  </span>
);

const Muted = ({ children }: { children: React.ReactNode }) => (
  <span className={MUTED}>{children}</span>
);

/* ------------------------------------------------------------ the data */

const PEOPLE: [string, boolean, string, string][] = [
  ["Ava Patel", true, '[ "postgres", "kafka", "incident-response" ]', "Staff Engineer"],
  [
    "Ethan Edwards",
    false,
    '[ "support", "playbooks", "api-debugging" ]',
    "Site Reliability Engineer",
  ],
  [
    "Freya Foster",
    false,
    '[ "salesforce", "dashboards", "automation" ]',
    "Customer Success Manager",
  ],
  ["Gavin Gupta", false, '[ "sql", "postgres", "analytics" ]', "Software Engineer"],
  ["Hazel Hayes", true, '[ "react", "typescript", "design-systems" ]', "Product Manager"],
  ["Isaac Ibrahim", false, '[ "terraform", "aws", "incident-response" ]', "Data Analyst"],
  ["Juno Jensen", false, '[ "python", "dbt", "warehouse" ]', "Support Engineer"],
  ["Kai Kim", false, '[ "support", "playbooks", "api-debugging" ]', "Site Reliability Engineer"],
  ["Lena Lopez", false, '[ "salesforce", "dashboards", "automation" ]', "Customer Success Manager"],
  ["Milo Morris", false, '[ "sql", "postgres", "analytics" ]', "Software Engineer"],
  ["Nina Nakamura", false, '[ "react", "typescript", "design-systems" ]', "Product Manager"],
  ["Owen Owens", true, '[ "terraform", "aws", "incident-response" ]', "Data Analyst"],
];

// The hero needs rows down to the bottom of a tall frame: the team_members
// sample continues alphabetically, reusing the same titles and skills.
const MORE_NAMES = [
  "Priya Pillai",
  "Quinn Quade",
  "Rosa Reyes",
  "Sam Suzuki",
  "Theo Torres",
  "Uma Usman",
  "Vera Vance",
  "Will Wong",
  "Xena Xu",
  "Yara Young",
  "Zane Zhou",
  "Aria Abbott",
  "Ben Brooks",
  "Cleo Chen",
];
const HERO_PEOPLE: [string, boolean, string, string][] = [
  ...PEOPLE,
  ...MORE_NAMES.map((name, i): [string, boolean, string, string] => {
    const [, oncall, skills, title] = PEOPLE[i % PEOPLE.length]!;
    return [name, oncall, skills, title];
  }),
];

/* ------------------------------------------------------------- scenes */

/** The hero: team_members with one title cell open in Studio's cell editor. */
export function HeroScene() {
  return (
    // fill: the panel runs the frame's full height, so its rows always reach
    // the bottom, where the frame fades the last two or three of them out.
    <Panel fill>
      <Toolbar title="team_members" table />
      <Grid
        cols={[
          { name: "name", type: "text", required: true, controls: true },
          { name: "is_oncall", type: "boolean", controls: true },
          { name: "skills", type: "text[]", controls: true },
          { name: "title", type: "text", required: true },
          { name: "organization_id", type: "text", fk: true, required: true },
        ]}
        rows={HERO_PEOPLE.map(([name, oncall, skills, title]) => [
          name,
          String(oncall),
          skills,
          name === "Hazel Hayes" ? "" : title,
          name === "Ava Patel" ? "org_acme" : "org_skyline",
        ])}
      />
      {/* the cell editor over Hazel Hayes's title */}
      <div
        className={cn(
          "absolute w-[270px] rounded-[10px] border bg-popover dark:bg-muted shadow-[0_8px_24px_-8px_rgba(21,21,21,0.22)]",
          LINE,
        )}
        style={{ left: 35 + 600, top: 53 + 40 + 39 * 4 + 2 }}
      >
        <div
          className={cn(
            "flex items-center gap-1.5 border-b px-3 py-2 studio-mono text-[11.5px]",
            LINE,
            MUTED,
          )}
        >
          <Info size={12} strokeWidth={1.6} /> type: text
        </div>
        <div className={cn("border-b px-2 py-2.5 text-[14px]", LINE)}>
          <span className="bg-[#e4e5e7] dark:bg-border-strong px-0.5">Product Manager</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 text-[13px]">
          <span
            className={cn(
              "rounded border bg-[#f4f4f5] dark:bg-border px-1.5 studio-mono text-[11px]",
              LINE,
              MUTED,
            )}
          >
            Esc
          </span>
          <Muted>Cancel changes</Muted>
        </div>
      </div>
    </Panel>
  );
}

function Relations() {
  const orgs: [string, string, string][] = [
    ["Acme Labs", "enterprise", '[ "us-east-1", "eu-central-1" ]'],
    ["Atlas Robotics", "enterprise", '[ "us-east-1", "ap-northeast-1" ]'],
    ["Cinder Energy", "pro", '[ "us-central-1" ]'],
    ["Harbor Logistics", "enterprise", '[ "eu-central-1", "eu-west-1" ]'],
    ["Lighthouse Health", "enterprise", '[ "eu-west-1" ]'],
    ["Maple Commerce", "free", '[ "ca-central-1", "us-east-1" ]'],
    ["Northwind Retail", "pro", '[ "us-west-2" ]'],
    ["Orbit Travel", "pro", '[ "ap-southeast-1", "us-west-2" ]'],
    ["Pine Education", "free", '[ "us-east-2" ]'],
    ["Skyline Freight", "pro", '[ "us-east-1", "us-west-2" ]'],
    ["Summit Media", "pro", '[ "eu-west-1", "us-east-1" ]'],
    ["Willow Bio", "enterprise", '[ "eu-north-1", "eu-central-1" ]'],
    ["Zephyr Studios", "free", '[ "eu-west-2" ]'],
    ["Zinc Payments", "pro", '[ "us-east-1", "eu-west-1" ]'],
  ];
  return (
    <Panel>
      <Toolbar title="organizations" table />
      <Grid
        cols={[
          { name: "name", type: "text", required: true, controls: true },
          { name: "tier", type: "text", required: true, controls: true },
          { name: "regions", type: "text[]", controls: true },
          { name: "created_at", type: "timestamptz" },
          { name: "incidents" },
          { name: "projects" },
          { name: "team_members" },
        ]}
        rows={orgs.map(([n, t, r], i) => [
          n,
          t,
          r,
          `2025-${String(1 + (i % 9)).padStart(2, "0")}-${String(4 + i * 2).padStart(2, "0")} 09:${String(10 + i * 3)}:00`,
          <RelationButton key="i" />,
          <RelationButton key="p" />,
          <RelationButton key="m" />,
        ])}
      />
    </Panel>
  );
}

function Filtering() {
  const ids = [
    "usr_ava",
    ...Array.from({ length: 13 }, (_, i) => `usr_demo_${String(i + 4).padStart(3, "0")}`),
  ];
  const date = (i: number) => {
    const d = new Date(Date.UTC(2026, 9, 20 - i * 3, 12, 8, 22, 646));
    return d.toISOString();
  };
  const columns: [string, string][] = [
    ["id", "text"],
    ["is_oncall", "boolean"],
    ["joined_at", "timestamptz"],
    ["name", "text"],
    ["organization_id", "text"],
    ["profile", "jsonb"],
    ["skills", "text[]"],
    ["title", "text"],
  ];
  return (
    <Panel>
      <Toolbar title="team_members" table />
      <Grid
        selected={[0, 0]}
        cols={[
          { name: "id", type: "text", pk: true, required: true },
          { name: "is_oncall", type: "boolean" },
          { name: "joined_at", type: "timestamptz" },
          { name: "name", type: "text", required: true },
          { name: "organization_id", type: "text", fk: true, required: true },
          { name: "skills", type: "text[]" },
          { name: "title", type: "text", required: true },
        ]}
        rows={ids.map((id, i) => [
          id,
          String(HERO_PEOPLE[i]?.[1] ?? false),
          date(i),
          HERO_PEOPLE[i]?.[0] ?? "",
          i === 0 ? "org_acme" : "org_skyline",
          HERO_PEOPLE[i]?.[2] ?? "",
          HERO_PEOPLE[i]?.[3] ?? "",
        ])}
      />
      {/* the filter menu, open under the filter button */}
      <div
        className={cn(
          "absolute w-[318px] rounded-[10px] border bg-popover dark:bg-muted shadow-[0_12px_32px_-12px_rgba(21,21,21,0.25)]",
          LINE,
        )}
        style={{ left: 211, top: 47 }}
      >
        <div
          className={cn("flex items-center gap-2.5 border-b px-4 py-3 text-[14px]", LINE, MUTED)}
        >
          <Search size={15} strokeWidth={1.6} /> Select column to filter…
        </div>
        <div className="flex items-center gap-3 px-4 pb-1 pt-3 text-[14px]">
          <Code size={15} strokeWidth={1.6} />
          <span className="font-medium">SQL WHERE clause</span>
          <span className={cn("ml-auto text-[13px]", MUTED)}>Raw SQL</span>
        </div>
        <ul className="px-4 pb-2">
          {columns.map(([n, t]) => (
            <li key={n} className="flex h-[28px] items-center gap-3 studio-mono text-[13px]">
              <Database size={14} strokeWidth={1.6} className={MUTED} />
              <span>{n}</span>
              <span className={cn("ml-auto font-sans", MUTED)}>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

type Field = { n: string; t: string; pk?: boolean; fk?: boolean; nul?: boolean };

function ModelCard({
  title,
  fields,
  x,
  y,
  w = 168,
  open = true,
  className,
}: {
  title: string;
  fields: Field[];
  x: number;
  y: number;
  w?: number;
  open?: boolean;
  /** Extra classes on the card itself, e.g. a selection ring. */
  className?: string;
}) {
  return (
    <div
      className={cn(
        "absolute rounded-[8px] border bg-card dark:bg-muted shadow-[0_1px_2px_rgba(21,21,21,0.05)]",
        LINE,
        className,
      )}
      style={{ left: x, top: y, width: w }}
    >
      <div
        className={cn(
          "flex h-[31px] items-center justify-between border-b px-2.5 text-[12px] font-semibold",
          LINE,
        )}
      >
        {title}
        {open ? <SquareArrowOutUpRight size={12} strokeWidth={1.6} className={MUTED} /> : null}
      </div>
      <ul className="py-1">
        {fields.map((f) => (
          <li key={f.n} className="flex h-[19px] items-center gap-1 px-2.5 text-[10px]">
            <span className="flex w-[34px] items-center gap-0.5">
              {f.pk ? <Badge kind="pk" /> : null}
              {f.fk ? <Badge kind="fk" /> : null}
              {f.nul ? <Badge kind="null" /> : null}
            </span>
            <span className="flex-1 truncate">{f.n}</span>
            <span className={cn("studio-mono text-[9px]", MUTED)}>{f.t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const DOTS = {
  backgroundImage:
    "radial-gradient(color-mix(in srgb, var(--contrast) 16%, transparent) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
};

function Visualizer() {
  return (
    <Panel>
      <Toolbar title="Visualizer">
        <span className={cn("h-5 border-l", LINE)} />
        <span className="flex items-center gap-2 text-[14px] text-[#5b5c5e] dark:text-muted-foreground">
          <Badge kind="pk" /> Primary key
        </span>
        <span className="flex items-center gap-2 text-[14px] text-[#5b5c5e] dark:text-muted-foreground">
          <Badge kind="fk" /> Foreign key
        </span>
        <span className="flex items-center gap-2 text-[14px] text-[#5b5c5e] dark:text-muted-foreground">
          <Badge kind="null" /> Nullable
        </span>
      </Toolbar>
      <div className="relative flex-1" style={DOTS}>
        <svg aria-hidden className="absolute inset-0" width="100%" height={560}>
          <g className="stroke-contrast/45" strokeDasharray="4 3" fill="none" strokeWidth="1">
            <path d="M 482 0 V 10" />
            <path d="M 482 210 V 259 M 202 205 V 259 M 734 0 V 259 M 202 259 H 734" />
            <path d="M 230 259 V 312 M 482 259 V 312 M 734 259 V 312" />
            <path d="M 566 120 H 1010 M 566 140 H 900 V 330 H 1010" />
          </g>
          <g className="studio-mono fill-foreground" fontSize="8">
            <text x="212" y="262">
              1:1
            </text>
            <text x="352" y="262">
              1:1
            </text>
            <text x="476" y="262">
              1:n
            </text>
            <text x="603" y="262">
              1:n
            </text>
          </g>
        </svg>
        <ModelCard
          title="task"
          x={398}
          y={10}
          fields={[
            { n: "id", t: "uuid", pk: true },
            { n: "status", t: "text" },
            { n: "priority", t: "text" },
            { n: "title", t: "text" },
            { n: "dueAt", t: "timestamptz", nul: true },
            { n: "createdAt", t: "timestamptz" },
            { n: "milestoneId", t: "uuid", fk: true, nul: true },
            { n: "projectId", t: "uuid", fk: true },
          ]}
        />
        <ModelCard
          title="tag"
          x={118}
          y={125}
          fields={[
            { n: "id", t: "uuid", pk: true },
            { n: "label", t: "text" },
          ]}
        />
        <ModelCard
          title="task_tag"
          x={146}
          y={313}
          fields={[
            { n: "taskId", t: "uuid", pk: true },
            { n: "tagId", t: "uuid", pk: true },
          ]}
        />
        <ModelCard
          title="attachment"
          x={398}
          y={313}
          fields={[
            { n: "id", t: "uuid", pk: true },
            { n: "sizeBytes", t: "bigint" },
            { n: "mimeType", t: "text" },
            { n: "fileName", t: "text" },
            { n: "uploadedAt", t: "timestamptz" },
            { n: "taskId", t: "uuid", fk: true },
          ]}
        />
        <ModelCard
          title="comment"
          x={650}
          y={313}
          fields={[
            { n: "id", t: "uuid", pk: true },
            { n: "body", t: "text" },
            { n: "createdAt", t: "timestamptz" },
            { n: "taskId", t: "uuid", fk: true },
            { n: "authorId", t: "uuid", fk: true },
          ]}
        />
        <ModelCard
          title="project"
          x={1010}
          y={60}
          fields={[
            { n: "id", t: "uuid", pk: true },
            { n: "name", t: "text" },
            { n: "slug", t: "text" },
            { n: "archivedAt", t: "timestamptz", nul: true },
            { n: "organizationId", t: "uuid", fk: true },
          ]}
        />
        <ModelCard
          title="milestone"
          x={1010}
          y={300}
          fields={[
            { n: "id", t: "uuid", pk: true },
            { n: "title", t: "text" },
            { n: "dueAt", t: "timestamptz", nul: true },
            { n: "projectId", t: "uuid", fk: true },
          ]}
        />
        <div
          className={cn(
            "absolute bottom-4 left-4 flex items-center gap-4 rounded-[8px] border bg-card dark:bg-muted px-3 py-2 text-[13px]",
            LINE,
          )}
        >
          <Minus size={14} strokeWidth={1.6} />
          <span>60%</span>
          <Plus size={14} strokeWidth={1.6} />
          <span className={cn("h-4 border-l", LINE)} />
          <Maximize2 size={13} strokeWidth={1.6} />
        </div>
      </div>
    </Panel>
  );
}

function Sql() {
  return (
    <Panel>
      <Toolbar
        title="SQL"
        right={
          <span className="flex items-center gap-2 rounded-[7px] bg-foreground px-3.5 py-2 text-[13px] text-background">
            <Play size={14} strokeWidth={1.6} /> Run SQL
          </span>
        }
      />
      <div className={cn("h-[156px] shrink-0 border-b pt-3 studio-mono text-[14px]", LINE)}>
        <div className="flex h-[22px] items-center">
          <span className={cn("w-[52px] pl-[22px]", MUTED)}>1</span>
          <span className="flex-1 bg-[#f5f5f6] dark:bg-muted py-0.5 pl-2">
            <b>select</b> <b>name</b>, title, skills, is_oncall, organization_id <b>from</b>{" "}
            team_members <b>limit</b> 12
          </span>
        </div>
      </div>
      <Grid
        cols={[
          { name: "name", type: "text", width: 260 },
          { name: "title", type: "text", width: 300 },
          { name: "skills", type: "array", width: 320 },
          { name: "is_oncall", type: "boolean", width: 220 },
          { name: "organization_id", type: "text", width: 300 },
        ]}
        rowSelector
        rows={PEOPLE.slice(0, 10).map(([n, oncall, s, t], i) => [
          i === 1 ? "Liam Chen" : i === 2 ? "Maya Rodriguez" : n,
          i === 1 ? "Data Engineer" : i === 2 ? "Platform Engineer" : t,
          i === 1
            ? '[ "dbt", "airflow", "sql" ]'
            : i === 2
              ? '[ "terraform", "postgres", "redis" ]'
              : s,
          String(oncall),
          i % 4 === 0 ? "org_acme" : "org_skyline",
        ])}
      />
    </Panel>
  );
}

// Five minutes of steady traffic for the Queries chart: queries per second
// as a line, and each query's latency as a dot. Deterministic, so the server
// and browser draw the same picture.
const QPS = Array.from({ length: 61 }, (_, i) => {
  const wave = Math.sin(i / 4) * 9 + Math.sin(i / 1.7) * 5 + Math.cos(i / 9) * 7;
  return Math.max(6, Math.min(96, 52 + wave + ((i * 37) % 11) - 5 + (i > 44 ? 14 : 0)));
});
const LATENCY_DOTS = Array.from({ length: 140 }, (_, i) => {
  const x = ((i * 61) % 997) / 9.97;
  const spike = i % 23 === 0 ? 40 : 0;
  const y = 70 + ((i * 29) % 17) - spike - (i % 7 === 0 ? 14 : 0);
  return [x, y] as const;
});

function Queries() {
  return (
    <Panel>
      <Toolbar
        title="Queries"
        right={
          <span
            className={cn(
              "flex items-center gap-2 rounded-[7px] border px-3.5 py-2 text-[13px]",
              LINE,
            )}
          >
            <Pause size={14} strokeWidth={1.6} /> Pause
          </span>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col px-4 pt-4 text-[13px]">
        <p className={MUTED}>
          Monitor database activity and identify and fix poorly-performing queries in your
          application.{" "}
          <span className={cn("underline underline-offset-2", INK)}>
            Find out how to see your Prisma ORM calls.
          </span>
        </p>
        <div className={cn("mt-3 rounded-[10px] border px-4 pb-3 pt-3", LINE)}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#1ac6e0]" />
                <Muted>Queries/s</Muted> 142/s
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#f2c11b]" />
                <Muted>Avg latency</Muted> 6ms
              </span>
            </span>
            <span className="flex rounded-[7px] bg-[#f4f4f5] dark:bg-muted p-0.5 text-[12px]">
              {["1m", "5m", "15m", "1h"].map((t) => (
                <span
                  key={t}
                  className={cn(
                    "rounded-[5px] px-2.5 py-1",
                    t === "5m" ? "bg-card dark:bg-border-strong shadow-sm" : MUTED,
                  )}
                >
                  {t}
                </span>
              ))}
            </span>
          </div>
          <div className={cn("relative mx-6 mt-3 h-[84.5px] border-b border-l", LINE)}>
            {[25, 50, 75].map((y) => (
              <div
                key={y}
                className={cn("absolute inset-x-0 border-t", LINE)}
                style={{ top: `${y}%` }}
              />
            ))}
            {[25, 50, 75].map((x) => (
              <div
                key={x}
                className={cn("absolute inset-y-0 border-l", LINE)}
                style={{ left: `${x}%` }}
              />
            ))}
            {LATENCY_DOTS.map(([x, y], i) => (
              <span
                key={i}
                className="absolute size-[4px] rounded-full bg-[#f2c11b]"
                style={{ left: `${x}%`, top: `${y}%` }}
              />
            ))}
            <svg
              aria-hidden
              className="absolute inset-0 size-full overflow-visible"
              viewBox="0 0 600 100"
              preserveAspectRatio="none"
            >
              <polyline
                points={QPS.map((v, i) => `${i * 10},${100 - v}`).join(" ")}
                fill="none"
                stroke="#1ac6e0"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          <div className={cn("mx-2 mt-1.5 flex justify-between font-sans text-[11px]", MUTED)}>
            {["-5m", "-4m", "-3m", "-2m", "-1m", "now"].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-3">
          <Muted>Table</Muted>
          <span
            className={cn(
              "flex w-[110px] items-center justify-between rounded-[7px] border px-3 py-1.5",
              LINE,
            )}
          >
            All <ChevronDown size={14} strokeWidth={1.6} className={MUTED} />
          </span>
          <Muted>Sort</Muted>
          <span
            className={cn(
              "flex w-[210px] items-center justify-between gap-2 whitespace-nowrap rounded-[7px] border px-3 py-1.5",
              LINE,
            )}
          >
            <span className="truncate">Rows returned high to low</span>
            <ChevronDown size={14} strokeWidth={1.6} className={cn("shrink-0", MUTED)} />
          </span>
        </div>
        {/* The query list runs off the panel's bottom, like Studio's grids. */}
        <div
          className={cn(
            "mt-3 min-h-0 flex-1 overflow-hidden rounded-t-[10px] border border-b-0",
            LINE,
          )}
        >
          <div
            className={cn(
              "grid h-[36px] grid-cols-[96px_1fr_92px_118px_102px] items-center border-b px-3 studio-mono text-[11px] tracking-[0.12em]",
              LINE,
              MUTED,
            )}
          >
            <span>LATENCY</span>
            <span>QUERY</span>
            <span className="text-right">EXECUTIONS</span>
            <span className={cn("text-right", INK)}>ROWS RETURNED</span>
            <span className="text-right">LAST SEEN</span>
          </div>
          {[
            [
              "14ms",
              "select o.name, count(i.id) from organizations o left join incidents i…",
              "incidents, organizations",
              "3,412",
              "40,944",
              "23:58:23",
            ],
            [
              "6ms",
              'select "id", "name", "title" from "team_members" where "organization_id" = $1…',
              "public.team_members",
              "18,907",
              "22,688",
              "23:58:22",
            ],
            [
              "9ms",
              'with "__ps_agg__" as (select cast(coalesce(count(*), 0) as text) as "…',
              "public.team_members",
              "6,201",
              "6,201",
              "23:58:21",
            ],
            [
              "3ms",
              'update "incidents" set "status" = $1, "resolved_at" = $2 where "id" = $3',
              "public.incidents",
              "1,128",
              "1,128",
              "23:58:19",
            ],
            [
              "8ms",
              "select name, title from team_members where is_oncall = true",
              "team_members",
              "512",
              "1,036",
              "23:58:17",
            ],
          ].map(([lat, q, t, ex, rows, seen]) => (
            <div
              key={q}
              className={cn(
                "grid h-[46px] grid-cols-[96px_1fr_92px_118px_102px] items-center border-b px-3 last:border-b-0",
                LINE,
              )}
            >
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-[#1ac6e0]" /> {lat}
              </span>
              <span className="min-w-0">
                <span className="block truncate studio-mono text-[12.5px]">{q}</span>
                <span className={cn("text-[12px]", MUTED)}>{t}</span>
              </span>
              <span className="text-right">{ex}</span>
              <span className="text-right">{rows}</span>
              <span className="text-right">{seen}</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function Migrations() {
  const items: {
    n: number;
    name: string;
    time: string;
    ops: string;
    tags: string[];
    warn?: boolean;
    active?: boolean;
  }[] = [
    {
      n: 20,
      name: "Retire Activity Log",
      time: "3 Jul, 00:37:54",
      ops: "1 op",
      tags: ["-1 model", "-1 index"],
      warn: true,
    },
    {
      n: 19,
      name: "User Presence",
      time: "3 Jul, 00:37:51",
      ops: "3 ops",
      tags: ["-3 models", "+1 field", "+2 indexes"],
    },
    {
      n: 18,
      name: "Hot Path Indexes",
      time: "3 Jul, 00:37:47",
      ops: "1 op",
      tags: ["-2 models", "+2 indexes"],
    },
    {
      n: 17,
      name: "Add Milestones",
      time: "3 Jul, 00:37:43",
      ops: "6 ops",
      tags: ["+1 model", "-1 model", "+1 field"],
    },
    {
      n: 16,
      name: "Project Settings",
      time: "3 Jul, 00:37:39",
      ops: "2 ops",
      tags: ["-2 models", "+2 fields"],
    },
    {
      n: 15,
      name: "Add Attachments",
      time: "3 Jul, 00:37:35",
      ops: "3 ops",
      tags: ["+1 model"],
      active: true,
    },
    { n: 14, name: "Add Activity Log", time: "3 Jul, 00:37:31", ops: "3 ops", tags: ["+1 model"] },
    {
      n: 13,
      name: "Drop Task Done Flag",
      time: "3 Jul, 00:37:27",
      ops: "1 op",
      tags: [],
      warn: true,
    },
  ];
  const tag = (t: string) =>
    t.startsWith("-") && t.includes("model") && !t.startsWith("-1 model")
      ? "bg-[#fdf3d0] text-[#9a7409] dark:bg-prism-yellow-950 dark:text-prism-yellow-400"
      : t.startsWith("-")
        ? "bg-[#fde4e4] text-[#b4232a] dark:bg-prism-red-950 dark:text-prism-red-400"
        : "bg-[#d9f6fb] text-[#0b7f91] dark:bg-prism-cyan-950 dark:text-prism-cyan-400";
  return (
    <Panel>
      <Toolbar title="Migrations">
        <span className={cn("-ml-2 text-[14px]", MUTED)}>20</span>
      </Toolbar>
      <div className="flex min-h-0 flex-1">
        <ul className={cn("w-[288px] shrink-0 border-r px-2 pt-2", LINE)}>
          {items.map((m) => (
            <li
              key={m.n}
              className={cn(
                "rounded-[8px] px-3 py-2",
                m.active &&
                  "border border-[#e2e2e4] bg-[#f4f4f5] dark:border-border-strong dark:bg-muted",
              )}
            >
              <div className="flex items-center gap-2.5 text-[15px]">
                <span className={cn("w-7 text-[13px]", MUTED)}>#{m.n}</span>
                <span className="font-medium">{m.name}</span>
                {m.warn ? (
                  <TriangleAlert size={14} strokeWidth={1.6} className={cn("ml-auto", MUTED)} />
                ) : null}
              </div>
              <div className={cn("ml-[38px] mt-0.5 text-[12px]", MUTED)}>
                {m.time} <span className="ml-1">{m.ops}</span>
              </div>
              {m.tags.length ? (
                <div className="ml-[38px] mt-1 flex flex-wrap gap-1">
                  {m.tags.map((t) => (
                    <span
                      key={t}
                      className={cn("rounded-[5px] px-1.5 studio-mono text-[11px]", tag(t))}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className={cn("flex h-[46px] items-center gap-3 border-b px-4", LINE)}>
            <span className="text-[15px] font-semibold">Add Attachments</span>
            <span className={cn("flex items-center gap-1.5 studio-mono text-[12px]", MUTED)}>
              d926ffc <ArrowRight size={12} strokeWidth={1.6} /> 3527520
            </span>
            <span className="rounded-full bg-[#d9f6fb] px-2 studio-mono text-[11px] text-[#0b7f91] dark:bg-prism-cyan-950 dark:text-prism-cyan-400">
              +1 model
            </span>
            <span className="ml-auto flex items-center gap-2 text-[13px]">
              <span className="relative h-[18px] w-[34px] rounded-full bg-[#e5e5e7] dark:bg-border-strong">
                <span className="absolute left-0.5 top-0.5 size-[14px] rounded-full bg-white shadow-sm dark:bg-muted-foreground" />
              </span>
              <Muted>All models</Muted>
              <span
                className={cn(
                  "ml-2 flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1",
                  LINE,
                )}
              >
                <SquareTerminal size={14} strokeWidth={1.6} /> SQL
              </span>
              <span
                className={cn("flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1", LINE)}
              >
                <FileCode2 size={14} strokeWidth={1.6} /> Schema
              </span>
            </span>
          </div>
          <div className="relative flex-1" style={DOTS}>
            <svg aria-hidden className="absolute inset-0" width={714} height={510}>
              <g className="stroke-contrast/40" strokeDasharray="4 3" fill="none">
                <path d="M 212 70 C 260 90, 250 200, 282 222" />
                <path d="M 212 230 C 240 230, 250 222, 282 222" />
                <path d="M 432 222 C 470 226, 470 232, 502 232" />
              </g>
              <path
                d="M 212 400 C 260 380, 240 260, 282 226"
                stroke="#1ac6e0"
                strokeDasharray="4 3"
                fill="none"
              />
            </svg>
            <ModelCard
              title="Project"
              x={60}
              y={8}
              w={150}
              open={false}
              fields={[
                { n: "id", t: "uuid", fk: true },
                { n: "createdAt", t: "timestamptz" },
                { n: "deletedAt", t: "timestamptz?" },
                { n: "name", t: "text" },
                { n: "ownerId", t: "uuid" },
              ]}
            />
            <ModelCard
              title="Comment"
              x={60}
              y={183}
              w={150}
              open={false}
              fields={[
                { n: "id", t: "uuid", fk: true },
                { n: "authorId", t: "uuid" },
                { n: "body", t: "text" },
                { n: "taskId", t: "uuid" },
              ]}
            />
            <ModelCard
              title="Task"
              x={282}
              y={160}
              w={150}
              open={false}
              fields={[
                { n: "id", t: "uuid", fk: true },
                { n: "dueAt", t: "timestamptz?" },
                { n: "priority", t: "Priority" },
                { n: "projectId", t: "uuid" },
                { n: "status", t: "TaskStatus" },
                { n: "title", t: "text" },
              ]}
            />
            <ModelCard
              title="TaskTag"
              x={502}
              y={206}
              w={150}
              open={false}
              fields={[
                { n: "tagId", t: "uuid", fk: true },
                { n: "taskId", t: "uuid", fk: true },
              ]}
            />
            {/* The selected model: the ring sits on the card itself, so it
                encloses the whole card. */}
            <ModelCard
              title="Attachment"
              x={60}
              y={342}
              w={150}
              open={false}
              className="ring-2 ring-[#7fdcec] dark:ring-prism-cyan-500"
              fields={[
                { n: "id", t: "uuid", fk: true },
                { n: "fileName", t: "text" },
                { n: "mimeType", t: "text" },
                { n: "sizeBytes", t: "int8" },
                { n: "taskId", t: "uuid" },
                { n: "uploadedAt", t: "timestamptz" },
              ]}
            />
            <div
              className={cn(
                "absolute bottom-4 left-4 flex items-center gap-4 rounded-[8px] border bg-card dark:bg-muted px-3 py-2 text-[13px]",
                LINE,
              )}
            >
              <Minus size={14} strokeWidth={1.6} />
              <span>58%</span>
              <Plus size={14} strokeWidth={1.6} />
              <span className={cn("h-4 border-l", LINE)} />
              <Maximize2 size={13} strokeWidth={1.6} />
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

export const TOUR_SCENES = {
  relations: Relations,
  filtering: Filtering,
  visualizer: Visualizer,
  sql: Sql,
  queries: Queries,
  migrations: Migrations,
} as const;
