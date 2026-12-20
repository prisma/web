import { EIGHT } from "./eight";
import type { Ray } from "./light";

export type Point = { x: number; y: number };
export type Figure =
  | "opening"
  | "chain"
  | "branches"
  | "steps"
  | "boost"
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
};

/** A stretch where some bands pass over others, with a gap either side of them. */
export type Crossing = {
  bands: number[];
  from: number;
  to: number;
  /** The gap keeps its width to both ends instead of closing up. */
  whole?: boolean;
};
export type Route = {
  count: number;
  /** The scroll position at which each sample is drawn. */
  at: Float32Array;
  strands: [Strand, Strand, Strand];
  /** Samples where a new piece starts, not joined to the one before. */
  breaks: number[];
  /** In the order they have to be drawn. */
  crossings: Crossing[];
  nodes: { x: number; y: number; radius: number; at: number }[];
  hero?: Hero;
};

type Corner = Point & { radius?: number };
type Shape = {
  corners: Corner[];
  /** How far the ribbon is moved sideways, in pixels. */
  sway?: (u: number) => number;
  /** Sharp corners, with the edge of every band meeting on the same line. */
  mitred?: boolean;
  /** Starts a new piece instead of carrying on from the last one. */
  detached?: boolean;
  width: (u: number) => number;
  /** Keeps the planned width even where a bend has no room for it. */
  unfitted?: boolean;
  /** Each band's distance from the centre line, in band widths. */
  spread?: (band: number, u: number) => number;
  crossings?: Crossing[];
  nodes?: number[];
  hero?: Hero;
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
/** A gentler rise and fall, for widths. */
const gentle = (from: number, to: number, v: number) => {
  const k = clamp((v - from) / (to - from));
  return k * k * (3 - 2 * k);
};
const hill = (from: number, up: number, down: number, to: number, v: number) =>
  gentle(from, up, v) * (1 - gentle(down, to, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How much of a corner's radius goes into easing in and out of the bend. */
const EASE = 0.34;

/**
 * Averages each point with its neighbours, so bends start and end gradually.
 * A sudden bend puts a corner in the edge of a ribbon that is changing width.
 */
function soften(points: Point[], reach: number): Point[] {
  const last = points.length - 1;
  const [start, end] = [points[0], points[last]];
  let line = points;
  for (let round = 0; round < 3; round++) {
    const read = (i: number): Point => {
      if (i >= 0 && i <= last) return line[i];
      const pivot = i < 0 ? start : end;
      const twin = line[clamp(i < 0 ? -i : 2 * last - i, 0, last)];
      return { x: 2 * pivot.x - twin.x, y: 2 * pivot.y - twin.y };
    };
    line = line.map((_, i) => {
      let x = 0;
      let y = 0;
      for (let k = -reach; k <= reach; k++) {
        const p = read(i + k);
        x += p.x;
        y += p.y;
      }
      return { x: x / (reach * 2 + 1), y: y / (reach * 2 + 1) };
    });
  }
  return line;
}

/** Straight lines with rounded corners, sampled at an even distance. */
function trace(corners: Corner[]): Point[] {
  let tightest = Infinity;
  /** How much of the first and last lines a bend may use. The rest lets it ease in. */
  const ends = 0.62;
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
    const cut = Math.min(
      (c.radius ?? 0) / Math.tan(angle / 2),
      la * (i === 1 ? ends : 0.499),
      lb * (i === corners.length - 2 ? ends : 0.499),
    );
    const radius = cut * Math.tan(angle / 2);
    if (radius > 2) tightest = Math.min(tightest, radius);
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
  if (tightest === Infinity) return points;
  return soften(points, Math.round((tightest * EASE) / STEP));
}

/** The space between a ribbon and the one it crosses, in band widths. */
export const GAP = 0.2;
/** How much of a bend's radius the ribbon may fill. */
const ROOM = 0.74;

/**
 * Straight lines with sharp corners. Each sample has the direction to its band edges, which leans
 * towards the corners so that every edge turns on the line that halves the angle.
 */
function mitre(corners: Point[]): { points: Point[]; normals: Point[] } {
  const sides = corners.slice(1).map((b, i) => {
    const a = corners[i];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { l, x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
  });
  const leans = corners.map((_, i) => {
    const a = sides[Math.max(0, i - 1)];
    const b = sides[Math.min(sides.length - 1, i)];
    const k = 1 / (1 + a.x * b.x + a.y * b.y);
    return { x: (a.x + b.x) * k, y: (a.y + b.y) * k };
  });
  const points = [corners[0]];
  const normals = [leans[0]];
  sides.forEach(({ l }, i) => {
    const steps = Math.max(1, Math.round(l / STEP));
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      const between = (a: Point, b: Point) => ({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f) });
      points.push(between(corners[i], corners[i + 1]));
      normals.push(between(leans[i], leans[i + 1]));
    }
  });
  return { points, normals };
}

/** The planned width at each point, scaled down until the tightest bend has room for it. */
function fitWidth(points: Point[], { width, unfitted, mitred }: Shape): number[] {
  const last = points.length - 1;
  const sizes = points.map((_, i) => width(i / last));
  if (unfitted || mitred) return sizes;
  const slim = Math.min(sizes[0], sizes[last]);
  const reach = 3;
  let scale = 1;
  for (let i = reach; i <= last - reach; i++) {
    const [a, b, c] = [points[i - reach], points[i], points[i + reach]];
    const turn = Math.abs(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x));
    const bend = Math.min(turn, Math.PI * 2 - turn);
    if (bend < 0.005 || sizes[i] <= slim) continue;
    const radius = Math.hypot(c.x - a.x, c.y - a.y) / 2 / bend;
    scale = Math.min(scale, Math.max(0, (radius * ROOM) / 1.5 - slim) / (sizes[i] - slim));
  }
  return sizes.map((size) => slim + (size - slim) * scale);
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

function shapeFor(stop: Stop, before: number, frame: Frame, slim: number): Shape | Shape[] {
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
    (size: number, a = 0, b = 0.42, c = 0.58, d = 1) =>
    (u: number) =>
      mix(slim, size, hill(a, b, c, d, u));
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
  const across = (share = 0.16) => {
    const bend = Math.min(h * 0.31, span * share);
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
    /** Two links facing the reader, joined by one that is edge on. */
    case "chain": {
      const band = Math.min((h * 0.58) / 4, (w - 28) / 10.4);
      const size = band / 3;
      const y = top + h / 2;
      const inside = (x: number) => clamp(x, band / 2 + 12, w - band / 2 - 12);
      const [start, end] = [inside(before), inside(after)];
      const way = Math.sign(end - start);
      const between = band * 1.45;
      const long = (Math.abs(end - start) - between) / 2;
      const inner = start + way * long;
      const outer = end - way * long;
      const r = band * 1.5;
      const chamfer = r * 0.62;
      const side = r - chamfer;
      const tail = h / 2;
      const quarter = side + chamfer * Math.SQRT2;
      const total = tail + quarter * 4 + (long - chamfer * 2) * 2;
      const grow = (u: number) => mix(slim, size, smooth(0.7, 1, (u * total) / tail));
      const settle = (u: number) => 1 - smooth(0, 0.8, (u * total) / tail);
      const closing = (quarter * 1.1) / total;
      const bands = [0, 1, 2];
      const ring = (from: number, to: number, toward: number): Point[] => [
        { x: from, y },
        { x: from, y: y + side },
        { x: from + toward * chamfer, y: y + r },
        { x: to - toward * chamfer, y: y + r },
        { x: to, y: y + side },
        { x: to, y: y - side },
        { x: to - toward * chamfer, y: y - r },
        { x: from + toward * chamfer, y: y - r },
        { x: from, y: y - side },
        { x: from, y },
      ];
      const [second, third] = [mix(top, bottom, 0.42), mix(top, bottom, 0.58)];
      const hook = way * band * 1.05;
      return [
        {
          mitred: true,
          sway: (u) => (before - start) * settle(u),
          width: grow,
          corners: [{ x: start, y: top }, ...ring(start, inner, way)],
          crossings: [{ bands, from: 1 - closing, to: 1 }],
          from: top,
          to: second,
        },
        {
          mitred: true,
          detached: true,
          width: () => size,
          corners: [
            { x: inner - hook, y },
            { x: outer + hook, y },
          ],
          crossings: [{ bands, from: 0, to: 1, whole: true }],
          from: second,
          to: third,
        },
        {
          mitred: true,
          detached: true,
          sway: (u) => (after - end) * settle(1 - u),
          width: (u) => grow(1 - u),
          corners: [...ring(end, outer, -way), { x: end, y: bottom }],
          crossings: [{ bands, from: 0, to: closing }],
          from: third,
          to: bottom,
        },
      ];
    }
    case "branches": {
      const { corners, straight, length } = across();
      const size = Math.min(length / 7.6, h * 0.14);
      const reach = 1.55;
      const along = (v: number) => mix(straight.from, straight.to, v);
      /** The first branch leaves and comes back a little before the second. */
      const away = (band: number, u: number) =>
        band === 0
          ? hill(along(0.04), along(0.44), along(0.44), along(0.84), u)
          : band === 2
            ? hill(along(0.16), along(0.56), along(0.56), along(0.96), u)
            : 0;
      return {
        ...base,
        corners,
        width: swell(size),
        spread: (band, u) => (band - 1) * (1 + reach * away(band, u)),
      };
    }
    case "steps": {
      const steps = 3;
      const size = Math.min(fat * 0.7, Math.abs(after - before) / steps / 3.6);
      const corners: Corner[] = [{ x: before, y: top }];
      for (let i = 0; i < steps; i++) {
        const y = top + h * mix(0.14, 0.74, i / (steps - 1));
        const r = Math.min(size * 2.3, Math.abs(after - before) / steps / 2, h * 0.17);
        corners.push({ x: mix(before, after, i / steps), y, radius: r });
        corners.push({ x: mix(before, after, (i + 1) / steps), y, radius: r });
      }
      corners.push({ x: after, y: bottom });
      return { ...base, corners, width: swell(size, 0, 0.26, 0.74, 1) };
    }
    /** Slim on the way in, and much wider on the way out. */
    case "boost":
      return {
        ...base,
        corners: crossing(0.5, Math.min(h * 0.22, w * 0.16)),
        width: (u) => mix(slim, fat * 1.8, bump(0.47, 0.68, 0.62, 0.95, u)),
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
        unfitted: true,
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
      const size = Math.min(fat * 0.85, h * 0.095);
      const r = size * 2.1;
      const left = mix(before, after, wide(0.1, 0.2));
      const right = mix(before, after, wide(0.98, 0.86));
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.12, radius: r },
          { x: right, y: top + h * 0.3, radius: r },
          { x: right, y: top + h * 0.5, radius: r },
          { x: left, y: top + h * 0.5, radius: r },
          { x: left, y: top + h * 0.72, radius: r },
          { x: after, y: top + h * 0.88, radius: r },
          { x: after, y: bottom },
        ],
        width: swell(size, 0, 0.25, 0.75, 1),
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
        width: (u) => mix(slim, w / 3 + 2, smooth(0.32, 0.82, u)),
        unfitted: true,
        from: top,
        to: Math.max(top + h * 0.5, bottom - view * 0.35),
      };
    }
  }
}

/** Points a band's edges away from its own path. */
function squareUp(
  { x, y, nx, ny }: Record<"x" | "y" | "nx" | "ny", number[]>,
  from: number,
  to: number,
) {
  for (let i = from + 1; i < to; i++) {
    const dx = x[i + 1] - x[i - 1];
    const dy = y[i + 1] - y[i - 1];
    const l = Math.hypot(dx, dy) || 1;
    nx[i] = dy / l;
    ny[i] = -dx / l;
  }
}

export function buildRoute(stops: Stop[], frame: Frame): Route {
  const slim = frame.width < 768 ? 5 : frame.width < 1100 ? 10 : 18;
  const at: number[] = [];
  const bands = [0, 1, 2].map(() => ({
    x: [] as number[],
    y: [] as number[],
    nx: [] as number[],
    ny: [] as number[],
    half: [] as number[],
  }));
  const breaks: number[] = [];
  const nodes: Route["nodes"] = [];
  let hero: Hero | undefined;
  let lane = frame.lanes.right;

  const crossings: Crossing[] = [];

  const add = (shape: Shape) => {
    const joined = at.length > 0 && !shape.detached;
    const first = at.length - (joined ? 1 : 0);
    if (shape.detached) breaks.push(first);
    const { points, normals } = shape.mitred
      ? mitre(shape.corners)
      : { points: trace(shape.corners), normals: undefined };
    const last = points.length - 1;
    if (shape.sway) points.forEach((p, i) => (p.x += shape.sway!(i / last)));
    const sizes = fitWidth(points, shape);
    points.forEach((p, i) => {
      if (joined && i === 0) return;
      const u = i / last;
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(last, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const normal = normals?.[i] ?? { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
      const size = sizes[i];
      at.push(mix(shape.from, shape.to, u));
      bands.forEach((band, index) => {
        const offset = (shape.spread?.(index, u) ?? index - 1) * size;
        band.x.push(p.x + normal.x * offset);
        band.y.push(p.y + normal.y * offset);
        band.nx.push(-normal.x);
        band.ny.push(-normal.y);
        band.half.push(size / 2);
      });
    });
    if (shape.spread) for (const band of [bands[0], bands[2]]) squareUp(band, first, at.length - 1);
    hero ??= shape.hero;
    for (const { bands: over, from, to, whole } of shape.crossings ?? [])
      crossings.push({
        bands: over,
        from: first + Math.round(from * last),
        to: first + Math.round(to * last),
        whole,
      });
    for (const u of shape.nodes ?? []) {
      const p = points[Math.round(u * last)];
      nodes.push({ ...p, radius: Math.max(slim * 2.1, 13), at: mix(shape.from, shape.to, u) });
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
    for (const shape of [shapeFor(stop, lane, frame, slim)].flat()) add(shape);
    lane = frame.lanes[stop.lane];
    from = stop.bottom;
  }

  const strands = bands.map(({ x, y, nx, ny, half }) => ({
    x: Float32Array.from(x),
    y: Float32Array.from(y),
    nx: Float32Array.from(nx),
    ny: Float32Array.from(ny),
    half: Float32Array.from(half),
  })) as Route["strands"];
  return {
    count: at.length,
    at: Float32Array.from(at),
    strands,
    breaks,
    crossings,
    nodes,
    hero,
  };
}
