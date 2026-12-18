import type { ReactNode } from "react";

// The three "How it works" drawings: one set of objects in isometric
// wireframe, carried through the steps.
//
//   Define   the contract, with what's built around it (orm, migrations,
//            the data layer) as rings on the floor
//   Deploy   the app and its database, joined by the contract, in one region
//   Iterate  the same pair, with the previous version of the app ghosted
//            behind and the redeploy arcing over to the new one
//
// Line language: solid ink for objects, a lighter fine line for connectors,
// dashes only for what isn't there (hidden edges, the previous version, the
// region's boundary). Hidden edges drop out on phones, where they turn to
// noise. One brand accent per step. Every point a drawing uses is recorded,
// and the three are fitted into their 400×200 frames with one shared scale,
// so the app, the contract and the database keep their size from step to step.

type Pt = [number, number];
type Tone = "ink" | "fine" | "hidden" | "ghost" | "cyan" | "yellow" | "red";

const COLOR: Record<Tone, [string, number]> = {
  ink: ["var(--color-foreground)", 1],
  fine: ["var(--color-foreground)", 0.42],
  hidden: ["var(--color-foreground)", 0.24],
  ghost: ["var(--color-foreground)", 0.38],
  cyan: ["var(--color-prism-cyan-500)", 1],
  yellow: ["var(--color-prism-yellow-500)", 1],
  red: ["var(--color-prism-red-500)", 1],
};
const GROUND = "var(--color-background)";
const OBJECT = 1.25;
const FINE = 1;
const FRAME_W = 400;
const FRAME_H = 200;
const PAD = 14;

/** Isometric projection: x runs down-right, y down-left, z up. */
function p(x: number, y: number, z = 0): Pt {
  return [(x - y) * 0.866, (x + y) * 0.5 - z];
}

type StrokeOpts = { tone?: Tone; width?: number; dash?: string; hidden?: boolean };

/** Collects one drawing's elements and every point they touch. */
class Sketch {
  els: ReactNode[] = [];
  pts: Pt[] = [];

  private stroke({ tone = "ink", width = OBJECT, dash, hidden }: StrokeOpts) {
    const [stroke, strokeOpacity] = COLOR[tone];
    return {
      stroke,
      strokeOpacity,
      strokeWidth: width,
      strokeDasharray: dash,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
      vectorEffect: "non-scaling-stroke" as const,
      className: hidden ? "max-sm:hidden" : undefined,
    };
  }

  line(a: Pt, b: Pt, o: StrokeOpts = {}) {
    this.pts.push(a, b);
    this.els.push(
      <line key={this.els.length} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...this.stroke(o)} />,
    );
  }

  poly(ps: Pt[], o: StrokeOpts & { fill?: string; fillOpacity?: number; noStroke?: boolean } = {}) {
    this.pts.push(...ps);
    this.els.push(
      <polygon
        key={this.els.length}
        points={ps.map(([x, y]) => `${x},${y}`).join(" ")}
        fill={o.fill ?? "none"}
        fillOpacity={o.fillOpacity}
        {...(o.noStroke ? {} : this.stroke(o))}
      />,
    );
  }

  path(d: string, touched: Pt[], o: StrokeOpts = {}) {
    this.pts.push(...touched);
    this.els.push(<path key={this.els.length} d={d} fill="none" {...this.stroke(o)} />);
  }

  ellipse(
    c: Pt,
    rx: number,
    ry: number,
    o: StrokeOpts & { fill?: string; fillOpacity?: number; noStroke?: boolean } = {},
  ) {
    this.pts.push([c[0] - rx, c[1] - ry], [c[0] + rx, c[1] + ry]);
    this.els.push(
      <ellipse
        key={this.els.length}
        cx={c[0]}
        cy={c[1]}
        rx={rx}
        ry={ry}
        fill={o.fill ?? "none"}
        fillOpacity={o.fillOpacity}
        {...(o.noStroke ? {} : this.stroke(o))}
      />,
    );
  }

  /** Lettering lying on the floor, running along +x, centred on y. */
  painted(x: number, y: number, text: string, tone: "muted" | "ink" = "muted", size = 9) {
    const base = y + size * 0.35;
    const [X, Y] = p(x, base);
    const length = text.length * size * 0.6;
    this.pts.push(p(x, base), p(x + length, base), p(x, base - size), p(x + length, base - size));
    this.els.push(
      <text
        key={this.els.length}
        transform={`matrix(0.866 0.5 -0.866 0.5 ${X} ${Y})`}
        fontSize={size}
        letterSpacing="0.04em"
        fill={tone === "ink" ? "var(--color-foreground)" : "var(--color-muted-foreground)"}
        style={{ fontFamily: "var(--font-terminal)" }}
      >
        {text}
      </text>,
    );
  }

  arrowhead(tip: Pt, dx: number, dy: number, tone: Tone, size = 6.5, spread = 28) {
    const n = Math.hypot(dx, dy);
    const [ux, uy] = [dx / n, dy / n];
    const [bx, by] = [-ux * size, -uy * size];
    const wing = (deg: number): Pt => {
      const a = (deg * Math.PI) / 180;
      return [
        tip[0] + bx * Math.cos(a) - by * Math.sin(a),
        tip[1] + bx * Math.sin(a) + by * Math.cos(a),
      ];
    };
    const [l, r] = [wing(spread), wing(-spread)];
    this.pts.push(l, r);
    this.els.push(
      <polyline
        key={this.els.length}
        points={`${l[0]},${l[1]} ${tip[0]},${tip[1]} ${r[0]},${r[1]}`}
        fill="none"
        {...this.stroke({ tone })}
      />,
    );
  }

  // --- objects --------------------------------------------------------------

  /** A wireframe box. The three edges meeting at the hidden back corner are
      dashed (and dropped on phones); a ghost is all dashes. */
  box(x0: number, y0: number, w: number, d: number, h: number, ghost = false) {
    const xs = [x0, x0 + w];
    const ys = [y0, y0 + d];
    const zs = [0, h];
    for (const i of [0, 1])
      for (const j of [0, 1])
        for (const k of [0, 1])
          for (const axis of [0, 1, 2]) {
            const idx = [i, j, k];
            if (idx[axis] === 1) continue;
            idx[axis] = 1;
            const a = p(xs[i], ys[j], zs[k]);
            const b = p(xs[idx[0]], ys[idx[1]], zs[idx[2]]);
            const hidden = i === 0 && j === 0 && k === 0;
            if (hidden && ghost) continue;
            if (hidden) this.line(a, b, { tone: "hidden", width: FINE, dash: "2 3", hidden: true });
            else if (ghost) this.line(a, b, { tone: "ghost", width: FINE, dash: "3 3" });
            else this.line(a, b);
          }
  }

  private mark(
    a: [number, number, number],
    b: [number, number, number],
    tone: Tone,
    ghost: boolean,
  ) {
    this.line(
      p(...a),
      p(...b),
      ghost ? { tone: "ghost", width: FINE, dash: "3 3" } : { tone, width: FINE },
    );
  }

  /** An app: a block whose front face is a window. */
  app(x0: number, y0: number, accent?: Tone, ghost = false) {
    const [w, d, h] = [36, 36, 32];
    this.box(x0, y0, w, d, h, ghost);
    const yf = y0 + d;
    this.mark([x0, yf, h - 8], [x0 + w, yf, h - 8], "ink", ghost);
    this.mark([x0 + w * 0.18, yf, h - 16], [x0 + w * 0.78, yf, h - 16], accent ?? "ink", ghost);
    this.mark([x0 + w * 0.18, yf, h - 22], [x0 + w * 0.55, yf, h - 22], "ink", ghost);
  }

  /** The contract: a slab with a header and three fields on its top. */
  contract(x0: number, y0: number, w: number, d: number, h: number, accent?: Tone) {
    this.box(x0, y0, w, d, h);
    this.mark([x0, y0 + d * 0.2, h], [x0 + w, y0 + d * 0.2, h], "ink", false);
    for (const k of [0, 1, 2]) {
      const y = y0 + d * (0.38 + k * 0.19);
      this.mark([x0 + w * 0.12, y, h], [x0 + w * 0.52, y, h], "ink", false);
      this.mark(
        [x0 + w * 0.62, y, h],
        [x0 + w * 0.86, y, h],
        k === 1 && accent ? accent : "ink",
        false,
      );
    }
  }

  /** A database: a cylinder, its hidden back rim dashed. */
  database(cx: number, cy: number, r: number, h: number) {
    const [b, t] = [p(cx, cy, 0), p(cx, cy, h)];
    const [rx, ry] = [1.2247 * r, 0.7071 * r];
    this.path(`M${b[0] - rx} ${b[1]} A${rx} ${ry} 0 0 1 ${b[0] + rx} ${b[1]}`, [], {
      tone: "hidden",
      width: FINE,
      dash: "2 3",
      hidden: true,
    });
    this.path(`M${b[0] - rx} ${b[1]} A${rx} ${ry} 0 0 0 ${b[0] + rx} ${b[1]}`, [
      [b[0] - rx, b[1] + ry],
      [b[0] + rx, b[1] + ry],
    ]);
    this.line([t[0] - rx, t[1]], [b[0] - rx, b[1]]);
    this.line([t[0] + rx, t[1]], [b[0] + rx, b[1]]);
    this.ellipse(t, rx, ry);
  }

  // --- the floor ------------------------------------------------------------

  flat(x0: number, y0: number, x1: number, y1: number, tone: Tone = "fine", width = FINE) {
    this.line(p(x0, y0), p(x1, y1), { tone, width });
  }

  tile(x0: number, y0: number, w: number, d: number) {
    this.poly([p(x0, y0), p(x0 + w, y0), p(x0 + w, y0 + d), p(x0, y0 + d)], {
      tone: "fine",
      width: FINE,
      dash: "3 3",
    });
  }

  shadowBox(x0: number, y0: number, w: number, d: number, off = 4) {
    this.poly(
      [
        p(x0 + off, y0 + off),
        p(x0 + w + off, y0 + off),
        p(x0 + w + off, y0 + d + off),
        p(x0 + off, y0 + d + off),
      ],
      { fill: "var(--color-foreground)", fillOpacity: 0.06, noStroke: true },
    );
  }

  shadowRound(cx: number, cy: number, r: number, off = 4) {
    this.ellipse(p(cx + off, cy + off), 1.2247 * r, 0.7071 * r, {
      fill: "var(--color-foreground)",
      fillOpacity: 0.06,
      noStroke: true,
    });
  }

  ring(cx: number, cy: number, r: number, tone: Tone) {
    const c = p(cx, cy);
    this.ellipse(c, 1.2247 * r, 0.7071 * r, { tone, fill: GROUND });
    this.ellipse(c, 1.2247 * 1.6, 0.7071 * 1.6, { fill: COLOR[tone][0], noStroke: true });
  }
}

// --- the three drawings -------------------------------------------------------

const BUILT_AROUND: [number, string][] = [
  [-30, "orm"],
  [0, "migrations"],
  [30, "data layer"],
];

function define(s: Sketch) {
  s.shadowBox(-50, -44, 66, 88);
  for (const [y] of BUILT_AROUND) s.flat(16, y, 74, y);
  s.contract(-50, -44, 66, 88, 5, "cyan");
  for (const [y, label] of BUILT_AROUND) {
    s.ring(80, y, 6, "cyan");
    s.painted(92, y, label);
  }
}

/** The app and its database, joined by the contract. */
function pair(s: Sketch, accent?: Tone) {
  s.shadowBox(-76, -18, 36, 36);
  s.shadowRound(58, 0, 17);
  if (accent) s.flat(-40, 0, 41, 0);
  else s.flat(-40, 0, 41, 0, "yellow", OBJECT);
  s.app(-76, -18, accent);
  s.contract(-12, -14, 24, 28, 3);
  s.database(58, 0, 17, 30);
}

function deploy(s: Sketch) {
  s.tile(-94, -58, 188, 116);
  s.painted(-86, 46, "one region");
  pair(s);
}

function iterate(s: Sketch) {
  s.app(-150, -18, undefined, true);
  // the redeploy: an arc from the previous version over to the new one
  const [a, b] = [p(-132, 0, 40), p(-62, 2, 38)];
  const ctrl: Pt = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 28];
  s.path(`M${a[0]} ${a[1]} Q${ctrl[0]} ${ctrl[1]} ${b[0]} ${b[1]}`, [a, b, ctrl], { tone: "red" });
  s.arrowhead(b, b[0] - ctrl[0], b[1] - ctrl[1], "red");
  pair(s, "red");
  s.painted(-146, 28, "v1");
  s.painted(-72, 28, "v2", "ink");
}

/** Draw all three, then fit them into their frames with one shared scale. */
function fitted(drawings: ((s: Sketch) => void)[]) {
  const sketches = drawings.map((draw) => {
    const s = new Sketch();
    draw(s);
    const xs = s.pts.map(([x]) => x);
    const ys = s.pts.map(([, y]) => y);
    return {
      s,
      x0: Math.min(...xs),
      y0: Math.min(...ys),
      x1: Math.max(...xs),
      y1: Math.max(...ys),
    };
  });
  const k = Math.min(
    1.35,
    ...sketches.map(({ x0, y0, x1, y1 }) =>
      Math.min((FRAME_W - 2 * PAD) / (x1 - x0), (FRAME_H - 2 * PAD) / (y1 - y0)),
    ),
  );
  return sketches.map(({ s, x0, y0, x1, y1 }) => ({
    elements: s.els,
    transform: `translate(${FRAME_W / 2 - (k * (x0 + x1)) / 2} ${FRAME_H / 2 - (k * (y0 + y1)) / 2}) scale(${k})`,
  }));
}

const DRAWINGS = fitted([define, deploy, iterate]);

/** The drawing for step `index` (0: Define, 1: Deploy, 2: Iterate). */
export function StepDrawing({ index, className }: { index: number; className?: string }) {
  const drawing = DRAWINGS[index];
  if (!drawing) return null;
  return (
    <svg aria-hidden viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} className={className}>
      <g transform={drawing.transform}>{drawing.elements}</g>
    </svg>
  );
}
