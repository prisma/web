import type { ReactNode } from "react";
import type { Figure } from "./ribbon-path";

/** A stretch of the article, with its text on one side and the ribbon on the other. */
export function Section({
  side,
  lead,
  children,
}: {
  side: "left" | "right" | "centre";
  lead?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="launch-section" data-side={side} data-lead={lead ? "" : undefined}>
      {children}
    </div>
  );
}

/** Room between two sections, where the ribbon crosses the page. */
export function Break({
  figure,
  lane,
  children,
}: {
  figure: Figure;
  lane: "left" | "right";
  children?: ReactNode;
}) {
  return (
    <div className="launch-break" data-ribbon={figure} data-lane={lane}>
      {children}
    </div>
  );
}

/** Content that spans the whole section, across the text column and the ribbon's side. */
export function Wide({ children }: { children: ReactNode }) {
  return <div className="launch-wide">{children}</div>;
}
