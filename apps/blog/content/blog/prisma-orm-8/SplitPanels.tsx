"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export type Language = "prisma" | "typescript" | "json" | "shell";

const TOKENS: Record<Language, RegExp> = {
  shell: /(?<comment>…|[├└]─)|(?<type>^\$ .*)|(?<keyword>✔)|(?<string>"[^"]*")/g,
  prisma:
    /(?<comment>\/\/.*|…)|(?<string>"[^"]*")|(?<keyword>\bmodel\b)|(?<attribute>@@?\w+|\bonDelete\b)|(?<type>\b(?:Int|String|Boolean|DateTime|User|Listing|Order|Favorite)\b\??)/g,
  typescript:
    /(?<comment>\/\/.*|…)|(?<string>'[^']*'|`[^`]*`)|(?<keyword>\b(?:this|true|false|export|class|extends|return|await)\b)|(?<attribute>\b\w+(?=[(`]))|(?<type>\b\w+(?=:))/g,
  json: /(?<comment>…)|(?<type>"(?:\\.|[^"\\])*"(?=:))|(?<string>"(?:\\.|[^"\\])*"|"(?:\\.|[^"\\])*$|^\s+(?:\\"|PRIMARY|\)").*$)|(?<keyword>\b(?:true|false|null)\b)/g,
};

export function Line({ text, language }: { text: string; language: Language }) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(TOKENS[language])) {
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <span key={match.index} data-token={kind}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

function Pane({ panel }: { panel: Panel }) {
  return (
    <div className="o8-pane">
      <div className="o8-pane-title">
        <span>{panel.file}</span>
        {panel.note && <span className="o8-pane-note">{panel.note}</span>}
      </div>
      <pre tabIndex={0} aria-label={panel.file}>
        <code>
          {panel.code.split("\n").map((text, index) => (
            <span
              key={index}
              className="o8-line"
              data-highlight={panel.highlight.includes(index + 1) ? "" : undefined}
            >
              <Line text={text} language={panel.language} />
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

const MIN = 28;
const MAX = 72;

export type Panel = {
  file: string;
  note?: string;
  language: Language;
  code: string;
  highlight: number[];
};

export function SplitPanels({
  left,
  right,
  initial,
}: {
  left: Panel;
  right: Panel;
  initial: number;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(initial);
  const move = (value: number) => setSplit(Math.round(Math.min(MAX, Math.max(MIN, value))));

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!frame.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = frame.current.getBoundingClientRect();
    move(((event.clientX - box.left) / box.width) * 100);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowLeft: split - 4, ArrowRight: split + 4, Home: MIN, End: MAX }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  };

  return (
    <figure className="o8 not-prose">
      <div
        ref={frame}
        className="o8-card o8-split"
        style={{ "--split": `${split}%` } as React.CSSProperties}
      >
        <Pane panel={left} />
        <div
          className="o8-divider"
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={`Resize ${left.file} and ${right.file}`}
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={split}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={onPointerMove}
          onKeyDown={onKeyDown}
        >
          <span aria-hidden="true" />
        </div>
        <Pane panel={right} />
      </div>
    </figure>
  );
}
