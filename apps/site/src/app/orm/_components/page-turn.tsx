"use client";

import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ormHeroCode } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { cn } from "@/lib/utils";
import { SwitchControl } from "./language-switch";
import { PaperCode, TickingSql } from "./paper-code";

type Point = { x: number; y: number };

const RADIUS = 16;
const RESTING = 0;
const LIFTED = 0.045;
/** Once turned, this much of the page stays in sight at the left. */
const FURLED = 20;
const LIFTED_BACK = 0.965;
const TURNED = 1;
const TURN = { duration: 1.5, ease: [0.45, 0.05, 0.15, 1] } as const;
const LIFT = { duration: 0.5, ease: [0.22, 1, 0.36, 1] } as const;

/** The demonstration waits until the models have been read, and leaves time for the SQL. */
const SHOW_SQL_MS = 9000;
const READ_SQL_MS = 9000;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** The fold is a line. `normal` points at the part of the page that's turned over. */
function foldAt(progress: number, w: number, h: number) {
  const angle = mix(1.02, 0.03, Math.min(1, progress * 1.4));
  const normal = { x: Math.cos(angle), y: Math.sin(angle) };
  const across = w * normal.x + h * normal.y;
  const resting = Math.min(44, w * 0.12);
  const along = across - mix(resting, across - FURLED - (h * normal.y) / 2, progress);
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

type Half = { heading: string; code: ReactNode };

/** Both sides share this layout, so nothing but the code changes when the page turns. */
function Halves({ top, bottom, dark = false }: { top: Half; bottom: Half; dark?: boolean }) {
  const heading = cn(
    "mb-2 text-sm font-semibold leading-5",
    dark ? "text-white" : "text-prism-cyan-700",
  );
  return (
    <div className={cn("flex h-full flex-col px-6 sm:px-10", dark && "max-sm:pl-9")}>
      <div className="flex h-[21.8rem] shrink-0 flex-col pt-5 sm:h-[26.35rem] sm:pt-6">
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

/**
 * A sheet of paper with one corner turned up, over a black sheet of SQL. Click
 * the corner, and the page turns. With `demo`, it turns and comes back once, the
 * first time it's on screen, unless the visitor has used it already.
 */
export function TurningPage({
  front,
  back,
  className,
  demo = false,
  withSwitch = false,
  through = front,
  turned: wanted,
  turnLabel = "Turn the page to the SQL",
  onTurn,
}: {
  front: ReactNode;
  back: ReactNode;
  /** Sets the height. */
  className: string;
  demo?: boolean;
  withSwitch?: boolean;
  /** What shows faintly through the back of the paper. */
  through?: ReactNode;
  /** Turns the page from outside. The visitor can still turn it, so follow `onTurn`. */
  turned?: boolean;
  turnLabel?: string;
  onTurn?: (showsSql: boolean) => void;
}) {
  const still = useReducedMotion();
  const gradient = useId();
  const root = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const flatShade = useRef<SVGLinearGradientElement>(null);
  const turned = useRef<HTMLDivElement>(null);
  const turnedShade = useRef<SVGLinearGradientElement>(null);
  const sql = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLButtonElement>(null);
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
    turned.current.style.visibility = "visible";
    turned.current.style.transform = `matrix(${1 - 2 * x * x}, ${-2 * x * y}, ${-2 * x * y}, ${1 - 2 * y * y}, ${2 * along * x}, ${2 * along * y})`;
    const from = { x: x * along, y: y * along };
    const place = (shade: SVGLinearGradientElement | null, reach: number) => {
      shade?.setAttribute("x1", String(from.x));
      shade?.setAttribute("y1", String(from.y));
      shade?.setAttribute("x2", String(from.x + x * reach));
      shade?.setAttribute("y2", String(from.y + y * reach));
    };
    place(flatShade.current, -mix(32, 70, Math.min(1, value * 4)));
    place(
      turnedShade.current,
      value > 0.8 ? mix(260, 44, (value - 0.8) / 0.2) : mix(52, 260, Math.min(1, value * 4)),
    );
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
    if (!box || !demo) return;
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
        setTimeout(() => !used.current && turn(true), SHOW_SQL_MS),
        setTimeout(() => !used.current && turn(false), SHOW_SQL_MS + READ_SQL_MS),
      ];
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, [turn, demo]);

  const asked = useRef(wanted);
  useEffect(() => {
    if (wanted === undefined || wanted === asked.current) return;
    asked.current = wanted;
    if (flat.current?.contains(document.activeElement)) {
      corner.current?.focus({ preventScroll: true });
    }
    turn(wanted);
  }, [turn, wanted]);

  const choose = (toSql: boolean) => {
    asked.current = toSql;
    used.current = true;
    turn(toSql);
    onTurn?.(toSql);
  };
  /** Once the visitor reads the SQL, the demonstration doesn't turn the page back. */
  const keep = () => {
    used.current = true;
  };
  const lift = (up: boolean) => {
    if (still) return;
    const now = progress.get();
    if (showsSql) {
      if (now >= LIFTED_BACK - 0.01) animate(progress, up ? LIFTED_BACK : TURNED, LIFT);
      return;
    }
    if (now > LIFTED + 0.01) return;
    animate(progress, up ? LIFTED : RESTING, LIFT);
  };

  return (
    <div>
      {withSwitch ? (
        <SwitchControl
          language={showsSql ? "database" : "app"}
          onChange={(language) => choose(language === "database")}
        />
      ) : null}
      <div
        ref={root}
        className={cn(
          "relative rounded-2xl shadow-[0_40px_80px_-32px_rgba(0,0,0,0.45)]",
          className,
        )}
      >
        <div className="absolute inset-px overflow-hidden rounded-[15px] bg-[#121212]">
          <div
            ref={sql}
            inert={!showsSql}
            onWheel={keep}
            onPointerDown={keep}
            onKeyDown={keep}
            className="absolute -inset-px"
          >
            {back}
          </div>
        </div>
        <div
          className={cn(
            "absolute inset-0 overflow-hidden rounded-2xl",
            showsSql && "pointer-events-none",
          )}
        >
          <div className="absolute inset-0 [filter:drop-shadow(0_6px_14px_rgba(0,0,0,0.55))]">
            <div ref={flat} inert={showsSql} className="absolute inset-0 bg-white">
              {front}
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
            {/* Hidden until it's folded, so that the page can be read before any script runs. */}
            <div ref={turned} className="invisible absolute inset-0 origin-top-left bg-white">
              <div className="absolute inset-0 opacity-[0.07] blur-[0.6px]">{through}</div>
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
          ref={corner}
          type="button"
          aria-label={showsSql ? "Turn the page back" : turnLabel}
          onClick={() => choose(!showsSql)}
          onPointerEnter={() => lift(true)}
          onPointerLeave={() => lift(false)}
          className={cn(
            "absolute cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-prism-cyan-500",
            showsSql ? "inset-y-0 left-0 w-12" : "bottom-0 right-0 h-24 w-32",
          )}
        />
      </div>
    </div>
  );
}

/** Small enough for the longest line, on laptops where the sheet is narrow. */
const FIT = "xl:text-[0.8125rem] min-[89rem]:text-[0.9375rem]";

/** The hero: your models and a query, over the migration and the SQL you'd have to write. */
export function PageTurn() {
  const { headings, models, query, migration, statement } = ormHeroCode;
  return (
    <TurningPage
      demo
      withSwitch
      className="h-[31.5rem] sm:h-[37.75rem]"
      front={
        <Halves
          top={{
            heading: headings.models,
            code: <PaperCode code={models} kind="prisma" className={FIT} />,
          }}
          bottom={{
            heading: headings.query,
            code: <PaperCode code={query} kind="ts" className={FIT} />,
          }}
        />
      }
      back={
        <Halves
          dark
          top={{ heading: headings.migration, code: <TickingSql code={migration} /> }}
          bottom={{ heading: headings.statement, code: <TickingSql code={statement} /> }}
        />
      }
    />
  );
}
