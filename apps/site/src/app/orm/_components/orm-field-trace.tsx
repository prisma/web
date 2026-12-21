"use client";

// The /orm hero visual (2026-12-20): follow one field of the contract. In
// every card the lines that use the field stay at full strength and the rest
// fall back (a spotlight, in place of a boxed highlight), from where it is
// declared in contract.prisma to everywhere it lands (the emitted types, a query, the migration plan), with a line drawn
// from the declaration to each use. It replaced an editor window with four
// tabs: one picture that teaches "the whole stack reads one contract".
//
// The fields take turns every few seconds and hovering pauses them. There is
// no picker: the field names in contract.prisma are the controls (pointing at
// one follows it, clicking keeps it and stops the rotation). With reduced motion the first field stays lit and the
// lines are drawn still. Below xl the cards stack and the lines are left out;
// the spotlight carries the idea on its own. There is no caption under it: a
// sentence per field was too much explaining for a hero (2026-12-20).
//
// The code is checked against the Prisma 8 docs: `.include("posts")` and
// `.orderBy((u) => u.createdAt.desc())` are the query API, a DateTime reads as
// a JavaScript Date, and the plan lines follow `migration plan`'s own output.

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useReducedMotion } from "framer-motion";
import { FileCode2, SquareTerminal } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "kw" | "type" | "attr" | "str" | "dim" | "ok" | "txt";
// The optional third entry tags a token with the contract field it uses.
type Tok = string | [Kind, string] | [Kind, string, Field];
type Line = Tok[];
type Field = "handle" | "createdAt" | "posts";

const TOKEN: Record<Kind, string> = {
  kw: "text-prism-cyan-600",
  type: "text-prism-yellow-700",
  attr: "text-prism-red-500",
  str: "text-prism-yellow-700",
  dim: "text-[#8a8b8d]",
  ok: "text-prism-cyan-600",
  txt: "",
};

const FIELDS: Field[] = ["handle", "createdAt", "posts"];

const CONTRACT: Line[] = [
  [["dim", "// use prisma-8"]],
  [],
  [["kw", "model"], " User {"],
  ["  id        ", ["type", "Int"], "      ", ["attr", "@id"]],
  ["  ", ["txt", "handle", "handle"], "    ", ["type", "String"], "   ", ["attr", "@unique"]],
  [
    "  ",
    ["txt", "createdAt", "createdAt"],
    " ",
    ["type", "DateTime"],
    " ",
    ["attr", "@default(now())"],
  ],
  ["  ", ["txt", "posts", "posts"], "     ", ["type", "Post[]"]],
  ["}"],
];

const OUTPUTS: { name: string; tag: string; terminal?: boolean; lines: Line[] }[] = [
  {
    name: "contract.d.ts",
    tag: "Types",
    lines: [
      [["kw", "type"], " User = {"],
      ["  ", ["txt", "handle", "handle"], ": ", ["type", "string"], ";"],
      ["  ", ["txt", "createdAt", "createdAt"], ": ", ["type", "Date"], ";"],
      ["  ", ["txt", "posts", "posts"], ": ", ["type", "Post"], "[];"],
      ["}"],
    ],
  },
  {
    name: "app.ts",
    tag: "Queries",
    lines: [
      [["kw", "await"], " db.orm.public.User"],
      ["  .where({ ", ["txt", "handle", "handle"], ": ", ["str", '"ada"'], " })"],
      ["  .include(", ["str", '"posts"', "posts"], ")"],
      ["  .orderBy((u) => u.", ["txt", "createdAt", "createdAt"], ".desc())"],
      ["  .all();"],
    ],
  },
  {
    name: "terminal",
    tag: "Migrations",
    terminal: true,
    lines: [
      [["ok", "$"], " prisma migration plan"],
      [["ok", "✔"], " Planned 4 operation(s)"],
      [["dim", "├─"], ' Add column "', ["txt", "handle", "handle"], '" to "User"'],
      [["dim", "├─"], ' Add column "', ["txt", "createdAt", "createdAt"], '" to "User"'],
      [["dim", "├─"], ' Add unique constraint on "User" (', ["txt", "handle", "handle"], ")"],
      [["dim", "└─"], ' Add foreign key "', ["txt", "Post_authorId_fkey", "posts"], '"'],
    ],
  },
];

// In the contract the field names are the controls: pointing at one follows
// it, clicking keeps it. The other cards are read only.
function Code({
  lines,
  field,
  onPreview,
  onPick,
}: {
  lines: Line[];
  field: Field;
  onPreview?: (f: Field) => void;
  onPick?: (f: Field) => void;
}) {
  return (
    // The right edge fades rather than clips, for the narrowest xl widths.
    <div className="overflow-hidden py-2.5 studio-mono text-[0.6875rem] leading-[1.8] text-[#3a3b3c] [mask-image:linear-gradient(to_right,#000_calc(100%-1rem),transparent)]">
      {lines.map((line, i) => {
        // The spotlight: lines that use the field stay at full strength, the rest fall back.
        const lit = line.some((t) => typeof t !== "string" && t[2] === field);
        return (
          <div
            key={i}
            className={cn(
              "whitespace-pre px-3 transition-opacity duration-500 motion-reduce:transition-none",
              !lit && "opacity-30",
            )}
          >
            {line.length === 0
              ? " "
              : line.map((t, j) =>
                  typeof t === "string" ? (
                    t
                  ) : t[2] && onPick ? (
                    <button
                      key={j}
                      type="button"
                      data-field={t[2]}
                      aria-pressed={t[2] === field}
                      aria-label={`Follow the ${t[2]} field`}
                      onPointerEnter={() => onPreview?.(t[2] as Field)}
                      onFocus={() => onPreview?.(t[2] as Field)}
                      onClick={() => onPick(t[2] as Field)}
                      className={cn(
                        // A dotted underline says it can be clicked; hover firms it up.
                        "-mx-0.5 inline cursor-pointer rounded-[3px] px-0.5 underline decoration-dotted decoration-[#b5b6b8] underline-offset-[3px] transition-[color,background-color,text-decoration-color] duration-300 hover:bg-[#f4f5f7] hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-prism-cyan-500 motion-reduce:transition-none",
                        t[2] === field && "text-prism-cyan-700 decoration-prism-cyan-300",
                      )}
                    >
                      {t[1]}
                    </button>
                  ) : (
                    <span
                      key={j}
                      data-field={t[2]}
                      className={cn(
                        TOKEN[t[0]],
                        t[2] && "transition-colors duration-500 motion-reduce:transition-none",
                        t[2] === field && "text-prism-cyan-700",
                      )}
                    >
                      {t[1]}
                    </span>
                  ),
                )}
          </div>
        );
      })}
    </div>
  );
}

function Card({
  name,
  tag,
  terminal = false,
  contract = false,
  side,
  children,
}: {
  name: string;
  tag?: string;
  terminal?: boolean;
  contract?: boolean;
  side: "src" | "dst";
  children: ReactNode;
}) {
  const Icon = terminal ? SquareTerminal : FileCode2;
  return (
    // Flat like Studio's windows: a hairline border on white, no shadow.
    <div
      data-side={side}
      className="overflow-hidden rounded-[10px] border border-[#e7e7e8] bg-white"
    >
      <div
        className={cn(
          "flex items-center justify-between gap-2 border-b border-[#e7e7e8]",
          contract ? "h-10 px-3" : "h-8 px-3",
        )}
      >
        <span
          className={cn(
            "flex items-center gap-1.5 studio-mono text-foreground",
            contract ? "text-[0.75rem]" : "text-[0.6875rem]",
          )}
        >
          <Icon
            className={cn("size-3.5", contract ? "text-prism-cyan-600" : "text-[#8a8b8d]")}
            strokeWidth={1.75}
            aria-hidden
          />
          {name}
        </span>
        {tag ? (
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-[#8a8b8d]">
            {tag}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

const WIDE = "(min-width: 1280px)";

type Point = { x: number; y: number };

// The lines leave the contract as one short stem and split at a junction a
// little way out. Each branch sets off straight toward its card, so the three
// fan apart at once instead of running on top of each other, then curves in
// to arrive level.
// A whole number of dot spacings (5px), so the dots run on evenly past the junction.
const STEM = 15;
function branch(a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return `M${a.x} ${a.y} C ${a.x + dx * 0.35} ${a.y + dy * 0.35}, ${a.x + dx * 0.55} ${b.y}, ${b.x} ${b.y}`;
}

// The connectors (chosen 2026-12-20 from eight tried): trails of fine neutral
// dots that drift slowly from the declaration toward each use, with a small
// solid dot where a line meets a card. No light runs along them (removed
// 2026-12-20): the drift is the only motion, and it is slow.
//
// When the field changes the lines stay on screen and glide to their new
// ends: the path and the dots carry their geometry in CSS, which transitions.
// Browsers without CSS `d` (Safari) move them in one step instead. With
// reduced motion the lines jump and the dots hold still.
const DOT = "#b5b6b8";
const GLIDE = "1.2s cubic-bezier(0.4, 0, 0.2, 1)";
const TRAIL = {
  fill: "none",
  stroke: DOT,
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeDasharray: "0 5",
} as const;
const DRIFT = "motion-safe:animate-[orm-trace-dots_3.6s_linear_infinite]";

function Connectors({ origin, targets }: { origin: Point | null; targets: Point[] }) {
  const still = useReducedMotion();
  if (!origin || targets.length === 0) return null;
  const glidePath = (d: string) =>
    ({ d: `path("${d}")`, transition: still ? undefined : `d ${GLIDE}` }) as CSSProperties;
  const glideDot = (p: Point) =>
    ({
      cx: `${p.x}px`,
      cy: `${p.y}px`,
      transition: still ? undefined : `cx ${GLIDE}, cy ${GLIDE}`,
    }) as CSSProperties;
  const junction = { x: origin.x + STEM, y: origin.y };
  const stem = `M${origin.x} ${origin.y} L ${junction.x} ${junction.y}`;
  return (
    <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
      <path d={stem} {...TRAIL} className={DRIFT} style={glidePath(stem)} />
      {targets.map((t, k) => {
        const d = branch(junction, t);
        return (
          <g key={k}>
            <path d={d} {...TRAIL} className={DRIFT} style={glidePath(d)} />
            <circle cx={t.x} cy={t.y} r="2.5" fill={DOT} style={glideDot(t)} />
          </g>
        );
      })}
      <circle cx={origin.x} cy={origin.y} r="2.5" fill={DOT} style={glideDot(origin)} />
    </svg>
  );
}

export function OrmFieldTrace() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const field = FIELDS[index];

  const box = useRef<HTMLDivElement>(null);
  const [targets, setTargets] = useState<Point[]>([]);
  const [origin, setOrigin] = useState<Point | null>(null);

  // Rotate only while on screen, not hovered, not picked, and motion is fine.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (reduce || picked || hovered || !visible) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % FIELDS.length), 5000);
    return () => clearInterval(t);
  }, [reduce, picked, hovered, visible]);

  // Draw a line from the field's line in the contract to each use, measured
  // from the rendered text, so it follows the layout and the web font.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      if (!window.matchMedia(WIDE).matches) {
        setTargets([]);
        setOrigin(null);
        return;
      }
      const b = el.getBoundingClientRect();
      // On short screens the page scales the trace with CSS zoom (see
      // app/orm/page.tsx). Measured rectangles come back zoomed while the SVG
      // draws in the trace's own pixels, so divide the zoom back out: the
      // box's measured width over its layout width.
      const z = el.offsetWidth ? b.width / el.offsetWidth : 1;
      const srcCard = el.querySelector('[data-side="src"]');
      const src = srcCard?.querySelector(`[data-field="${field}"]`);
      if (!srcCard || !src) return;
      const x0 = (srcCard.getBoundingClientRect().right - b.left) / z;
      const s = src.getBoundingClientRect();
      const y0 = (s.top + s.height / 2 - b.top) / z;
      const out: Point[] = [];
      el.querySelectorAll('[data-side="dst"]').forEach((card) => {
        const t = card.querySelector(`[data-field="${field}"]`);
        if (!t) return;
        const x1 = (card.getBoundingClientRect().left - b.left) / z;
        const r = t.getBoundingClientRect();
        const y1 = (r.top + r.height / 2 - b.top) / z;
        out.push({ x: x1, y: y1 });
      });
      setOrigin({ x: x0, y: y0 });
      setTargets(out);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    void document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [field]);

  const preview = (f: Field) => setIndex(FIELDS.indexOf(f));
  const pick = (f: Field) => {
    setPicked(true);
    setIndex(FIELDS.indexOf(f));
  };

  return (
    <div
      className="w-full"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div ref={box} className="relative">
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1.15fr)] xl:items-center xl:gap-0">
          <Card name="contract.prisma" side="src" contract>
            <Code lines={CONTRACT} field={field} onPreview={preview} onPick={pick} />
          </Card>
          <span className="hidden xl:block" aria-hidden />
          <div className="flex flex-col gap-3">
            {OUTPUTS.map((o) => (
              <Card key={o.name} name={o.name} tag={o.tag} terminal={o.terminal} side="dst">
                <Code lines={o.lines} field={field} />
              </Card>
            ))}
          </div>
        </div>

        <Connectors origin={origin} targets={targets} />
      </div>

      <style>{`
@keyframes orm-trace-dots { from { stroke-dashoffset: 10 } to { stroke-dashoffset: 0 } }
`}</style>
    </div>
  );
}
