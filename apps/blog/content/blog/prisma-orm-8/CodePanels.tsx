import "./visuals.css";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { SplitPanels, type Language, type Panel as Shown } from "./SplitPanels";

type PanelProps = {
  file: string;
  note?: string;
  /** Lines to mark, counted from 1, such as "4" or "5-9,11-22". */
  highlight?: string;
  /** One fenced code block. */
  children: ReactNode;
};

/** One side of `CodePanels`. It renders nothing itself; `CodePanels` reads it. */
export const Panel: (props: PanelProps) => null = () => null;

const LANGUAGES: Record<string, Language> = {
  prisma: "prisma",
  json: "json",
  ts: "typescript",
};

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

const lines = (ranges = "") =>
  ranges
    .split(",")
    .filter(Boolean)
    .flatMap((range) => {
      const [first, last = first] = range.split("-").map(Number);
      return Array.from({ length: last - first + 1 }, (_, i) => first + i);
    });

function toPanel({ props }: ReactElement<PanelProps>): Shown {
  const language = LANGUAGES[props.file.split(".").at(-1) ?? ""];
  if (!language) throw new Error(`No highlighting for ${props.file}`);
  return {
    file: props.file,
    note: props.note,
    language,
    highlight: lines(props.highlight),
    code: textOf(props.children).replace(/\n+$/, ""),
  };
}

/**
 * Two code files side by side, split by a handle the reader can drag. The code is written as
 * fenced blocks in the MDX, so the post's text renditions include it; the panels show it with
 * their own highlighting.
 */
export function CodePanels({ initial, children }: { initial: number; children: ReactNode }) {
  const panels = Children.toArray(children).filter(
    (child): child is ReactElement<PanelProps> => isValidElement(child) && child.type === Panel,
  );
  if (panels.length !== 2) throw new Error(`CodePanels needs two panels, found ${panels.length}`);
  const [left, right] = panels.map(toPanel);
  return <SplitPanels initial={initial} left={left} right={right} />;
}
