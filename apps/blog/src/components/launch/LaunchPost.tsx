import type { ReactNode } from "react";
import { Ribbon } from "./Ribbon";
import "./launch.css";

/**
 * The page for a post with `layout: "launch"`: a full-screen title, then the post at full width.
 * Built for the Prisma ORM 8 post: the opening always shows the 8, and the ribbon's figures follow
 * that article's sections. Another launch needs its own opening and figures.
 */
export function LaunchPost({
  title,
  byline,
  ending,
  children,
}: {
  title: string;
  byline: ReactNode;
  ending: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <article data-launch="">
        <Ribbon />
        <header className="launch-opening" data-ribbon="opening" data-lane="right">
          <h1>{title.replace(/ (\d)/g, "\u00a0$1")}</h1>
          <div className="mt-8" data-ribbon-text="">
            {byline}
          </div>
        </header>
        {/* An empty section, which the ribbon measures to find the lanes beside the text. */}
        <div className="launch-section" data-ribbon-lanes="" aria-hidden="true" />
        <div className="prose">{children}</div>
      </article>
      <div className="launch-ending">{ending}</div>
    </>
  );
}
