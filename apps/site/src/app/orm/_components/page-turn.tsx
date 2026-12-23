"use client";

import { animate, useMotionValue, useMotionValueEvent } from "framer-motion";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ormHeroCode } from "@/components/product/content/orm";
import { observeAnimationActivity } from "@/lib/animation-activity";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { SwitchControl } from "./language-switch";
import { PaperCode, TickingSql } from "./paper-code";

/* fixed-colour-begin: white paper with a black back, in both themes */
type Point = { x: number; y: number };

const RADIUS = 16;
/** How far the resting corner is folded in, and by when a turning page has lost its curl. */
const RESTING_DEPTH = 45;
const CURLED_UNTIL = 0.2;
const ROLL = 10;
const CORNER_RADIUS = 5;
const RESTING_BOW = 7;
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
const READ_SQL_MS = 13000;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** The fold is a line. `normal` points at the part of the page that's turned over. */
function foldAt(progress: number, w: number, h: number) {
  const angle = mix(0.95, 0.03, Math.min(1, progress * 1.4));
  const normal = { x: Math.cos(angle), y: Math.sin(angle) };
  const across = w * normal.x + h * normal.y;
  const curl = 1 - Math.min(1, progress / CURLED_UNTIL);
  const resting = Math.min(RESTING_DEPTH, w * 0.1);
  const along = across - mix(resting, across - FURLED - (h * normal.y) / 2, progress);
  return {
    normal,
    along,
    bow: mix(4, 46, Math.sin(Math.PI * progress)),
    curl,
    roll: curl * mix(ROLL, ROLL * 2.5, 1 - curl),
  };
}

/**
 * The resting corner, as paper that rolls over a cylinder lying along the fold:
 * the page's edges bend round it, and the corner comes back over the page.
 */
function curledOutline(
  w: number,
  h: number,
  { normal, along, bow, curl, roll }: ReturnType<typeof foldAt>,
  part: "flat" | "turned",
) {
  const depth = ({ x, y }: Point) => x * normal.x + y * normal.y - along;
  const right = { x: w, y: (along - w * normal.x) / normal.y };
  const bottom = { x: (along - h * normal.y) / normal.x, y: h };
  const round = mix(RADIUS, CORNER_RADIUS, curl);
  const edge: Point[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) edge.push({ x: w, y: mix(right.y, h - round, i / steps) });
  for (let i = 1; i < 8; i++) {
    const angle = (i / 8) * (Math.PI / 2);
    edge.push({ x: w - round * (1 - Math.cos(angle)), y: h - round * (1 - Math.sin(angle)) });
  }
  for (let i = 0; i <= steps; i++) edge.push({ x: mix(w - round, bottom.x, i / steps), y: h });

  const quarter = (Math.PI / 2) * roll;
  const rolled = (point: Point) => {
    const d = Math.max(0, depth(point));
    const offset = d < quarter * 2 ? roll * Math.sin(d / roll) : quarter * 2 - d;
    return { x: point.x + normal.x * (offset - d), y: point.y + normal.y * (offset - d) };
  };
  const first = edge.findIndex((point) => depth(point) >= quarter);
  const last = edge.findLastIndex((point) => depth(point) >= quarter);
  const at = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const start = rolled(edge[first]);
  const end = rolled(edge[last]);
  const bulge = mix(bow, RESTING_BOW, curl);
  const crease = {
    x: (start.x + end.x) / 2 + normal.x * bulge,
    y: (start.y + end.y) / 2 + normal.y * bulge,
  };

  if (part === "flat") {
    const down = edge.slice(0, first + 1).map((point) => at(rolled(point)));
    const back = edge.slice(last + 1).map((point) => at(rolled(point)));
    return `M0 ${RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${RADIUS} 0L${w - RADIUS} 0A${RADIUS} ${RADIUS} 0 0 1 ${w} ${RADIUS}L${down.join("L")}Q${at(crease)} ${at(end)}${back.map((point) => `L${point}`).join("")}L${RADIUS} ${h}A${RADIUS} ${RADIUS} 0 0 1 0 ${h - RADIUS}Z`;
  }
  const mirrored = (point: Point) => {
    const d = depth(point);
    return { x: point.x - 2 * d * normal.x, y: point.y - 2 * d * normal.y };
  };
  const flap = edge.slice(first, last + 1).map((point) => at(mirrored(rolled(point))));
  return `M${flap.join("L")}Q${at(mirrored(crease))} ${at(mirrored(start))}Z`;
}

/**
 * The outline of one side of the fold. The fold itself bows, as bent paper
 * does, and the page's own corners stay round.
 */
function outline(w: number, h: number, fold: ReturnType<typeof foldAt>, part: "flat" | "turned") {
  if (fold.curl > 0) return curledOutline(w, h, fold, part);
  const { normal, along, bow } = fold;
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
    dark ? "text-white" : "text-prism-cyan-700 dark:text-prism-cyan-300",
  );
  return (
    <div className={cn("flex h-full flex-col px-6 sm:px-10", dark && "max-sm:pl-9")}>
      <div className="flex h-[21.8rem] shrink-0 flex-col pt-5 sm:h-[26.35rem] sm:pt-6 min-[56rem]:h-[calc(4.05rem_+_23.8_*_var(--fit))]">
        <p className={heading}>{top.heading}</p>
        <div className="min-h-0 flex-1 overflow-hidden">{top.code}</div>
      </div>
      <div
        aria-hidden
        className={cn(
          "h-px shrink-0",
          dark ? "bg-white/[0.2]" : "bg-black/[0.12] dark:bg-white/[0.12]",
        )}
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
  turnsOnClick = false,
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
  /** Turns the page on a click anywhere on it, not only on the corner. */
  turnsOnClick?: boolean;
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
  const restingShade = useRef<SVGLinearGradientElement>(null);
  const turnedPaper = useRef<SVGRectElement>(null);
  const restingPaper = useRef<SVGRectElement>(null);
  const sql = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLButtonElement>(null);
  const progress = useMotionValue<number>(RESTING);
  const used = useRef(false);
  const hadSelection = useRef(false);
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
    const place = (shade: SVGLinearGradientElement | null, reach: number, start = 0) => {
      shade?.setAttribute("x1", String(from.x + x * start));
      shade?.setAttribute("y1", String(from.y + y * start));
      shade?.setAttribute("x2", String(from.x + x * reach));
      shade?.setAttribute("y2", String(from.y + y * reach));
    };
    place(flatShade.current, -mix(32, 70, Math.min(1, value * 4)));
    place(
      turnedShade.current,
      value > 0.8 ? mix(260, 44, (value - 0.8) / 0.2) : mix(52, 260, Math.min(1, value * 4)),
    );
    place(restingShade.current, fold.roll * 1.5, -fold.roll);
    turnedPaper.current?.setAttribute("opacity", String(1 - fold.curl));
    restingPaper.current?.setAttribute("opacity", String(fold.curl));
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
  const selecting = () => window.getSelection()?.isCollapsed === false;
  const turnOnClick = ({ target }: MouseEvent<HTMLDivElement>) => {
    if (hadSelection.current || selecting()) return;
    if (target instanceof Element && target.closest("a, button")) return;
    choose(!showsSql);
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
        onPointerDownCapture={() => {
          hadSelection.current = selecting();
        }}
        onClick={turnsOnClick ? turnOnClick : undefined}
        className={cn(
          turnsOnClick && "cursor-pointer",
          "relative rounded-2xl shadow-[0_40px_80px_-32px_rgba(0,0,0,0.45)] dark:ring-1 dark:ring-white/[0.12]",
          className,
        )}
      >
        <div className="absolute inset-px overflow-hidden rounded-[15px] bg-[#121212] dark:bg-black">
          <div
            ref={sql}
            inert={!showsSql}
            onWheel={keep}
            onPointerDown={keep}
            onKeyDown={keep}
            onFocus={keep}
            className="absolute -inset-px"
          >
            {back}
          </div>
        </div>
        <div
          className={cn(
            "absolute inset-0 overflow-clip rounded-2xl",
            showsSql && "pointer-events-none",
          )}
        >
          <div className="absolute inset-0 [filter:drop-shadow(0_6px_14px_rgba(0,0,0,0.55))]">
            <div
              ref={flat}
              inert={showsSql}
              className="absolute inset-0 bg-white dark:bg-[#24272d]"
            >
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
            <div
              ref={turned}
              className="invisible absolute inset-0 origin-top-left bg-white dark:bg-[#4b515b]"
            >
              <div className="absolute inset-0 opacity-[0.07] blur-[0.6px]">{through}</div>
              <svg className="absolute inset-0 size-full">
                <linearGradient
                  ref={turnedShade}
                  id={`${gradient}-turned`}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop
                    offset="0"
                    stopColor="#2b3340"
                    stopOpacity="0.34"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.78]"
                  />
                  <stop
                    offset="0.1"
                    stopColor="#2b3340"
                    stopOpacity="0.16"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.37]"
                  />
                  <stop
                    offset="0.26"
                    stopColor="#2b3340"
                    stopOpacity="0.02"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.05]"
                  />
                  <stop
                    offset="0.36"
                    stopColor="#2b3340"
                    stopOpacity="0"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.0]"
                  />
                  <stop
                    offset="0.7"
                    stopColor="#2b3340"
                    stopOpacity="0.1"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.23]"
                  />
                  <stop
                    offset="1"
                    stopColor="#2b3340"
                    stopOpacity="0.13"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.3]"
                  />
                </linearGradient>
                <linearGradient
                  ref={restingShade}
                  id={`${gradient}-resting`}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop
                    offset="0"
                    stopColor="#2b3340"
                    stopOpacity="0.36"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.83]"
                  />
                  <stop
                    offset="0.06"
                    stopColor="#2b3340"
                    stopOpacity="0.25"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.57]"
                  />
                  <stop
                    offset="0.18"
                    stopColor="#2b3340"
                    stopOpacity="0.15"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.34]"
                  />
                  <stop
                    offset="0.4"
                    stopColor="#2b3340"
                    stopOpacity="0.08"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.18]"
                  />
                  <stop
                    offset="1"
                    stopColor="#2b3340"
                    stopOpacity="0.035"
                    className="dark:[stop-color:#000] dark:[stop-opacity:0.08]"
                  />
                </linearGradient>
                <rect
                  ref={turnedPaper}
                  width="100%"
                  height="100%"
                  fill={`url(#${gradient}-turned)`}
                />
                <rect
                  ref={restingPaper}
                  width="100%"
                  height="100%"
                  fill={`url(#${gradient}-resting)`}
                />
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

/** From 56rem, where the sheet sits beside the text, the longest line sets the size of the code. */
const FIT = "min-[56rem]:text-[length:var(--fit)]";
const FIT_SIZE = { "--fit": "min(0.9375rem, calc((100cqw - 5rem) / 41))" } as CSSProperties;

/** The hero: your models and a query, over the migration and the SQL you'd have to write. */
export function PageTurn() {
  const { headings, models, query, migration, statement } = ormHeroCode;
  return (
    <div className="[container-type:inline-size]" style={FIT_SIZE}>
      <TurningPage
        demo
        turnsOnClick
        withSwitch
        className="h-[31.5rem] sm:h-[37.75rem] min-[56rem]:h-[calc(10.65rem_+_28.9_*_var(--fit))]"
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
    </div>
  );
}
/* fixed-colour-end */
