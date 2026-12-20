import "./visuals.css";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { withBlogBasePathForImageSrc } from "@/lib/url";

const image = (name: string) => withBlogBasePathForImageSrc(`/prisma-orm-8/imgs/${name}`);

export type Database = "production" | "bob";
export const DATABASE_IMAGE: Record<Database, string> = {
  production: image("database.webp"),
  bob: image("database-bob.webp"),
};

const BACKDROP = {
  "--texture": `url(${image("texture.avif")})`,
  "--landscape": `url(${image("landscape.webp")})`,
} as CSSProperties;

/** The launch video's setting: a paper page with a window onto the landscape. */
export function Scene({
  header,
  children,
  ref,
}: {
  header?: ReactNode;
  children: ReactNode;
  ref?: RefObject<HTMLElement | null>;
}) {
  return (
    <figure className="o8 o8-scene not-prose" style={BACKDROP} ref={ref}>
      <div className="o8-ray" />
      {header && <div className="o8-scene-header">{header}</div>}
      <div className="o8-view">{children}</div>
    </figure>
  );
}

/** A word in a caption, drawn like the object it names. */
export function Word({
  as,
  children,
}: {
  as: "query" | "cache" | "database";
  children: ReactNode;
}) {
  return (
    <span className="o8-word" data-as={as}>
      {as === "database" && <img src={DATABASE_IMAGE.production} alt="" />}
      {children}
    </span>
  );
}

/** A database, named underneath. Drawn around the middle of its picture. */
export function DatabaseObject({
  database,
  name,
  x,
  y,
  size,
  font = 15,
  dot,
}: {
  database: Database;
  name: string;
  x: number;
  y: number;
  size: number;
  font?: number;
  /** The colour of the change this database already has. */
  dot?: "yellow" | "cyan";
}) {
  const width = name.length * font * 0.56 + 26 + (dot ? 14 : 0);
  const top = size * 0.44;
  return (
    <g className="o8-database" transform={`translate(${x} ${y})`}>
      <ellipse cy={size * 0.36} rx={size * 0.36} ry={size * 0.08} />
      <image
        href={DATABASE_IMAGE[database]}
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
      />
      <rect x={-width / 2} y={top} width={width} height={font * 1.8} rx={font * 0.9} />
      <text x={dot ? -8 : 0} y={top + font * 1.24} fontSize={font}>
        {name}
      </text>
      {dot && (
        <rect
          className="o8-dot"
          data-accent={dot}
          x={width / 2 - 23}
          y={top + font * 0.9 - 5}
          width={10}
          height={10}
          rx={4}
        />
      )}
    </g>
  );
}

export function OpeningArtwork() {
  return (
    <figure className="o8 o8-opening not-prose">
      <img
        src={image("opening.webp")}
        width={2000}
        height={950}
        alt="The number 8, drawn as a migration graph that splits into two branches and merges again, twice. A cyan, yellow and red stripe runs from it, behind a database that stands beside it."
      />
    </figure>
  );
}
