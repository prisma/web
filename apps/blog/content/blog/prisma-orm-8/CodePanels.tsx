"use client";

import "./visuals.css";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export type Language = "prisma" | "typescript" | "json" | "shell";
type Panel = { file: string; note?: string; language: Language; code: string; highlight: number[] };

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

function SplitPanels({ left, right, initial }: { left: Panel; right: Panel; initial: number }) {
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

export function ContractPanels() {
  return (
    <SplitPanels
      initial={58}
      left={{
        file: "contract.prisma",
        language: "prisma",
        highlight: [4],
        code: `model Listing {
  id         Int      @id @default(autoincrement())
  title      String
  priceCents Int
  kind       String
  createdAt  DateTime @default(now())
  sellerId   Int
  seller     User     @relation(…)
  orders     Order[]
  …
}`,
      }}
      right={{
        file: "contract.json",
        language: "json",
        highlight: [3, 4, 5, 6, 7, 8, 9],
        code: `"fields": {
  …
  "priceCents": {
    "nullable": false,
    "type": {
      "codecId": "pg/int4@1",
      "kind": "scalar"
    }
  },
  …
  "title": {
    "nullable": false,
    "type": {
      "codecId": "pg/text@1",
      "kind": "scalar"
    }
  }
}`,
      }}
    />
  );
}

export function MigrationPanels() {
  return (
    <SplitPanels
      initial={44}
      left={{
        file: "migration.ts",
        language: "typescript",
        highlight: [1],
        code: `this.createTable({
  schema: 'public',
  table: 'Order',
  columns: [
    col('amountCents', 'int4', …),
    col('buyerId', 'int4', …),
    …
    col('id', 'SERIAL', …),
    …
    col('state', 'text', {
      notNull: true,
      default: lit('paid'),
      …
    }),
  ],
  constraints: [primaryKey(['id'])],
}),`,
      }}
      right={{
        file: "ops.json",
        note: "Step 1 of 7",
        language: "json",
        highlight: [
          5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28,
        ],
        code: `{
  …
  "label": "Create table \\"Order\\"",
  …
  "precheck": [{
    "description":
      "ensure table \\"Order\\" does not exist",
    …
  }],

  "execute": [{
    "description": "create table \\"Order\\"",
    "sql":
      "CREATE TABLE \\"public\\".\\"Order\\" (
      \\"amountCents\\" int4 NOT NULL,
      \\"buyerId\\" int4 NOT NULL,
      …
      \\"state\\" text DEFAULT 'paid' NOT NULL,
      PRIMARY KEY (\\"id\\")
    )",
    …
  }],

  "postcheck": [{
    "description":
      "verify table \\"Order\\" exists",
    …
  }]
}`,
      }}
    />
  );
}
