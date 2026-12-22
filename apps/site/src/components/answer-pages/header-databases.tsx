// "Database field": a dense field of small glass databases behind a guide's
// header, drawn in the brand's glass-prism style (src/components/brand/glass-prism.tsx)
// without colour: hairline ink edges, translucent white walls and a faint
// see-through back edge. Each database is a three-disk cylinder. Rows shrink
// and fade toward the back for depth, and the field fades out to the left so it
// never sits under the copy. Static and decorative only: aria-hidden, no
// pointer events, no motion.

import styles from "./diagram.module.css";

type Db = { x: number; y: number; s: number; o: number };

const W = 720;
const H = 340;
const RX = 20; // disk radius
const RY = 7; // disk tilt
const BODY = 30; // cylinder height
const BANDS = [BODY / 3, (2 * BODY) / 3];

const STROKE = "var(--glass-stroke)";
const BACK = "var(--glass-back)";
const WALL = "var(--glass-wall)";
const FACE = "var(--glass-face)";

// Small deterministic generator, so server and client draw the same field.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function buildField(): Db[] {
  const rand = seeded(42);
  const rows = 11;
  const field: Db[] = [];
  for (let r = 0; r < rows; r++) {
    const depth = r / (rows - 1); // 0 at the back, 1 at the front
    const s = 0.18 + Math.pow(depth, 1.4) * 0.62;
    const gapX = 52 * s + 10;
    const y = 12 + Math.pow(depth, 1.6) * (H - 62);
    const offset = r % 2 === 0 ? 0 : gapX / 2;
    for (let x = offset - gapX; x < W + gapX; x += gapX) {
      field.push({
        x: x + (rand() - 0.5) * 6,
        y: y + (rand() - 0.5) * 4,
        s,
        o: 0.3 + depth * 0.7,
      });
    }
  }
  return field;
}

const FIELD = buildField();

// One glass database: back halves of the lower disks first (seen through the
// glass), then the walls, the front halves, and the top face last.
function GlassDatabase({ x, y, s, o }: Db) {
  const back = (dy: number) => `M ${-RX} ${dy} A ${RX} ${RY} 0 0 1 ${RX} ${dy}`;
  const front = (dy: number) => `M ${-RX} ${dy} A ${RX} ${RY} 0 0 0 ${RX} ${dy}`;
  const body = `M ${-RX} 0 L ${-RX} ${BODY} A ${RX} ${RY} 0 0 0 ${RX} ${BODY} L ${RX} 0 A ${RX} ${RY} 0 0 1 ${-RX} 0 Z`;

  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`} opacity={o}>
      {[...BANDS, BODY].map((dy) => (
        <path
          key={`b${dy}`}
          d={back(dy)}
          fill="none"
          stroke={BACK}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path d={body} fill={WALL} stroke={STROKE} vectorEffect="non-scaling-stroke" />
      {BANDS.map((dy) => (
        <path
          key={`f${dy}`}
          d={front(dy)}
          fill="none"
          stroke={STROKE}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <ellipse rx={RX} ry={RY} fill={FACE} stroke={STROKE} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

/** A static field of glass databases for the guide header. */
export function HeaderDatabases() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 hidden overflow-hidden [mask-image:linear-gradient(to_right,transparent_62%,black_90%)] sm:block"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMaxYMid slice"
        className={`${styles.glass} absolute inset-y-0 right-0 h-full w-full sm:w-[70%]`}
      >
        {FIELD.map((db, i) => (
          <GlassDatabase key={i} {...db} />
        ))}
      </svg>
    </div>
  );
}
