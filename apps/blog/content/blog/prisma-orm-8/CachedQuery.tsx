"use client";

import type { ReactNode } from "react";
import { PlayButton } from "./PlayButton";
import { DatabaseObject, Scene, Word } from "./Scene";
import { progress, useTimeline } from "./useTimeline";

export const CACHE_DURATION = 20;
export const CACHE_STILL = 18;

const ROWS = ["Mountain bike", "Desk lamp", "Walnut desk"];
const QUERY_WIDTH = 164;

type Point = { x: number; y: number };
type Layout = {
  name: "wide" | "narrow";
  width: number;
  height: number;
  app: { x: number; y: number; width: number; height: number; content: Point };
  cache: { left: number; content: Point };
  database: Point;
};

const LAYOUTS: Layout[] = [
  {
    name: "wide",
    width: 720,
    height: 270,
    app: { x: 20, y: 24, width: 430, height: 222, content: { x: 118, y: 152 } },
    cache: { left: 236, content: { x: 330, y: 152 } },
    database: { x: 600, y: 152 },
  },
  {
    name: "narrow",
    width: 430,
    height: 480,
    app: { x: 15, y: 20, width: 400, height: 222, content: { x: 98, y: 148 } },
    cache: { left: 205, content: { x: 302, y: 148 } },
    database: { x: 302, y: 378 },
  },
];

const DESCRIPTION =
  "The app runs the same query twice. The first time, the cache is empty, so the query goes to the database. Three rows come back, and a copy stays in the cache. The second time, the rows come from the cache and the database does nothing.";

const between = (from: Point, to: Point, k: number): Point => ({
  x: from.x + (to.x - from.x) * k,
  y: from.y + (to.y - from.y) * k,
});

function Rows({ at, opacity }: { at: Point; opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g className="o8-rows" opacity={opacity} transform={`translate(${at.x - 62} ${at.y - 39})`}>
      {ROWS.map((row, index) => (
        <g key={row}>
          <rect y={index * 27} width={124} height={23} rx={5} />
          <text x={62} y={index * 27 + 16}>
            {row}
          </text>
        </g>
      ))}
    </g>
  );
}

function Drawing({ layout, t }: { layout: Layout; t: number }) {
  const { app, cache, database } = layout;
  const second = t >= 12;
  const reset = 1 - progress(t, 19.4, 0.5);

  const stop = { x: cache.left - QUERY_WIDTH / 2 - 4, y: cache.content.y };
  const query = between(
    between(app.content, stop, progress(t, second ? 13.2 : 1.2, 0.7)),
    database,
    second ? 0 : progress(t, 4.2, 0.9),
  );
  const queryOpacity = second
    ? progress(t, 12.2, 0.3) * (1 - progress(t, 15.2, 0.2))
    : progress(t, 0.2, 0.3) * (1 - progress(t, 5.05, 0.2));

  const stored = progress(t, 7.8, 0.3) * reset;
  const visited = progress(t, 4.2, 0.2) * reset;

  return (
    <svg
      className="o8-svg"
      data-layout={layout.name}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      role="img"
      aria-label={DESCRIPTION}
    >
      <rect className="o8-box" x={app.x} y={app.y} width={app.width} height={app.height} rx={12} />
      <text className="o8-box-title" x={app.x + 18} y={app.y + 27}>
        Your app
      </text>
      <rect
        className="o8-box o8-cache"
        x={cache.left}
        y={cache.content.y - 90}
        width={(cache.content.x - cache.left) * 2}
        height={166}
        rx={10}
      />
      <text
        className="o8-box-title"
        x={cache.content.x}
        y={cache.content.y - 61}
        textAnchor="middle"
      >
        Cache
      </text>
      <text
        className="o8-empty"
        x={cache.content.x}
        y={cache.content.y + 5}
        textAnchor="middle"
        opacity={(1 - stored) * (1 - visited)}
      >
        empty
      </text>

      <g opacity={1 - 0.5 * progress(t, 12, 0.5) * reset}>
        <DatabaseObject database="production" name="Database" size={150} {...database} />
      </g>

      <Rows at={cache.content} opacity={stored} />
      <Rows
        at={between({ x: database.x, y: database.y + 22 }, cache.content, progress(t, 7, 0.9))}
        opacity={progress(t, 6.9, 0.2) * (1 - progress(t, 7.8, 0.2))}
      />
      <Rows
        at={between(cache.content, app.content, progress(t, second ? 16.2 : 10.2, 0.9))}
        opacity={
          second
            ? progress(t, 16.1, 0.2) * reset
            : progress(t, 10.1, 0.2) * (1 - progress(t, 11.7, 0.3))
        }
      />

      <g className="o8-query" opacity={queryOpacity} transform={`translate(${query.x} ${query.y})`}>
        <rect x={-QUERY_WIDTH / 2} y={-16} width={QUERY_WIDTH} height={32} rx={8} />
        <text y={5}>Listing.limit(3)</text>
      </g>
    </svg>
  );
}

const QUERY = <Word as="query">query</Word>;
const CACHE = <Word as="cache">cache</Word>;
const DATABASE = <Word as="database">database</Word>;
const STATUS: { start: number; text: ReactNode }[] = [
  {
    start: 0,
    text: (
      <>
        First time: the {QUERY} finds the {CACHE} empty
      </>
    ),
  },
  {
    start: 3,
    text: (
      <>
        The {QUERY} goes to the {DATABASE}
      </>
    ),
  },
  { start: 6, text: "Three rows come back" },
  { start: 9, text: <>Your app gets the rows, and the {CACHE} keeps a copy</> },
  {
    start: 12,
    text: (
      <>
        Second time: the {QUERY} finds the rows in the {CACHE}
      </>
    ),
  },
  {
    start: 15,
    text: (
      <>
        Second time: the {CACHE} answers, not the {DATABASE}
      </>
    ),
  },
];

/** The same query twice: once from the database, once from the cache. */
export function CachedQuery({ time }: { time?: number }) {
  const { ref, t, playing, toggle } = useTimeline({
    duration: CACHE_DURATION,
    still: CACHE_STILL,
    loop: true,
    time,
  });
  const status = STATUS.reduce(
    (found, item) => (t >= item.start ? item.text : found),
    STATUS[0].text,
  );

  return (
    <Scene
      ref={ref}
      header={
        <>
          <p className="o8-scene-title" data-lines="2">
            {status}
          </p>
          {time === undefined && <PlayButton playing={playing} onClick={toggle} />}
        </>
      }
    >
      {LAYOUTS.map((layout) => (
        <Drawing key={layout.name} layout={layout} t={t} />
      ))}
    </Scene>
  );
}
