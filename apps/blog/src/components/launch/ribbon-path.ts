import { EIGHT } from "./eight";
import type { Ray } from "./light";

export type Point = { x: number; y: number };
export const FIGURES = [
  "opening",
  "chain",
  "branches",
  "steps",
  "prism",
  "drop",
  "speed",
  "loop",
  "turn",
  "chevron",
  "finale",
] as const;
export type Figure = (typeof FIGURES)[number];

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
  /** How far across the page the byline reaches. */
  textRight: number;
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

/** A stretch where some bands pass over others. */
export type Crossing = {
  bands: number[];
  from: number;
  to: number;
  /** Edged in the page colour, so overlapping bands stay apart. */
  outlined?: boolean;
};
export type Route = {
  count: number;
  /** The scroll position at which each sample is drawn. */
  at: Float32Array;
  strands: [Strand, Strand, Strand];
  /** In the order they have to be drawn. */
  crossings: Crossing[];
  prisms: Prism[];
  hero?: Hero;
};

/** A glass triangle standing on its base, around its centre. */
export type Prism = { x: number; y: number; side: number };

/**
 * A sharp corner is a hard turn that smoothing leaves alone. One with a face is where light
 * crosses into or out of glass: every band turns where it meets the face, as real light does.
 */
type Corner = Point & {
  radius?: number;
  sharp?: boolean;
  face?: Point;
  /** After this face the width grows to `to` pixels over `over` pixels of path. */
  fan?: { to: number; over: number };
};
type Shape = {
  corners: Corner[];
  width: (u: number) => number;
  /** Keeps the planned width even where a bend has no room for it. */
  unfitted?: boolean;
  /** Each band's distance from the centre line, in band widths. */
  spread?: (band: number, u: number) => number;
  crossings?: Crossing[];
  prism?: Prism;
  hero?: Hero;
  from: number;
  to: number;
};

/** The distance between samples along the ribbon, in pixels. */
const STEP = 5;
const RISE = Math.tan((16 * Math.PI) / 180);
/** How many samples either side of a glass face are checked for crossing it. */
const FACE_REACH = 8;

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const smooth = (from: number, to: number, v: number) => {
  const k = clamp((v - from) / (to - from));
  return k * k * k * (k * (k * 6 - 15) + 10);
};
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
  const sharp: number[] = [];
  for (let i = 1; i < corners.length - 1; i++) {
    const c = corners[i];
    if (c.sharp) {
      line(from, c);
      sharp.push(raw.length - 1);
      from = c;
      continue;
    }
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
  const sharpAt = sharp.map((i) => lengths[i]);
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
  const reach = Math.round((tightest * EASE) / STEP);
  /** Each run between sharp corners is smoothed on its own, so the corners stay sharp. */
  const cuts = [0, ...sharpAt.map((at) => Math.round((at / length) * count)), count];
  return cuts.slice(1).flatMap((end, k) => {
    const run = soften(points.slice(cuts[k], end + 1), reach);
    return k === 0 ? run : run.slice(1);
  });
}

/** How much of a bend's radius the ribbon may fill. */
const ROOM = 0.74;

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
  return mix(BRAID[i][band], BRAID[i + 1][band], smooth(0, 1, k - i));
};
/** Strands take turns to pass on top, from one side and then the other. */
const braidCrossings = ({ from, to }: { from: number; to: number }): Crossing[] =>
  Array.from({ length: SWAPS }, (_, i) => {
    const step = i % 2 === 0 ? 1 : -1;
    const over = [0, 1, 2].filter((band) => BRAID[i + 1][band] - BRAID[i][band] === step);
    return {
      bands: over,
      from: mix(from, to, i / SWAPS),
      to: mix(from, to, (i + 1) / SWAPS),
    };
  });

/** The planned width at each point, scaled down until the tightest bend has room for it. */
function fitWidth(points: Point[], { width, unfitted }: Shape): number[] {
  const last = points.length - 1;
  const sizes = points.map((_, i) => width(i / last));
  if (unfitted) return sizes;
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
  { width: w, still, textEnd, textRight }: Frame,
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
  const belowText = textEnd + gap * 1.8 + half + (textRight + gap) * RISE;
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
    case "chain": {
      const size = Math.min(fat * 0.8, span * wide(0.088, 0.07));
      const lead = (h - span * RISE) / 2;
      const from = lead / (lead * 2 + span * Math.hypot(1, RISE)) + 0.062;
      const woven = { from, to: 1 - from };
      return {
        ...base,
        corners: crossing(0.5, Math.min(h * 0.3, w * 0.21)),
        width: swell(size, 0, 0.26, 0.74, 1),
        spread: (band, u) => braid(band, (u - from) / (1 - from * 2)),
        crossings: braidCrossings(woven),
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
    /**
     * A thin beam goes into a glass prism. It bends where it enters the glass, crosses it as one
     * beam, and bends again where it leaves, splitting into a fan that shoots out of the page.
     */
    case "prism": {
      const side = Math.min(h * 0.48, span * 0.42);
      const x = mix(before, after, 0.36);
      const way = Math.sign(after - before);
      const tall = (side * Math.sqrt(3)) / 2;
      const middle = top + h * 0.35 + side * 0.08;
      const peak = middle - (tall * 2) / 3;
      /** Where a face of the glass is, at a given height. */
      const face = (y: number, toward: number) => x + (toward * (y - peak) * side) / 2 / tall;
      const y = peak + tall * 0.52;
      const out = y + tall * 0.14;
      const enter = { x: face(y, -way), y };
      const leave = { x: face(out, way), y: out };
      const shore = way > 0 ? w : 0;
      const reach = Math.abs(shore - leave.x);
      /** The fan bends toward the base of the glass, but never drops more than it has room for. */
      const fall = Math.min(0.06, 70 / reach);
      const back = 0.09 * Math.min(1, 900 / Math.abs(shore - after));
      const low = top + h * 0.91;
      /** The height between the fan and the returning ribbon, where the fan leaves the page. */
      const room = low - Math.abs(shore - after) * back - slim * 1.5 - h * 0.1 - out - reach * fall;
      const spread = Math.min(h * 0.3, reach * 0.2, room / 1.5);
      /** Far enough out of the page to hide where the fan ends. */
      const away = shore + way * (spread * 2 + 140);
      const turn = Math.min(h * 0.2, span * 0.2);
      const landing = out + Math.abs(away - leave.x) * fall;
      /** The beam climbs to the glass, as light does into a prism. */
      const below = y + Math.abs(enter.x - before) * 0.12;
      const lengths = [
        below - top + Math.hypot(enter.x - before, below - y),
        Math.hypot(leave.x - enter.x, leave.y - enter.y),
        Math.abs(away - leave.x) * Math.hypot(1, fall),
        low - Math.abs(away - after) * back - landing,
        Math.abs(away - after) * Math.hypot(1, back),
        bottom - low,
      ];
      const total = lengths.reduce((a, b) => a + b);
      const inside = lengths[0] / total;
      const split = inside + lengths[1] / total;
      const end = split + lengths[2] / total;
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: below, radius: turn },
          { x: mix(enter.x, before, 0.4), y: mix(enter.y, below, 0.4), sharp: true },
          { ...enter, sharp: true, face: { x: -way / 2, y: Math.sqrt(3) / 2 } },
          {
            ...leave,
            sharp: true,
            face: { x: way / 2, y: Math.sqrt(3) / 2 },
            fan: { to: spread, over: reach },
          },
          { x: away, y: landing, radius: 1 },
          { x: away, y: low - Math.abs(away - after) * back, radius: 1 },
          { x: after, y: low, radius: wide(90, 40) },
          { x: after, y: bottom },
        ],
        unfitted: true,
        width: (u) =>
          u < split
            ? slim
            : u < end + lengths[3] / total / 2
              ? mix(slim, spread, ((u - split) * total) / reach)
              : slim,
        prism: { x, y: middle, side },
      };
    }
    /** A plunge: down into a deep, narrow dip and back up, as you drop down a level. */
    case "drop": {
      const middle = (before + after) / 2;
      const gap = Math.min(span * 0.13, h * 0.17);
      const r = gap * 0.95;
      const size = Math.min(fat * 0.7, r * 0.55);
      const [high, deep, low] = [top + h * 0.14, top + h * 0.84, top + h * 0.22];
      const [near, far] = [
        middle - Math.sign(after - before) * gap,
        middle + Math.sign(after - before) * gap,
      ];
      return {
        ...base,
        corners: [
          { x: before, y: top },
          { x: before, y: high, radius: r },
          { x: near, y: high, radius: r },
          { x: near, y: deep, radius: r },
          { x: far, y: deep, radius: r },
          { x: far, y: low, radius: r },
          { x: after, y: low, radius: r },
          { x: after, y: bottom },
        ],
        width: swell(size, 0.04, 0.16, 0.66, 0.78),
      };
    }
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
        crossings: [{ bands: [0, 1, 2], from: 0.6, to: 0.92, outlined: true }],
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

/**
 * Makes bands turn on the faces of glass. Each face corner snaps to its sample, and widths
 * after it change so every band's edge meets the face at the same point from both sides.
 * Returns, for each face sample, the step along the face for one pixel of offset.
 */
function refract(points: Point[], sizes: number[], corners: Corner[]) {
  const faces = new Map<number, { step: Point; out: Point; across: Point }>();
  const fans = new Map<number, { width: number; grows: number; lean: number; end: number }>();
  const last = points.length - 1;
  const normal = (i: number) => {
    const [a, b] = [points[i], points[i + 1]];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
  };
  const glass = corners.filter((c) => c.face);
  const near = (c: Point) => {
    let at = 1;
    for (let i = 1; i < last; i++)
      if (
        Math.hypot(points[i].x - c.x, points[i].y - c.y) <
        Math.hypot(points[at].x - c.x, points[at].y - c.y)
      )
        at = i;
    return at;
  };
  const places = glass.map(near);
  glass.forEach((corner, k) => {
    const at = places[k];
    points[at] = { x: corner.x, y: corner.y };
  });
  glass.forEach((corner, k) => {
    const at = places[k];
    const f = corner.face!;
    const before = normal(at - 1);
    const after = normal(at);
    const across = f.x * before.x + f.y * before.y;
    /** Across the face, pointing the way the light travels. */
    const forward = { x: f.y, y: -f.x };
    const travel = { x: points[at + 1].x - points[at].x, y: points[at + 1].y - points[at].y };
    const sign = Math.sign(forward.x * travel.x + forward.y * travel.y) || 1;
    const leaving = f.x * after.x + f.y * after.y;
    const past = { x: forward.x * sign, y: forward.y * sign };
    faces.set(at, {
      step: { x: f.x / across, y: f.y / across },
      out: { x: f.x / leaving, y: f.y / leaving },
      across: past,
    });
    const wanted = (sizes[at - 1] * (f.x * after.x + f.y * after.y)) / across;
    const next = places[k + 1];
    if (next !== undefined) for (let i = at + 1; i < next; i++) sizes[i] = wanted;
    if (corner.fan) {
      const grows = (corner.fan.to - wanted) / corner.fan.over;
      const d = { x: after.y, y: -after.x };
      /** How far along the path a point one pixel to the side is from the face. */
      const lean = (past.x * after.x + past.y * after.y) / (past.x * d.x + past.y * d.y);
      let along = 0;
      let end = at;
      for (let i = at + 1; i < last; i++) {
        along += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        if (along > corner.fan.over) break;
        sizes[i] = wanted + grows * along;
        end = i;
      }
      fans.set(at, { width: wanted, grows, lean, end });
    }
    sizes[at] = sizes[at - 1];
  });
  return { faces, fans };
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
  const prisms: Prism[] = [];
  let hero: Hero | undefined;
  let lane = frame.lanes.right;

  const crossings: Crossing[] = [];

  const add = (shape: Shape) => {
    const joined = at.length > 0;
    const first = at.length - (joined ? 1 : 0);
    const points = trace(shape.corners);
    const last = points.length - 1;
    const sizes = fitWidth(points, shape);
    const { faces, fans } = refract(points, sizes, shape.corners);
    points.forEach((p, i) => {
      if (joined && i === 0) return;
      const u = i / last;
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(last, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const normal = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
      const size = sizes[i];
      at.push(mix(shape.from, shape.to, u));
      /** Near a face of the glass, a band that would cross it is held on it. */
      const face = [...faces]
        .filter(([at]) => Math.abs(at - i) <= FACE_REACH)
        .sort(([a], [b]) => Math.abs(a - i) - Math.abs(b - i))[0];
      /**
       * In a fan, an edge that leaves the slanted face further along has widened less by then.
       * Bending each edge out by the square of its place puts every edge's line through its own
       * point on the face, where the band inside the glass ends.
       */
      const fanned = [...fans].find(([at, { end }]) => i > at && i <= end);
      const bend = fanned ? fanned[1].grows * fanned[1].width * fanned[1].lean : 0;
      const sideAt = (m: number) => m * size + m * m * bend;
      bands.forEach((band, index) => {
        const lane = shape.spread?.(index, u) ?? index - 1;
        const offset = (sideAt(lane - 0.5) + sideAt(lane + 0.5)) / 2;
        const width = sideAt(lane + 0.5) - sideAt(lane - 0.5);
        if (face) {
          const [at, { step: into, out, across }] = face;
          const corner = points[at];
          /** Each edge that would cross the face stops on it instead. */
          const step = i > at ? out : into;
          const fan = fans.get(at);
          /** Where an edge's own straight line meets the face, as the fan widens along it. */
          const onFace = (k: number) => {
            if (i <= at || !fan)
              return { x: corner.x + step.x * k * size, y: corner.y + step.y * k * size };
            const next = points[at + 1];
            const l = Math.hypot(next.x - corner.x, next.y - corner.y) || 1;
            const d = { x: (next.x - corner.x) / l, y: (next.y - corner.y) / l };
            const n = { x: -d.y, y: d.x };
            const an = across.x * n.x + across.y * n.y;
            const curve = k * k * fan.grows * fan.width * fan.lean;
            const at0 =
              -((k * fan.width + curve) * an) /
              (across.x * d.x + across.y * d.y + k * fan.grows * an);
            const reach = k * (fan.width + fan.grows * at0) + curve;
            return { x: corner.x + d.x * at0 + n.x * reach, y: corner.y + d.y * at0 + n.y * reach };
          };
          const edge = (k: number) => {
            const o = sideAt(k);
            const e = { x: p.x + normal.x * o, y: p.y + normal.y * o };
            const past = (e.x - corner.x) * across.x + (e.y - corner.y) * across.y;
            return i === at || (i < at ? past > 0 : past < 0) ? onFace(k) : e;
          };
          const [a, b] = [edge(lane - 0.5), edge(lane + 0.5)];
          band.x.push((a.x + b.x) / 2);
          band.y.push((a.y + b.y) / 2);
          band.nx.push(-(b.x - a.x) / size);
          band.ny.push(-(b.y - a.y) / size);
          band.half.push(size / 2);
          return;
        }
        band.x.push(p.x + normal.x * offset);
        band.y.push(p.y + normal.y * offset);
        band.nx.push(-normal.x);
        band.ny.push(-normal.y);
        band.half.push(width / 2);
      });
    });
    if (shape.spread) for (const band of bands) squareUp(band, first, at.length - 1);
    hero ??= shape.hero;
    for (const { bands: over, from, to, outlined } of shape.crossings ?? [])
      crossings.push({
        bands: over,
        from: first + Math.round(from * last),
        to: first + Math.round(to * last),
        outlined,
      });
    if (shape.prism) prisms.push(shape.prism);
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
    crossings,
    prisms,
    hero,
  };
}
