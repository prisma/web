import { EIGHT } from "./eight";
import type { Ray } from "./light";

export type Point = { x: number; y: number };
export type Figure =
  | "opening"
  | "braid"
  | "branches"
  | "steps"
  | "pinch"
  | "cross"
  | "speed"
  | "loop"
  | "turn"
  | "chevron"
  | "finale";

/** A stop on the route, in pixels from the top left of the article. */
export type Stop = {
  figure: Figure;
  top: number;
  bottom: number;
  /** Where the ribbon runs beside the text after this stop. */
  lane: "left" | "right";
};

/** Where the 8 stands. */
export type Numeral = { left: number; top: number; scale: number };

/** The first screen: a ray through an 8. Each scrolls away at its own speed. */
export type Hero = {
  ray: Ray;
  numeral: Numeral;
  /** The height of one screen. */
  view: number;
  /** How far the ray ends up behind the page, or 0 to scroll with it. */
  trail: number;
  /** The scroll position at which the slim ribbon comes in. */
  entry: number;
};

export type Frame = {
  width: number;
  /** How many screens tall the opening is. */
  screens: number;
  /** Nothing moves on its own, because the reader asked for less motion. */
  still: boolean;
  /** Where the title and byline end. */
  textEnd: number;
  view: number;
  lanes: { left: number; right: number };
};

export type Strand = {
  x: Float32Array;
  y: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  half: Float32Array;
  /** Samples where the band bends more tightly than its own half width. */
  tight: Uint8Array;
};

/** A stretch where some bands pass over others, with a gap either side of them. */
export type Crossing = { bands: number[]; from: number; to: number };
export type Route = {
  count: number;
  /** The scroll position at which each sample is drawn. */
  at: Float32Array;
  strands: [Strand, Strand, Strand];
  /** In the order they have to be drawn. */
  crossings: Crossing[];
  nodes: { x: number; y: number; radius: number; at: number }[];
  hero?: Hero;
};

type Corner = Point & { radius?: number };
type Shape = {
  corners: Corner[];
  width: (u: number) => number;
  /** How quickly the ribbon may widen, per pixel of its length. */
  flare?: number;
  /** Each band's distance from the centre line, in band widths. */
  spread?: (band: number, u: number) => number;
  crossings?: Crossing[];
  nodes?: number[];
  hero?: Hero;
  /** Cut every band straight across, however steeply it widens. */
  upright?: boolean;
  from: number;
  to: number;
};

/** The distance between samples along the ribbon, in pixels. */
export const STEP = 5;
const RISE = Math.tan((16 * Math.PI) / 180);

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const smooth = (from: number, to: number, v: number) => {
  const k = clamp((v - from) / (to - from));
  return k * k * k * (k * (k * 6 - 15) + 10);
};
const bump = (from: number, up: number, down: number, to: number, v: number) =>
  smooth(from, up, v) * (1 - smooth(down, to, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Straight lines with rounded corners, sampled at an even distance. */
function trace(corners: Corner[]): { points: Point[]; length: number } {
  const raw: Point[] = [];
  const line = (a: Point, b: Point) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
    for (let i = raw.length ? 1 : 0; i <= steps; i++)
      raw.push({ x: mix(a.x, b.x, i / steps), y: mix(a.y, b.y, i / steps) });
  };
  let from: Point = corners[0];
  for (let i = 1; i < corners.length - 1; i++) {
    const c = corners[i];
    const a = corners[i - 1];
    const b = corners[i + 1];
    const la = Math.hypot(a.x - c.x, a.y - c.y);
    const lb = Math.hypot(b.x - c.x, b.y - c.y);
    const ua = { x: (a.x - c.x) / la, y: (a.y - c.y) / la };
    const ub = { x: (b.x - c.x) / lb, y: (b.y - c.y) / lb };
    const angle = Math.acos(clamp(ua.x * ub.x + ua.y * ub.y, -1, 1));
    const cut = Math.min((c.radius ?? 0) / Math.tan(angle / 2), la * 0.499, lb * 0.499);
    const radius = cut * Math.tan(angle / 2);
    const start = { x: c.x + ua.x * cut, y: c.y + ua.y * cut };
    const end = { x: c.x + ub.x * cut, y: c.y + ub.y * cut };
    line(from, start);
    const toCentre = radius / Math.sin(angle / 2);
    const mid = { x: ua.x + ub.x, y: ua.y + ub.y };
    const lm = Math.hypot(mid.x, mid.y) || 1;
    const centre = { x: c.x + (mid.x / lm) * toCentre, y: c.y + (mid.y / lm) * toCentre };
    const first = Math.atan2(start.y - centre.y, start.x - centre.x);
    let sweep = Math.atan2(end.y - centre.y, end.x - centre.x) - first;
    if (sweep > Math.PI) sweep -= Math.PI * 2;
    if (sweep < -Math.PI) sweep += Math.PI * 2;
    const steps = Math.max(2, Math.ceil((Math.abs(sweep) * radius) / 3));
    for (let k = 1; k <= steps; k++) {
      const turn = first + (sweep * k) / steps;
      raw.push({ x: centre.x + Math.cos(turn) * radius, y: centre.y + Math.sin(turn) * radius });
    }
    from = end;
  }
  line(from, corners[corners.length - 1]);

  const lengths = [0];
  for (let i = 1; i < raw.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
  const length = lengths[lengths.length - 1];
  const count = Math.max(2, Math.ceil(length / STEP));
  const points: Point[] = [];
  let k = 0;
  for (let i = 0; i <= count; i++) {
    const want = (length * i) / count;
    while (k < raw.length - 2 && lengths[k + 1] < want) k++;
    const span = lengths[k + 1] - lengths[k] || 1;
    const f = clamp((want - lengths[k]) / span);
    points.push({ x: mix(raw[k].x, raw[k + 1].x, f), y: mix(raw[k].y, raw[k + 1].y, f) });
  }
  return { points, length };
}

/** The space between neighbouring strands, in band widths. */
export const GAP = 0.13;

/** A straight stretch of a pattern, as two positions along it from 0 to 1. */
type Stretch = { from: number; to: number };

/** Turns the position along the plait into an angle that starts and stops gently. */
const PLAIT_EASE = 0.14;
const plaitAngle = (u: number, { from, to }: Stretch) => {
  const v = clamp((u - from) / (to - from));
  const eased =
    v < PLAIT_EASE
      ? v ** 2 / (2 * PLAIT_EASE)
      : v > 1 - PLAIT_EASE
        ? 1 - PLAIT_EASE - (1 - v) ** 2 / (2 * PLAIT_EASE)
        : v - PLAIT_EASE / 2;
  return (eased / (1 - PLAIT_EASE)) * 360;
};
/** A three-strand plait: each strand follows the same wave, a third of a turn behind the last. */
const plait = (band: number, u: number, stretch: Stretch) =>
  Math.sin(((plaitAngle(u, stretch) + (band - 1) * 120) * Math.PI) / 180) / Math.sin(Math.PI / 3);
/** Every 60 degrees one strand passes over another, and goes under the next one 60 degrees later. */
const plaitCrossings = (stretch: Stretch): Crossing[] => {
  const positionOf = (angle: number) => {
    let { from: low, to: high } = stretch;
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) / 2;
      if (plaitAngle(middle, stretch) < angle) low = middle;
      else high = middle;
    }
    return low;
  };
  return [2, 0, 1, 2, 0, 1].map((band, i) => ({
    bands: [band],
    from: positionOf(Math.max(0, i * 60 - 30)),
    to: positionOf(Math.min(360, i * 60 + 72)),
  }));
};

/** The planned width at each point, held to what the bends leave room for and eased in and out. */
function fitWidth(points: Point[], shape: Shape): number[] {
  const last = points.length - 1;
  const sizes = points.map((_, i) => shape.width(i / last));
  if (shape.upright || shape.flare === Infinity) return sizes;
  const reach = 6;
  for (let i = reach; i <= last - reach; i++) {
    const [a, b, c] = [points[i - reach], points[i], points[i + reach]];
    const turn = Math.abs(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x));
    const bend = Math.min(turn, Math.PI * 2 - turn);
    if (bend < 0.01) continue;
    const radius = Math.hypot(c.x - a.x, c.y - a.y) / 2 / bend;
    sizes[i] = Math.min(sizes[i], (radius * 0.86) / 1.5);
  }
  const step = STEP * (shape.flare ?? 0.24);
  for (let i = 1; i <= last; i++) sizes[i] = Math.min(sizes[i], sizes[i - 1] + step);
  for (let i = last - 1; i >= 0; i--) sizes[i] = Math.min(sizes[i], sizes[i + 1] + step);
  const around = 14;
  for (let round = 0; round < 3; round++) {
    const before = [...sizes];
    /** Past either end, the curve continues as its own mirror image, so the end itself stays put. */
    const read = (i: number) =>
      i < 0
        ? 2 * before[0] - before[Math.min(last, -i)]
        : i > last
          ? 2 * before[last] - before[Math.max(0, 2 * last - i)]
          : before[i];
    for (let i = 0; i <= last; i++) {
      let sum = 0;
      for (let k = -around; k <= around; k++) sum += read(i + k);
      sizes[i] = sum / (around * 2 + 1);
    }
  }
  return sizes;
}

function buildHero(
  { width: w, still, textEnd }: Frame,
  view: number,
  small: boolean,
): Omit<Hero, "entry"> {
  const size = small ? w * 0.16 : Math.min(view * 0.18, w * 0.12);
  const start = -size * 3;
  const ratio = EIGHT.width / EIGHT.height;
  const tall = small
    ? Math.min(view * 0.53, (w * 0.96) / ratio)
    : Math.min(view * 1.04, (w * (w < 1024 ? 0.46 : 0.51)) / ratio);
  const scale = tall / EIGHT.height;
  const left = w * (small ? 1.04 : 1.015) - tall * ratio;
  const centre = left + (EIGHT.width * scale) / 2;
  const gap = 20;
  const half = size * 1.5 * Math.hypot(1, RISE);
  const belowText = textEnd + gap + half + w * (small ? 0.9 : 0.33) * RISE;
  const middle = Math.max(view * (small ? 0.71 : 0.575) + w * 0.75 * RISE, belowText);
  const settled = view * 0.575 + (w * 0.75 - centre) * RISE - tall / 2;
  const top = small ? Math.max(middle - centre * RISE - tall / 2, textEnd + gap) : settled;
  return {
    view,
    trail: still ? 0 : view * 0.45,
    numeral: { left, top, scale },
    ray: { start, y: middle, rise: RISE, size, length: (w - start * 2) * Math.hypot(1, RISE) },
  };
}

function shapeFor(stop: Stop, before: number, frame: Frame, slim: number): Shape {
  const { width: w, view } = frame;
  const { top, bottom } = stop;
  const h = bottom - top;
  const after = frame.lanes[stop.lane];
  const small = w < 768;
  const wide = (desktop: number, phone: number) => (small ? phone : desktop);
  const radius = Math.min(h * 0.27, w * 0.21);
  const base = { from: top, to: bottom };
  /** The width of one band in the patterns between sections. */
  const span = frame.lanes.right - frame.lanes.left;
  const fat = Math.min(small ? w * 0.1 : w * 0.075, span * 0.125, h * 0.15);
  const swell =
    (size: number, a = 0.12, b = 0.38, c = 0.6, d = 0.92) =>
    (u: number) =>
      mix(slim, size, bump(a, b, c, d, u));
  /** Down one side, across at the brand's angle, and down the other. */
  const crossing = (middle = 0.5, r = radius, rise = RISE): Corner[] => {
    const half = (Math.abs(after - before) * rise) / 2;
    const y = top + h * middle;
    const up = after > before ? 1 : -1;
    return [
      { x: before, y: top },
      { x: before, y: y + half * up, radius: r },
      { x: after, y: y - half * up, radius: r },
      { x: after, y: bottom },
    ];
  };

  /** Down one side, level across the page, and down the other. */
  const across = (share = 0.17) => {
    const bend = Math.min(h * 0.34, span * share);
    const y = top + h / 2;
    const round = (bend * Math.PI) / 2;
    const total = h + span - bend * 4 + round * 2;
    const from = (h / 2 - bend + round) / total;
    return {
      corners: [
        { x: before, y: top },
        { x: before, y, radius: bend },
        { x: after, y, radius: bend },
        { x: after, y: bottom },
      ],
      straight: { from, to: 1 - from },
      length: span - bend * 2,
    };
  };
  const spaced = (u: number, { from, to }: Stretch) => {
    const ease = (to - from) * 0.12;
    return bump(from, from + ease * 2, to - ease * 2, to, u);
  };

  switch (stop.figure) {
    case "opening": {
      const screen = h / frame.screens;
      const hero = { ...buildHero(frame, screen, small), entry: bottom - screen * 0.15 };
      const back = bottom - screen * (frame.still ? 0.35 : 0.2);
      const out = slim * 3;
      return {
        hero,
        corners: [
          { x: w + out, y: back - (w + out - after) * RISE },
          { x: after, y: back, radius: wide(90, 40) },
          { x: after, y: bottom },
        ],
        width: () => slim,
        from: bottom - screen * 0.15,
        to: bottom,
      };
    }
    case "braid": {
      const { corners, straight, length } = across(0.18);
      const inset = (straight.to - straight.from) * 0.05;
      const woven = { from: straight.from + inset, to: straight.to - inset };
      const size = Math.min(length / 6.9, h * 0.19);
      return {
        ...base,
        corners,
        width: swell(size, 0, straight.from, straight.to, 1),
        spread: (band, u) => plait(band, u, woven) * (1 + GAP * spaced(u, woven)),
        crossings: plaitCrossings(woven),
      };
    }
    case "branches": {
      const { corners, straight, length } = across();
      const size = Math.min(length / 7.6, h * 0.14);
      const reach = 1.55;
      const along = (v: number) => mix(straight.from, straight.to, v);
      /** The first branch leaves and comes back a little before the second. */
      const away = (band: number, u: number) =>
        band === 0
          ? bump(along(0), along(0.36), along(0.46), along(0.82), u)
          : band === 2
            ? bump(along(0.18), along(0.54), along(0.64), along(1), u)
            : 0;
      return {
        ...base,
        corners,
        width: swell(size, 0, straight.from, straight.to, 1),
        spread: (band, u) => (band - 1) * (1 + reach * away(band, u)),
      };
    }
    case "steps": {
      const steps = 3;
      const size = Math.min(fat * 0.78, Math.abs(after - before) / steps / 3.3);
      const corners: Corner[] = [{ x: before, y: top }];
      for (let i = 0; i < steps; i++) {
        const y = top + h * mix(0.14, 0.74, i / (steps - 1));
        const r = Math.min(size * 1.9, Math.abs(after - before) / steps / 2, h * 0.17);
        corners.push({ x: mix(before, after, i / steps), y, radius: r });
        corners.push({ x: mix(before, after, (i + 1) / steps), y, radius: r });
      }
      corners.push({ x: after, y: bottom });
      return { ...base, corners, width: swell(size, 0, 0.16, 0.84, 1) };
    }
    case "pinch":
      return {
        ...base,
        corners: crossing(),
        width: (u) =>
          mix(slim, fat * 1.35, bump(0.08, 0.3, 0.7, 0.92, u)) *
          (1 - 0.94 * bump(0.36, 0.49, 0.51, 0.64, u)),
        flare: 0.34,
        nodes: [0.5],
      };
    case "cross":
      return { ...base, corners: crossing(), width: swell(fat * 1.25) };
    case "speed": {
      const size = small ? w * 0.16 : Math.min(w * 0.11, 190);
      const out = size * 3;
      const rise = ((w + out * 2) * RISE) / 2;
      const y = top + h / 2;
      const turn = wide(90, 40);
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.1, radius: turn },
          { x: -out, y: top + h * 0.1 + (before + out) * RISE, radius: 1 },
          { x: -out, y: y + rise, radius: 1 },
          { x: w + out, y: y - rise, radius: 1 },
          { x: w + out, y: top + h * 0.9 - (w + out - after) * RISE, radius: 1 },
          { x: after, y: top + h * 0.9, radius: turn },
          { x: after, y: bottom },
        ],
        flare: Infinity,
        width: (u) => (u > 0.24 && u < 0.76 ? size : slim),
      };
    }
    case "loop": {
      const size = fat * 0.85;
      const r = Math.min(h * 0.24, w * (small ? 0.24 : 0.168));
      const middle = w / 2;
      const y = top + h * 0.62;
      const half = ((before - after) * RISE) / 2;
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: y - half, radius: r },
          { x: middle - r * 1.15, y: y + r * 0.35, radius: r },
          { x: middle - r * 1.15, y: y - r * 1.95, radius: r },
          { x: middle + r * 1.15, y: y - r * 1.95, radius: r },
          { x: middle + r * 1.15, y: y + r * 0.1, radius: r },
          { x: after, y: y + half, radius: r * 0.7 },
          { x: after, y: bottom },
        ],
        width: swell(size, 0.04, 0.2, 0.82, 0.97),
        crossings: [{ bands: [0, 1, 2], from: 0.6, to: 0.92 }],
      };
    }
    case "turn": {
      const reach = mix(before, w - before, wide(0.9, 0.92));
      const r = h * 0.25;
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.21, radius: r * 0.8 },
          { x: reach, y: top + h * 0.21, radius: r },
          { x: reach, y: top + h * 0.72, radius: r },
          { x: after, y: top + h * 0.72, radius: r * 0.8 },
          { x: after, y: bottom },
        ],
        width: swell(Math.min(fat, h * 0.125), 0.04, 0.25, 0.75, 0.96),
      };
    }
    case "chevron": {
      const left = mix(before, after, wide(0.06, 0.2));
      const size = fat * 0.85;
      const right = mix(before, after, wide(1.06, 0.86));
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.1, radius: size * 1.7 },
          { x: left, y: top + h * 0.1, radius: size * 1.7 },
          { x: right, y: top + h * 0.47, radius: size * 2.3 },
          { x: left, y: top + h * 0.84, radius: size * 2.3 },
          { x: after, y: top + h * 0.84, radius: size * 1.7 },
          { x: after, y: bottom },
        ],
        width: swell(size, 0.04, 0.2, 0.8, 0.96),
      };
    }
    case "finale": {
      const middle = w / 2;
      const turn = top + Math.min(h * 0.16, 170);
      return {
        corners: [
          { x: before, y: top },
          { x: before, y: turn, radius: radius * 0.5 },
          { x: middle, y: turn, radius: radius * 0.5 },
          { x: middle, y: bottom },
        ],
        width: (u) => mix(slim, w / 3 + 2, smooth(0.3, 0.8, u)),
        upright: true,
        from: top,
        to: Math.max(top + h * 0.5, bottom - view * 0.35),
      };
    }
  }
}

export function buildRoute(stops: Stop[], frame: Frame): Route {
  const slim = frame.width < 768 ? 3 : frame.width < 1100 ? 6 : 13;
  const at: number[] = [];
  const upright: boolean[] = [];
  const bands = [0, 1, 2].map(() => ({
    x: [] as number[],
    y: [] as number[],
    half: [] as number[],
  }));
  const nodes: Route["nodes"] = [];
  let hero: Hero | undefined;
  let lane = frame.lanes.right;

  const crossings: Crossing[] = [];

  const add = (shape: Shape) => {
    const first = Math.max(0, at.length - 1);
    const { points } = trace(shape.corners);
    const last = points.length - 1;
    const sizes = fitWidth(points, shape);
    points.forEach((p, i) => {
      if (at.length && i === 0) return;
      const u = i / last;
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(last, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const normal =
        shape.upright && u > 0.3 ? { x: -1, y: 0 } : { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
      const size = sizes[i];
      at.push(mix(shape.from, shape.to, u));
      upright.push(Boolean(shape.upright) && u > 0.3);
      bands.forEach((band, index) => {
        const offset = (shape.spread?.(index, u) ?? index - 1) * size;
        band.x.push(p.x + normal.x * offset);
        band.y.push(p.y + normal.y * offset);
        band.half.push(size / 2);
      });
    });
    hero ??= shape.hero;
    for (const { bands: over, from, to } of shape.crossings ?? [])
      crossings.push({
        bands: over,
        from: first + Math.round(from * last),
        to: first + Math.round(to * last),
      });
    for (const u of shape.nodes ?? []) {
      const p = points[Math.round(u * last)];
      nodes.push({ ...p, radius: shape.width(0.3) * 0.42, at: mix(shape.from, shape.to, u) });
    }
  };

  let from = stops[0]?.top ?? 0;
  for (const stop of stops) {
    if (stop.top > from + 1)
      add({
        corners: [
          { x: lane, y: from },
          { x: lane, y: stop.top },
        ],
        width: () => slim,
        from,
        to: stop.top,
      });
    add(shapeFor(stop, lane, frame, slim));
    lane = frame.lanes[stop.lane];
    from = stop.bottom;
  }

  const count = at.length;
  const strands = bands.map((band) => {
    const nx = new Float32Array(count);
    const ny = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(count - 1, i + 1);
      const dx = band.x[b] - band.x[a];
      const dy = band.y[b] - band.y[a];
      const l = Math.hypot(dx, dy) || 1;
      nx[i] = upright[i] ? 1 : dy / l;
      ny[i] = upright[i] ? 0 : -dx / l;
    }
    const tight = new Uint8Array(count);
    for (let i = 2; i < count - 2; i++) {
      if (upright[i]) continue;
      const cos = nx[i - 2] * nx[i + 2] + ny[i - 2] * ny[i + 2];
      const length = Math.hypot(band.x[i + 2] - band.x[i - 2], band.y[i + 2] - band.y[i - 2]);
      const bend = Math.acos(clamp(cos, -1, 1));
      if (length < bend * band.half[i] * 1.15) tight.fill(1, i - 2, i + 3);
    }
    return {
      x: Float32Array.from(band.x),
      y: Float32Array.from(band.y),
      half: Float32Array.from(band.half),
      tight,
      nx,
      ny,
    };
  }) as Route["strands"];
  return {
    count,
    at: Float32Array.from(at),
    strands,
    crossings,
    nodes,
    hero,
  };
}
