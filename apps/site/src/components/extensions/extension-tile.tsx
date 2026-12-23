"use client";

import { useState } from "react";
import { getNpmUrl, type ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { githubAvatarUrl, githubLogin } from "@/lib/github-login";
import { cn } from "@/lib/utils";
import { DARK_MARKS, EXTENSION_LOGOS, KindTile } from "./kind-glass";
import { getExtensionKind } from "./kinds";

const TILE = "flex size-8.5 shrink-0 items-center justify-center overflow-hidden rounded-lg";

/**
 * Logos and avatars sit in greyscale so the grid reads as one surface, and
 * colour in while their card (directory or featured) is hovered or has focus.
 */
const GREYSCALE =
  "grayscale transition group-hover/card:grayscale-0 group-focus-within/card:grayscale-0 group-hover/featured:grayscale-0 group-focus-within/featured:grayscale-0";

/**
 * On dark, a dark mark is inverted while it is grey, and only brightened once
 * it colours in. Not made plain white, because these have shades inside.
 */
const DARK_MARK =
  "dark:invert dark:group-hover/card:invert-0 dark:group-focus-within/card:invert-0 dark:group-hover/featured:invert-0 dark:group-focus-within/featured:invert-0 dark:group-hover/card:brightness-150 dark:group-focus-within/card:brightness-150 dark:group-hover/featured:brightness-150 dark:group-focus-within/featured:brightness-150";

/** Prisma's current logomark, from the brand kit, as the apps directory uses it. */
const PRISMA_MARK = "/brand-kit/logo-mark/logo-mark.svg";

/**
 * Where an entry's tile image comes from, in order: the logo of what it is
 * built on (EXTENSION_LOGOS); the Prisma mark for Prisma's own packages; the
 * author's GitHub avatar, else the repository owner's. Null means none,
 * and the tile shows the kind's glass shape. A submission whose repository npm
 * could not confirm links its author to npm, and its repository may be a
 * stranger's, so it gets no avatar.
 */
function tileImage(entry: ExtensionEntry): { src: string; kind: "logo" | "avatar" } | null {
  const logo = EXTENSION_LOGOS[entry.slug];
  if (logo) return { src: logo, kind: "logo" };
  if (entry.author.name === "Prisma" && githubLogin(entry.author.url)?.toLowerCase() === "prisma") {
    return { src: PRISMA_MARK, kind: "logo" };
  }
  if (entry.author.url === getNpmUrl(entry)) return null;
  // The author's GitHub avatar, or, when their link is not a GitHub profile,
  // the avatar of the account that owns the repository (often the project's
  // own organisation, with its logo).
  const avatar = githubAvatarUrl(entry.author.url) ?? githubAvatarUrl(entry.repo);
  return avatar ? { src: avatar, kind: "avatar" } : null;
}

/**
 * The 34px slot at the top of a card, with no frame: a logo sits bare at
 * 27px; an avatar fills the slot with rounded corners. An avatar that fails to load, or an entry with no image at
 * all, falls back to the kind's glass shape.
 */
export function ExtensionTile({ entry, className }: { entry: ExtensionEntry; className?: string }) {
  const image = tileImage(entry);
  const [failed, setFailed] = useState<string | null>(null);

  if (!image || failed === image.src) {
    return <KindTile kind={getExtensionKind(entry)} className={className} />;
  }
  return (
    <span aria-hidden className={cn(TILE, className)}>
      {/* A plain img: avatars are remote and redirect, and both kinds are tiny. */}
      <img
        src={image.src}
        alt=""
        width={image.kind === "avatar" ? 34 : 27}
        height={image.kind === "avatar" ? 34 : 27}
        loading="lazy"
        onError={() => setFailed(image.src)}
        className={cn(
          GREYSCALE,
          image.kind === "avatar" ? "size-full object-cover" : "size-6.75 object-contain",
          DARK_MARKS.has(entry.slug) ? DARK_MARK : image.kind === "logo" && "dark:brightness-150",
        )}
      />
    </span>
  );
}
