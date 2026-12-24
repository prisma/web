import { inflateSync, strFromU8 } from "fflate";

/**
 * The format in which `lib/pack-article.ts` sends an article's prose to the
 * browser: a JSON list of these nodes, deflated and base64-encoded.
 */
export type PackedNode = string | [tag: PackedTag, props: PackedProps, ...children: PackedNode[]];
export type PackedProps = Record<string, string | number | boolean>;

const HEADING_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;
type HeadingTag = (typeof HEADING_TAGS)[number];

export const PACKED_TAGS = [
  ...HEADING_TAGS,
  "p",
  "ul",
  "ol",
  "li",
  "a",
  "code",
  "strong",
  "em",
] as const;
export type PackedTag = (typeof PACKED_TAGS)[number];

export function isHeadingTag(tag: PackedTag): tag is HeadingTag {
  return (HEADING_TAGS as readonly string[]).includes(tag);
}

/** The nodes of one packed run. Runs on the server and in the browser. */
export function unpackRun(data: string): PackedNode[] {
  const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
  return JSON.parse(strFromU8(inflateSync(bytes)));
}
