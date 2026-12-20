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

/** The numeral the opening ray passes through. */
export type Numeral = {
  left: number;
  top: number;
  scale: number;
  /** How much further than the page it moves as you scroll. */
  drift: number;
};

export type Frame = { width: number; view: number; lanes: { left: number; right: number } };

export type Strand = {
  x: Float32Array;
  y: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  half: Float32Array;
  depth: Float32Array;
};
export type Route = {
  count: number;
  /** Where each run of samples starts; the bands keep one stacking order within a run. */
  runs: number[];
  /** The scroll position at which each sample is drawn. */
  at: Float32Array;
  /** How much of a gap separates a band from the one it crosses. */
  edge: Float32Array;
  strands: [Strand, Strand, Strand];
  nodes: { x: number; y: number; radius: number; at: number }[];
  numeral?: Numeral;
  /** The opening ray, and the scroll distance over which it is drawn. */
  ray?: Ray & { span: number };
};

type Corner = Point & { radius?: number };
type Shape = {
  corners: Corner[];
  width: (u: number) => number;
  /** Each band's distance from the centre line, in band widths. */
  spread?: (band: number, u: number) => number;
  depth?: (band: number, u: number) => number;
  edge?: (u: number) => number;
  nodes?: number[];
  numeral?: Numeral;
  ray?: Route["ray"];
  /** Cut every band straight across, however steeply it widens. */
  upright?: boolean;
  from: number;
  to: number;
};

const STEP = 7;
const RUN = 24;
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

const SWAPS = 6;
/** Where each band sits after a given number of swaps in a three-strand braid. */
const BRAID = Array.from({ length: SWAPS + 1 }, (_, swaps) => {
  const order = [0, 1, 2];
  for (let i = 0; i < swaps; i++) {
    const at = i % 2;
    [order[at], order[at + 1]] = [order[at + 1], order[at]];
  }
  return [0, 1, 2].map((band) => order.indexOf(band) - 1);
});
const braid = (band: number, u: number) => {
  const k = clamp(u) * SWAPS;
  const i = Math.min(SWAPS - 1, Math.floor(k));
  return mix(BRAID[i][band], BRAID[i + 1][band], smooth(0.08, 0.92, k - i));
};
const braidDepth = (band: number, u: number) => {
  const i = Math.min(SWAPS - 1, Math.floor(clamp(u) * SWAPS));
  const moving = BRAID[i + 1][band] - BRAID[i][band];
  return moving === 0 ? 0 : moving > 0 === (i % 2 === 0) ? 1 : -1;
};

function shapeFor(stop: Stop, before: number, frame: Frame, slim: number): Shape {
  const { width: w, view } = frame;
  const { top, bottom } = stop;
  const h = bottom - top;
  const after = frame.lanes[stop.lane];
  const small = w < 768;
  const wide = (desktop: number, phone: number) => (small ? phone : desktop);
  const radius = Math.min(h * 0.24, w * 0.16);
  const base = { from: top, to: bottom };
  const swell =
    (size: number, a = 0.12, b = 0.38, c = 0.6, d = 0.92) =>
    (u: number) =>
      mix(slim, size, bump(a, b, c, d, u));
  /** Down one side, across at the brand's angle, and down the other. */
  const crossing = (middle = 0.5, r = radius): Corner[] => {
    const half = (Math.abs(after - before) * RISE) / 2;
    const y = top + h * middle;
    const up = after > before ? 1 : -1;
    return [
      { x: before, y: top },
      { x: before, y: y + half * up, radius: r },
      { x: after, y: y - half * up, radius: r },
      { x: after, y: bottom },
    ];
  };

  switch (stop.figure) {
    case "opening": {
      const size = wide(Math.min(view * 0.105, w * 0.075), 34);
      const out = size * 3;
      /** The height of the ray's centre line at a given distance from the left. */
      const ray = (x: number) => top + view * wide(0.575, 0.66) + (w * 0.75 - x) * RISE;
      const tall = wide(Math.min(view * 0.66, w * 0.52), Math.min(view * 0.42, w * 0.92));
      const scale = tall / EIGHT.height;
      const left = w - wide(Math.max(w * 0.05, (w - 1408) / 2 + 40), 24) - EIGHT.width * scale;
      const centre = left + (EIGHT.width * scale) / 2;
      const numeral = { left, top: ray(centre) - tall / 2, scale, drift: w < 1024 ? 0.12 : 0.28 };
      const back =
        numeral.top + tall + wide(70, 36) + Math.max(0, left + EIGHT.width * scale - after) * RISE;
      const corners: Corner[] = [
        { x: -out, y: ray(-out) },
        { x: w + out, y: ray(w + out), radius: 1 },
        { x: w + out, y: back - (w + out - after) * RISE, radius: 1 },
        { x: after, y: back, radius: wide(90, 40) },
        { x: after, y: bottom },
      ];
      const lengths = corners
        .slice(1)
        .map((c, i) => Math.hypot(c.x - corners[i].x, c.y - corners[i].y));
      const total = lengths.reduce((sum, length) => sum + length, 0);
      const leaves = (lengths[0] + lengths[1] / 2) / total;
      const to = Math.min(bottom, top + (view * 0.68) / leaves);
      return {
        corners,
        numeral,
        width: (u) => (u < leaves ? size : slim),
        ray: {
          start: -out,
          y: ray(0),
          rise: RISE,
          size,
          length: lengths[0],
          span: ((to - top) * lengths[0]) / total,
        },
        from: top,
        to,
      };
    }
    case "braid":
      return {
        ...base,
        corners: crossing(),
        width: swell(wide(38, 13)),
        spread: (band, u) =>
          braid(band, (u - 0.2) / 0.6) * (1 + 0.12 * bump(0.16, 0.24, 0.76, 0.84, u)),
        depth: (band, u) => (u > 0.2 && u < 0.8 ? braidDepth(band, (u - 0.2) / 0.6) : 0),
        edge: (u) => wide(5, 2.5) * bump(0.16, 0.24, 0.76, 0.84, u),
      };
    case "branches": {
      const middle = w / 2;
      const size = wide(26, 10);
      const reach = Math.min(w * 0.3, 430) / size;
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.12, radius: radius * 0.6 },
          { x: middle, y: top + h * 0.12, radius: radius * 0.6 },
          { x: middle, y: top + h * 0.88, radius: radius * 0.6 },
          { x: after, y: top + h * 0.88, radius: radius * 0.6 },
          { x: after, y: bottom },
        ],
        width: swell(size, 0.04, 0.2, 0.8, 0.96),
        spread: (band, u) => (band - 1) * (1 + (reach - 1) * bump(0.33, 0.46, 0.54, 0.67, u)),
      };
    }
    case "steps": {
      const steps = 4;
      const corners: Corner[] = [{ x: before, y: top }];
      for (let i = 0; i < steps; i++) {
        const y = top + h * mix(0.16, 0.84, i / (steps - 1));
        const r = Math.min(wide(54, 24), h * 0.1);
        corners.push({ x: mix(before, after, i / steps), y, radius: r });
        corners.push({ x: mix(before, after, (i + 1) / steps), y, radius: r });
      }
      corners.push({ x: after, y: bottom });
      return { ...base, corners, width: swell(wide(22, 8), 0, 0.16, 0.84, 1) };
    }
    case "pinch":
      return {
        ...base,
        corners: crossing(),
        width: (u) =>
          mix(slim, wide(46, 15), bump(0.08, 0.3, 0.7, 0.92, u)) *
          (1 - 0.94 * bump(0.36, 0.49, 0.51, 0.64, u)),
        nodes: [0.5],
      };
    case "cross":
      return { ...base, corners: crossing(), width: swell(wide(30, 11)) };
    case "speed": {
      const size = wide(Math.min(w * 0.085, 128), 38);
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
        width: (u) => (u > 0.24 && u < 0.76 ? size : slim),
      };
    }
    case "loop": {
      const size = wide(28, 10);
      const r = Math.min(h * 0.23, w * 0.17);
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
        edge: (u) => wide(5, 2.5) * bump(0.2, 0.3, 0.8, 0.9, u),
        depth: () => 0,
      };
    }
    case "turn": {
      const reach = mix(before, w - before, wide(0.72, 0.82));
      const r = h * 0.2;
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.26, radius: r * 0.8 },
          { x: reach, y: top + h * 0.26, radius: r },
          { x: reach, y: top + h * 0.7, radius: r },
          { x: after, y: top + h * 0.7, radius: r * 0.8 },
          { x: after, y: bottom },
        ],
        width: swell(wide(30, 10), 0.04, 0.25, 0.75, 0.96),
      };
    }
    case "chevron": {
      const left = mix(before, after, 0.2);
      const right = mix(before, after, 0.74);
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: top + h * 0.1, radius: radius * 0.4 },
          { x: left, y: top + h * 0.1, radius: wide(70, 26) },
          { x: right, y: top + h * 0.47, radius: wide(64, 26) },
          { x: left, y: top + h * 0.84, radius: wide(58, 24) },
          { x: after, y: top + h * 0.84, radius: radius * 0.4 },
          { x: after, y: bottom },
        ],
        width: swell(wide(26, 9), 0.04, 0.2, 0.8, 0.96),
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
  const edge: number[] = [];
  const upright: boolean[] = [];
  const bands = [0, 1, 2].map(() => ({
    x: [] as number[],
    y: [] as number[],
    half: [] as number[],
    depth: [] as number[],
  }));
  const nodes: Route["nodes"] = [];
  let numeral: Numeral | undefined;
  let ray: Route["ray"];
  let lane = frame.lanes.right;

  const add = (shape: Shape) => {
    const { points } = trace(shape.corners);
    const last = points.length - 1;
    points.forEach((p, i) => {
      if (at.length && i === 0) return;
      const u = i / last;
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(last, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const normal =
        shape.upright && u > 0.3 ? { x: -1, y: 0 } : { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
      const size = shape.width(u);
      at.push(mix(shape.from, shape.to, u));
      edge.push(shape.edge?.(u) ?? 0);
      upright.push(Boolean(shape.upright) && u > 0.3);
      bands.forEach((band, index) => {
        const offset = (shape.spread?.(index, u) ?? index - 1) * size;
        band.x.push(p.x + normal.x * offset);
        band.y.push(p.y + normal.y * offset);
        band.half.push(size / 2);
        band.depth.push(shape.depth?.(index, u) ?? 0);
      });
    });
    numeral ??= shape.numeral;
    ray ??= shape.ray;
    for (const u of shape.nodes ?? []) {
      const p = points[Math.round(u * last)];
      nodes.push({ ...p, radius: shape.width(0.3) * 0.62, at: mix(shape.from, shape.to, u) });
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
    return {
      x: Float32Array.from(band.x),
      y: Float32Array.from(band.y),
      half: Float32Array.from(band.half),
      depth: Float32Array.from(band.depth),
      nx,
      ny,
    };
  }) as Route["strands"];
  const runs = [0];
  for (let i = 1; i < count - 1; i++) {
    const restacked = bands.some(({ depth }) => depth[i] !== depth[i - 1]);
    if (restacked || i - runs[runs.length - 1] >= RUN) runs.push(i);
  }
  return {
    count,
    runs,
    at: Float32Array.from(at),
    edge: Float32Array.from(edge),
    strands,
    nodes,
    numeral,
    ray,
  };
}
