"use client";

import Link from "fumadocs-core/link";
import { type ElementType, type ReactNode, createElement } from "react";
import { Heading } from "@/components/heading";
import { type PackedNode, isHeadingTag, unpackRun } from "@/lib/packed-article";

function render(node: PackedNode, key: number): ReactNode {
  if (typeof node === "string") return node;
  const [tag, props, ...packedChildren] = node;
  const children = packedChildren.map(render);
  if (isHeadingTag(tag)) return createElement(Heading, { ...props, as: tag, key }, ...children);
  // The same link component MDX pages use (`a` in fumadocs' default components).
  const type: ElementType = tag === "a" ? Link : tag;
  return createElement(type, { ...props, key }, ...children);
}

/** Renders a run of prose packed by `packArticle`. */
export function PackedArticle({ data }: { data: string }) {
  return unpackRun(data).map(render);
}
