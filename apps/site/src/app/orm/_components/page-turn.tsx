"use client";

import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ormHeroCode } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { CodeLine } from "./code";
import { SwitchControl } from "./language-switch";

type Point = { x: number; y: number };

const RADIUS = 16;
const RESTING = 0;
const LIFTED = 0.045;
const TURNED = 1;
const TURN = { duration: 1.5, ease: [0.45, 0.05, 0.15, 1] } as const;
const LIFT = { duration: 0.5, ease: [0.22, 1, 0.36, 1] } as const;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** The fold is a line. `normal` points at the part of the page that's turned over. */
function foldAt(progress: number, w: number, h: number) {
  const angle = mix(1.02, 0.16, Math.min(1, progress * 1.4));
  const normal = { x: Math.cos(angle), y: Math.sin(angle) };
  const across = w * normal.x + h * normal.y;
  const resting = Math.min(44, w * 0.12);
  const along = across - mix(resting, across + 60, progress);
  return { normal, along, bow: mix(4, 46, Math.sin(Math.PI * progress)) };
}

/**
 * The outline of one side of the fold. The fold itself bows, as bent paper
 * does, and the page's own corners stay round.
 */
function outline(
  w: number,
  h: number,
  { normal, along, bow }: ReturnType<typeof foldAt>,
  part: "flat" | "turned",
) {
  const depth = ({ x, y }: Point) => x * normal.x + y * normal.y - along;
  const kept = (point: Point) => (part === "flat" ? depth(point) <= 0 : depth(point) >= 0);
  const corners: Point[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const points: (Point & { onFold: boolean })[] = [];
  corners.forEach((from, index) => {
    const to = corners[(index + 1) % corners.length];
    if (kept(from)) points.push({ ...from, onFold: false });
    if (kept(from) !== kept(to)) {
      const t = depth(from) / (depth(from) - depth(to));
      points.push({ x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), onFold: true });
    }
  });
  if (points.length < 3) return "M0 0Z";

  const bulge = part === "flat" ? bow : -bow;
  const bendTo = (from: Point, to: Point) =>
    `Q${(from.x + to.x) / 2 + normal.x * bulge} ${(from.y + to.y) / 2 + normal.y * bulge} ${to.x} ${to.y}`;
  let path = "";
  points.forEach((point, index) => {
    const before = points[(index + points.length - 1) % points.length];
    const after = points[(index + 1) % points.length];
    const command = index === 0 ? "M" : "L";
    if (point.onFold) {
      path +=
        before.onFold && index > 0 ? bendTo(before, point) : `${command}${point.x} ${point.y}`;
      return;
    }
    const towards = (other: Point) => {
      const length = Math.hypot(other.x - point.x, other.y - point.y) || 1;
      const step = Math.min(RADIUS, length / 2) / length;
      return `${mix(point.x, other.x, step)} ${mix(point.y, other.y, step)}`;
    };
    path += `${command}${towards(before)}A${RADIUS} ${RADIUS} 0 0 1 ${towards(after)}`;
  });
  const [first] = points;
  const last = points[points.length - 1];
  return `${path}${first.onFold && last.onFold ? bendTo(last, first) : ""}Z`;
}

const MODEL_NAMES = new Set(
  ormHeroCode.models.split("\n").flatMap((line) => line.match(/^model (\w+)/)?.[1] ?? []),
);

function ModelLine({ line }: { line: string }) {
  const model = line.match(/^model (\w+)(.*)$/);
  if (model) {
    return (
      <>
        <span className="text-[#6b6c6e]">model</span>{" "}
        <span className="font-bold text-[#121212]">{model[1]}</span>
        <span className="text-[#6b6c6e]">{model[2]}</span>
      </>
    );
  }
  const field = line.match(/^(\s+\w+\s+)(\w+)(\[\]|\?)?(.*)$/);
  if (!field) return <span className="text-[#6b6c6e]">{line}</span>;
  const [, name, type, suffix = "", attributes] = field;
  return (
    <>
      {name}
      <span
        className={
          MODEL_NAMES.has(type) ? "font-bold text-prism-red-600" : "font-medium text-prism-cyan-700"
        }
      >
        {type}
        {suffix}
      </span>
      <span className="text-[#6b6c6e]">{attributes}</span>
    </>
  );
}

const QUERY_TOKENS = /(\bawait\b|\bUser\b|'posts'|'Alice')/;
const QUERY_TONES: Record<string, string> = {
  await: "text-[#6b6c6e]",
  User: "font-bold text-[#121212]",
  "'posts'": "font-bold text-prism-red-600",
  "'Alice'": "font-medium text-prism-cyan-700",
};

function QueryLine({ line }: { line: string }) {
  return line.split(QUERY_TOKENS).map((part, index) => (
    // eslint-disable-next-line react/no-array-index-key
    <span key={index} className={QUERY_TONES[part]}>
      {part}
    </span>
  ));
}

function Lines({ code, children }: { code: string; children: (line: string) => ReactNode }) {
  return code.split("\n").map((line, index) => (
    // eslint-disable-next-line react/no-array-index-key
    <span key={index} className="block min-h-[1.7em]">
      {children(line)}
    </span>
  ));
}

const CODE = "text-[0.75rem] leading-[1.7] sm:text-[0.9375rem]";

type Half = { heading: string; code: ReactNode };

/** Both sides share this layout, so nothing but the code changes when the page turns. */
function Halves({ top, bottom, dark = false }: { top: Half; bottom: Half; dark?: boolean }) {
  const heading = cn(
    "mb-2 text-sm font-semibold leading-5",
    dark ? "text-white" : "text-prism-cyan-700",
  );
  return (
    <div className="flex h-full flex-col px-6 sm:px-10">
      <div className="flex h-[20.5rem] shrink-0 flex-col pt-5 sm:h-[24.75rem] sm:pt-6">
        <p className={heading}>{top.heading}</p>
        <div className="min-h-0 flex-1 overflow-hidden">{top.code}</div>
      </div>
      <div
        aria-hidden
        className={cn("h-px shrink-0", dark ? "bg-white/[0.2]" : "bg-black/[0.12]")}
      />
      <div className="flex min-h-0 flex-1 flex-col pt-4">
        <p className={heading}>{bottom.heading}</p>
        <div className="min-h-0 flex-1 overflow-hidden">{bottom.code}</div>
      </div>
    </div>
  );
}

function AppCode() {
  const { headings } = ormHeroCode;
  const className = cn(
    CODE,
    "text-[#121212] max-sm:[mask-image:linear-gradient(to_right,#000_80%,transparent)]",
  );
  return (
    <Halves
      top={{
        heading: headings.models,
        code: (
          <pre className={className}>
            <code className="studio-mono">
              <Lines code={ormHeroCode.models}>{(line) => <ModelLine line={line} />}</Lines>
            </code>
          </pre>
        ),
      }}
      bottom={{
        heading: headings.query,
        code: (
          <pre className={className}>
            <code className="studio-mono">
              <Lines code={ormHeroCode.query}>{(line) => <QueryLine line={line} />}</Lines>
            </code>
          </pre>
        ),
      }}
    />
  );
}

function TickingSql({ code }: { code: string }) {
  return (
    <div className="h-full translate-x-[var(--shift,56%)] [mask-image:linear-gradient(transparent,#000_1rem,#000_calc(100%_-_2.25rem),transparent_calc(100%_-_0.5rem))]">
      <pre
        className={cn(CODE, "text-[#c9cacb] motion-safe:animate-[orm-tick_linear_infinite]")}
        style={{ animationDuration: `${code.split("\n").length * 1.2}s` }}
      >
        {[0, 1].map((copy) => (
          <code key={copy} aria-hidden={copy === 1} className="studio-mono block pb-[1.7em]">
            <Lines code={code}>
              {(line) => <CodeLine line={line} kind="sql" keyword="text-prism-cyan-300" />}
            </Lines>
          </code>
        ))}
      </pre>
    </div>
  );
}

/**
 * Your models and a query, on a sheet of paper. One corner is turned up, and the
 * migration and the SQL you'd have to write yourself tick past underneath. Once, on screen, the
 * page turns and comes back, unless the visitor has used it already.
 */
export function PageTurn() {
  const still = useReducedMotion();
  const gradient = useId();
  const root = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const flatShade = useRef<SVGLinearGradientElement>(null);
  const turned = useRef<HTMLDivElement>(null);
  const turnedShade = useRef<SVGLinearGradientElement>(null);
  const sql = useRef<HTMLDivElement>(null);
  const progress = useMotionValue<number>(RESTING);
  const used = useRef(false);
  const [showsSql, setShowsSql] = useState(false);

  const draw = useCallback((value: number) => {
    const box = root.current;
    if (!box || !flat.current || !turned.current || !sql.current) return;
    const { offsetWidth: w, offsetHeight: h } = box;
    const fold = foldAt(value, w, h);
    const { normal, along } = fold;
    flat.current.style.clipPath = `path("${outline(w, h, fold, "flat")}")`;
    turned.current.style.clipPath = `path("${outline(w, h, fold, "turned")}")`;
    const { x, y } = normal;
    turned.current.style.transform = `matrix(${1 - 2 * x * x}, ${-2 * x * y}, ${-2 * x * y}, ${1 - 2 * y * y}, ${2 * along * x}, ${2 * along * y})`;
    const from = { x: x * along, y: y * along };
    const place = (shade: SVGLinearGradientElement | null, reach: number) => {
      shade?.setAttribute("x1", String(from.x));
      shade?.setAttribute("y1", String(from.y));
      shade?.setAttribute("x2", String(from.x + x * reach));
      shade?.setAttribute("y2", String(from.y + y * reach));
    };
    place(flatShade.current, -mix(32, 70, Math.min(1, value * 4)));
    place(turnedShade.current, mix(52, 260, Math.min(1, value * 4)));
    sql.current.style.setProperty("--shift", `${mix(w * 0.56, 0, Math.min(1, value * 1.15))}px`);
  }, []);
  useMotionValueEvent(progress, "change", draw);

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const observer = new ResizeObserver(() => draw(progress.get()));
    observer.observe(box);
    return () => observer.disconnect();
  }, [draw, progress]);

  const turn = useCallback(
    (toSql: boolean) => {
      setShowsSql(toSql);
      animate(progress, toSql ? TURNED : RESTING, still ? { duration: 0 } : TURN);
    },
    [progress, still],
  );

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let played = false;
    const stop = observeAnimationActivity(box, (active) => {
      timers.forEach(clearTimeout);
      if (!active) {
        if (played && !used.current) turn(false);
        return;
      }
      if (played || used.current) return;
      played = true;
      timers = [
        setTimeout(() => !used.current && turn(true), 2200),
        setTimeout(() => !used.current && turn(false), 5600),
      ];
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, [turn]);

  const choose = (toSql: boolean) => {
    used.current = true;
    turn(toSql);
  };
  const lift = (up: boolean) => {
    if (showsSql || still || progress.get() > LIFTED + 0.01) return;
    animate(progress, up ? LIFTED : RESTING, LIFT);
  };

  return (
    <div>
      <SwitchControl
        language={showsSql ? "database" : "app"}
        onChange={(language) => choose(language === "database")}
      />
      <div
        ref={root}
        className="relative h-[30rem] rounded-2xl shadow-[0_40px_80px_-32px_rgba(0,0,0,0.45)] sm:h-[36.25rem]"
      >
        <div className="absolute inset-px overflow-hidden rounded-[15px] bg-[#121212]">
          <div ref={sql} inert={!showsSql} className="absolute -inset-px">
            <Halves
              dark
              top={{
                heading: ormHeroCode.headings.migration,
                code: <TickingSql code={ormHeroCode.migration} />,
              }}
              bottom={{
                heading: ormHeroCode.headings.statement,
                code: <TickingSql code={ormHeroCode.statement} />,
              }}
            />
          </div>
        </div>
        <div className="absolute inset-0 overflow-hidden rounded-2xl">
          <div className="absolute inset-0 [filter:drop-shadow(0_6px_14px_rgba(0,0,0,0.55))]">
            <div ref={flat} inert={showsSql} className="absolute inset-0 bg-white">
              <AppCode />
              <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
                <linearGradient
                  ref={flatShade}
                  id={`${gradient}-flat`}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0" stopColor="#121212" stopOpacity="0.035" />
                  <stop offset="1" stopColor="#121212" stopOpacity="0" />
                </linearGradient>
                <rect width="100%" height="100%" fill={`url(#${gradient}-flat)`} />
              </svg>
            </div>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [filter:drop-shadow(0_0_0.5px_rgba(18,18,18,0.45))_drop-shadow(-1px_-2px_5px_rgba(18,18,18,0.13))]"
          >
            <div ref={turned} className="absolute inset-0 origin-top-left bg-white">
              <div className="absolute inset-0 opacity-[0.07] blur-[0.6px]">
                <AppCode />
              </div>
              <svg className="absolute inset-0 size-full">
                <linearGradient
                  ref={turnedShade}
                  id={`${gradient}-turned`}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0" stopColor="#2b3340" stopOpacity="0.34" />
                  <stop offset="0.1" stopColor="#2b3340" stopOpacity="0.16" />
                  <stop offset="0.26" stopColor="#2b3340" stopOpacity="0.02" />
                  <stop offset="0.36" stopColor="#2b3340" stopOpacity="0" />
                  <stop offset="0.7" stopColor="#2b3340" stopOpacity="0.1" />
                  <stop offset="1" stopColor="#2b3340" stopOpacity="0.13" />
                </linearGradient>
                <rect width="100%" height="100%" fill={`url(#${gradient}-turned)`} />
              </svg>
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label={showsSql ? "Turn back to the models" : "Turn the page to the SQL"}
          onClick={() => choose(!showsSql)}
          onPointerEnter={() => lift(true)}
          onPointerLeave={() => lift(false)}
          className={cn(
            "absolute bottom-0 right-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-prism-cyan-500",
            showsSql ? "inset-0" : "h-24 w-32",
          )}
        />
      </div>
    </div>
  );
}
