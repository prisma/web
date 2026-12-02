/**
 * Diagrams for "Race conditions in serverless apps".
 *
 * Hand-laid-out SVG so labels never cross lifelines and the brand colours can
 * mark outcomes: red for the race, cyan for the safe path, yellow for waiting.
 * Colours and type come from theme tokens (see the `.rc-` block in global.css),
 * so every diagram follows the light and dark themes.
 */

import type { CSSProperties } from "react";
import { PlayOnView } from "./PlayOnView";

type Tone = "bad" | "ok" | "wait";

type Step =
  | { kind: "message"; from: string; to: string; label: string[]; reply?: boolean; id?: string }
  | { kind: "self"; at: string; label: string; id?: string }
  | { kind: "note"; over: string[]; label: string; tone?: Tone; id?: string };

type Wait = { at: string; fromId: string; toId: string };

const WIDTH = 600;
const EDGE = 100;
const LINE = 17;
const HEADER_Y = 10;
const HEADER_H = 34;
const HEADER_W = 128;

/** Animation order for a step: read by the `.rc-play` rules in global.css. */
const order = (i: number) => ({ "--i": i }) as CSSProperties;

function arrowHead(x: number, y: number, dir: 1 | -1) {
  return `${x},${y} ${x - 7 * dir},${y - 4} ${x - 7 * dir},${y + 4}`;
}

function Sequence(props: {
  participants: { id: string; label: string }[];
  steps: Step[];
  waits?: Wait[];
  title: string;
  description: string;
}) {
  const { participants, steps, waits = [], title, description } = props;
  const gap = (WIDTH - 2 * EDGE) / (participants.length - 1);
  const col = new Map(participants.map((p, i) => [p.id, EDGE + i * gap]));
  const x = (id: string) => col.get(id) ?? 0;

  // Give every step a vertical slot.
  let y = HEADER_Y + HEADER_H + 24;
  const placed = steps.map((step) => {
    const top = y;
    if (step.kind === "message") {
      const arrowY = top + step.label.length * LINE + 5;
      y = arrowY + 24;
      return { step, top, anchorY: arrowY };
    }
    y = top + 44;
    return { step, top, anchorY: top + 15 };
  });
  const bottom = y + 4;
  const height = bottom + 8;
  const yOf = (id: string) => placed.find((p) => p.step.id === id)?.anchorY ?? 0;
  const indexOf = (id: string) => placed.findIndex((p) => p.step.id === id);

  return (
    <figure className="rc-diagram not-prose">
      <div className="rc-scroll" tabIndex={0} role="group" aria-label={title}>
        <PlayOnView>
          <svg
            className="rc-svg rc-seq"
            viewBox={`0 0 ${WIDTH} ${height}`}
            role="img"
            aria-label={`${title}. ${description}`}
          >
            {participants.map((p) => (
              <line
                key={`life-${p.id}`}
                className="rc-lifeline"
                x1={x(p.id)}
                y1={HEADER_Y + HEADER_H}
                x2={x(p.id)}
                y2={bottom}
              />
            ))}

            {waits.map((w) => (
              <line
                key={`wait-${w.at}-${w.fromId}`}
                className="rc-wait-bar rc-step"
                style={order(indexOf(w.fromId) + 1)}
                pathLength={1}
                x1={x(w.at)}
                y1={yOf(w.fromId)}
                x2={x(w.at)}
                y2={yOf(w.toId)}
              />
            ))}

            {participants.map((p) => (
              <g key={`head-${p.id}`}>
                <rect
                  className="rc-box"
                  x={x(p.id) - HEADER_W / 2}
                  y={HEADER_Y}
                  width={HEADER_W}
                  height={HEADER_H}
                  rx={7}
                />
                <text className="rc-head" x={x(p.id)} y={HEADER_Y + HEADER_H / 2 + 4.5}>
                  {p.label}
                </text>
              </g>
            ))}

            {placed.map(({ step, top, anchorY }, i) => {
              if (step.kind === "message") {
                const x1 = x(step.from);
                const x2 = x(step.to);
                const dir = x2 > x1 ? 1 : -1;
                const end = x2 - 2 * dir;
                const mid = (x1 + x2) / 2;
                return (
                  <g
                    key={i}
                    className="rc-message rc-step"
                    style={order(i)}
                    data-reply={step.reply ? "" : undefined}
                  >
                    {step.label.map((line, j) => (
                      <text key={j} className="rc-label" x={mid} y={top + (j + 1) * LINE - 3}>
                        {line}
                      </text>
                    ))}
                    <line pathLength={1} x1={x1} y1={anchorY} x2={end - 6 * dir} y2={anchorY} />
                    <polygon points={arrowHead(end, anchorY, dir)} />
                  </g>
                );
              }
              if (step.kind === "self") {
                const w = step.label.length * 6.6 + 26;
                return (
                  <g key={i} className="rc-self rc-step" style={order(i)}>
                    <rect x={x(step.at) - w / 2} y={top + 2} width={w} height={26} rx={13} />
                    <text className="rc-label" x={x(step.at)} y={top + 19.5}>
                      {step.label}
                    </text>
                  </g>
                );
              }
              const xs = step.over.map(x);
              const left = Math.min(...xs) - (step.over.length > 1 ? 40 : 90);
              const right = Math.max(...xs) + (step.over.length > 1 ? 40 : 90);
              return (
                <g key={i} className="rc-note rc-step" style={order(i)} data-tone={step.tone}>
                  <rect x={left} y={top + 2} width={right - left} height={28} rx={6} />
                  <text className="rc-note-text" x={(left + right) / 2} y={top + 20.5}>
                    {step.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </PlayOnView>
      </div>
    </figure>
  );
}

const REQUESTS = [
  { id: "A", label: "Request A" },
  { id: "DB", label: "Postgres" },
  { id: "B", label: "Request B" },
];

/** Figure 1: two requests both pass a check-then-write and both sell the last ticket. */
export function CheckThenWriteDiagram() {
  return (
    <Sequence
      title="The check-then-write race"
      description="Request A and Request B both run SELECT stock and both see 1. Each checks 1 >= 1 and passes. Each then sets stock to 0 and inserts an order. Both return Sold: one ticket, two orders."
      participants={REQUESTS}
      steps={[
        { kind: "message", from: "A", to: "DB", label: ["SELECT stock (sees 1)"] },
        { kind: "message", from: "B", to: "DB", label: ["SELECT stock (sees 1)"] },
        { kind: "self", at: "A", label: "1 >= 1, check passes" },
        { kind: "self", at: "B", label: "1 >= 1, check passes" },
        { kind: "message", from: "A", to: "DB", label: ["UPDATE stock = 0", "INSERT order"] },
        { kind: "message", from: "B", to: "DB", label: ["UPDATE stock = 0", "INSERT order"] },
        {
          kind: "note",
          over: ["A", "B"],
          label: "Both return Sold: one ticket, two orders",
          tone: "bad",
        },
      ]}
    />
  );
}

/** Figure 2: the atomic conditional update makes B wait on A's row lock, then sell nothing. */
export function AtomicUpdateDiagram() {
  return (
    <Sequence
      title="An atomic conditional update"
      description="Request A runs UPDATE ... WHERE stock > 0, which locks the row. Request B runs the same UPDATE and waits for A's row lock. Postgres tells A one row was updated: sold. A commits and stock is now 0. Postgres re-checks stock > 0 for B and updates 0 rows, so B throws SoldOutError."
      participants={REQUESTS}
      steps={[
        {
          kind: "message",
          from: "A",
          to: "DB",
          label: ["UPDATE ... WHERE stock > 0", "(locks the row)"],
        },
        { kind: "message", from: "B", to: "DB", label: ["UPDATE ... WHERE stock > 0"], id: "bAsk" },
        { kind: "note", over: ["DB", "B"], label: "B waits for A's row lock", tone: "wait" },
        { kind: "message", from: "DB", to: "A", label: ["1 row updated: sold"], reply: true },
        { kind: "message", from: "A", to: "DB", label: ["COMMIT (stock is now 0)"] },
        {
          kind: "message",
          from: "DB",
          to: "B",
          label: ["re-checks stock > 0", "0 rows updated"],
          reply: true,
          id: "bReply",
        },
        { kind: "note", over: ["B"], label: "B throws SoldOutError", tone: "ok" },
      ]}
      waits={[{ at: "B", fromId: "bAsk", toId: "bReply" }]}
    />
  );
}
