import React from "react";

/** Flattened text of a React node — used to derive heading ids and their link labels. */
export function extractText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node))
    return extractText((node.props as { children?: React.ReactNode }).children);
  return "";
}

/** The slug a heading gets when its MDX did not provide an explicit id. */
export function headingAnchorId(children: React.ReactNode): string {
  return extractText(children)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
