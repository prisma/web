import type { ReactNode } from "react";
import { Ribbon } from "./Ribbon";
import "./launch.css";

/** The page for a post with `layout: "launch"`: a full-screen title, then the post at full width. */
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
          <div className="mt-8">{byline}</div>
        </header>
        <div className="prose">{children}</div>
      </article>
      <div className="launch-ending">{ending}</div>
    </>
  );
}
