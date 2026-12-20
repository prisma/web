"use client";

import "./visuals.css";
import { useEffect, useRef, useState } from "react";
import { withBlogBasePathForImageSrc } from "@/lib/url";
import { PlayButton } from "./PlayButton";

const DESCRIPTION =
  "Alice and Bob start from the same contract. Alice adds an Order model and ships her migration to production. Bob adds a Message model and runs his migration on his own database. When their branches merge, production only needs Message and Bob\u2019s database only needs Order, so Prisma plans and runs one migration for each.";

function Film({ shape }: { shape: "wide" | "tall" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        if (video.currentTime === 0) video.play().catch(() => {});
      },
      { threshold: 0.5 },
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
      <PlayButton playing={playing} onClick={toggle} />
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
