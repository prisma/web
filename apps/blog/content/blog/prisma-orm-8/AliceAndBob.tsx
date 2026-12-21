"use client";

import "./visuals.css";
import { useEffect, useRef, useState } from "react";
import { withBlogBasePathForImageSrc } from "@/lib/url";
import { PlayButton } from "./PlayButton";

const DESCRIPTION =
  "Introducing the migration graph. Alice and Bob start from the same contract. Alice adds an Order model on her branch, merges it into main and ships her migration to production. Bob adds a Message model on his branch and runs his migration on his own database. Bob merges main into his branch. With SQL files, Bob\u2019s database would now be out of order: it ran the newer file but not the older one. In the graph, Bob\u2019s database is missing Order, so Bob plans a migration for it. Bob then merges his branch into main. Production is missing Message, so Bob plans one for that too. Each database gets only the migrations it needs.";

/**
 * When each caption starts, in seconds: the title card, then the ten steps of the story.
 * Copied from `FILM_CHAPTERS` in the film's source; update both when the film is re-rendered.
 */
const CHAPTERS = [0, 3, 9, 13.5, 18.5, 22.5, 27.5, 32.5, 38.5, 44, 49.5];

function SkipButton({ back, onClick }: { back?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="o8-play"
      aria-label={back ? "Previous step" : "Next step"}
      onClick={onClick}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {back ? <path d="M3 3h2v10H3zM13 3v10L6 8z" /> : <path d="M11 3h2v10h-2zM3 3v10l7-5z" />}
      </svg>
    </button>
  );
}

function Film({ shape }: { shape: "wide" | "tall" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const inView = entries.some(
          ({ intersectionRatio, intersectionRect, rootBounds }) =>
            intersectionRatio >= 0.85 ||
            (rootBounds !== null && intersectionRect.height >= rootBounds.height * 0.8),
        );
        if (!inView) return;
        observer.disconnect();
        if (video.currentTime === 0) video.play().catch(() => {});
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  const file = withBlogBasePathForImageSrc(`/prisma-orm-8/imgs/alice-and-bob-${shape}`);
  const toggle = () => {
    const video = ref.current;
    if (video?.paused) video.play().catch(() => {});
    else video?.pause();
  };
  const skip = (back: boolean) => {
    const video = ref.current;
    if (!video) return;
    const now = video.currentTime;
    const to = back
      ? (CHAPTERS.findLast((start) => start < now - 1) ?? 0)
      : CHAPTERS.find((start) => start > now + 0.1);
    if (to === undefined) return;
    video.currentTime = to;
    if (video.paused) video.play().catch(() => {});
  };
  return (
    <div className="o8-film" data-shape={shape}>
      <video
        ref={ref}
        src={`${file}.mp4`}
        poster={`${file}.jpg`}
        width={shape === "wide" ? 1280 : 1080}
        height={shape === "wide" ? 800 : 1350}
        aria-label={DESCRIPTION}
        preload="none"
        muted
        playsInline
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="o8-film-controls">
        <SkipButton back onClick={() => skip(true)} />
        <PlayButton playing={playing} onClick={toggle} />
        <SkipButton onClick={() => skip(false)} />
      </div>
    </div>
  );
}

/** Two cuts of one film. Only the one that fits the screen is shown, and only that one loads. */
export function AliceAndBob() {
  return (
    <figure className="o8 not-prose">
      <Film shape="wide" />
      <Film shape="tall" />
    </figure>
  );
}
