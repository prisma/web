"use client";

import { useEffect, useRef } from "react";
import { EIGHT } from "./eight";
import { createLight } from "./light";
import {
  buildRoute,
  type Figure,
  type Hero,
  type Prism,
  type Route,
  type Stop,
} from "./ribbon-path";

const COLORS = ["#01d7e4", "#f3c306", "#f34a60"];
/** How far down the window the ribbon has been drawn. */
const REACH = 0.8;
const STAGGER = 26;
/** How many samples are checked at a time for being on screen. */
const RUN = 32;
const BLOOM_SCALE = 1 / 4;
/** How far the glow spreads, in pixels of the page. */
const BLOOM_BLUR = 21;
/** How long the opening takes to catch up with a jump of the page, in milliseconds. */
const GLIDE = 85;
/** The speed of the ray as you start to scroll. It catches up with the page from there. */
const RAY_START = 0.45;
/** The scroll, in screens, over which the ray races off to the right. */
const LEAVE = { from: 0.04, to: 0.44 };
/** How much further the 8 moves than the ray behind it. */
const PARALLAX = 0.5;

/** How much of the ray a beam has left behind, from 0 to 1. Each beam leaves a little after the last. */
const exit = (screens: number, band: number) => {
  const gone = (screens - LEAVE.from) / (LEAVE.to - LEAVE.from) - band * 0.12;
  return gone <= 0 ? -1 : Math.min(1.1, gone ** 1.8);
};

function draw(
  ctx: CanvasRenderingContext2D,
  route: Route,
  head: number,
  top: number,
  view: number,
  ink: string,
) {
  const { at, strands, count, crossings } = route;
  const margin = 200;
  const visible = (i: number) =>
    strands.some(
      ({ y, half }) => y[i] > top - half[i] - margin && y[i] < top + view + half[i] + margin,
    );
  const drawnTo = (band: number, start: number, end: number) => {
    const limit = head - band * STAGGER;
    let last = end;
    while (last > start && at[last] > limit) last--;
    return last;
  };

  /** Fills a band, widened on either side by the given number of pixels. */
  const fill = (band: number, from: number, to: number) => {
    const { x, y, nx, ny, half } = strands[band];
    const last = drawnTo(band, from, to);
    if (last <= from) return;
    ctx.beginPath();
    for (let i = from; i <= last; i++) {
      const r = half[i] + 0.35;
      ctx.lineTo(x[i] + nx[i] * r, y[i] + ny[i] * r - top);
    }
    for (let i = last; i >= from; i--) {
      const r = half[i] + 0.35;
      ctx.lineTo(x[i] - nx[i] * r, y[i] - ny[i] * r - top);
    }
    ctx.fill();
  };

  const stretches: { from: number; to: number }[] = [];
  for (let start = 0; start < count - 1 && at[start] <= head; start += RUN) {
    const end = Math.min(count - 1, start + RUN);
    if (!visible(start) && !visible(end)) continue;
    const last = stretches.at(-1);
    if (last?.to === start) last.to = end;
    else stretches.push({ from: start, to: end });
  }
  for (const { from, to } of stretches)
    strands.forEach((_, band) => {
      ctx.fillStyle = COLORS[band];
      fill(band, from, to);
    });

  for (const { bands, from, to } of crossings) {
    if (at[from] > head) continue;
    if (!visible(from) && !visible(to) && !visible((from + to) >> 1)) continue;
    for (const band of bands) {
      ctx.fillStyle = COLORS[band];
      fill(band, from, to);
    }
  }

  for (const prism of route.prisms)
    if (prism.y > top - prism.side && prism.y < top + view + prism.side)
      drawPrism(ctx, prism, top, ink);
}

function drawPrism(ctx: CanvasRenderingContext2D, { x, y, side }: Prism, top: number, ink: string) {
  const tall = (side * Math.sqrt(3)) / 2;
  const peak = y - top - (tall * 2) / 3;
  const foot = y - top + tall / 3;
  const round = side * 0.07;
  const shine = (color: string, stops: [number, number][]) => {
    const gradient = ctx.createLinearGradient(x - side / 2, peak + tall * 0.2, x + side / 2, foot);
    for (const [at, strength] of stops)
      gradient.addColorStop(at, `color-mix(in srgb, ${color} ${strength}%, transparent)`);
    return gradient;
  };
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, foot);
  ctx.arcTo(x + side / 2, foot, x, peak, round);
  ctx.arcTo(x, peak, x - side / 2, foot, round);
  ctx.arcTo(x - side / 2, foot, x, foot, round);
  ctx.closePath();
  ctx.fillStyle = shine("white", [
    [0, 34],
    [0.4, 8],
    [1, 20],
  ]);
  ctx.fill();
  ctx.clip();
  /** Wide faint strokes inside narrow ones, so the edge of the glass looks rounded. */
  for (const [width, strength] of [
    [0.16, 9],
    [0.1, 11],
    [0.055, 16],
    [0.02, 60],
  ]) {
    ctx.strokeStyle = shine(ink, [
      [0, strength],
      [0.55, strength * 0.3],
      [1, strength * 0.75],
    ]);
    ctx.lineWidth = side * width;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a small blurred copy of the ribbon, which the page stretches into its glow.
 * Blurring the stretched copy with a CSS filter halves the frame rate in Safari.
 */
function createBloom(target: HTMLCanvasElement) {
  const spare = document.createElement("canvas");
  const [first, second] = [target, spare].map((canvas) => canvas.getContext("2d"));
  if (!first || !second) return null;
  const sigma = BLOOM_BLUR * BLOOM_SCALE;
  const reach = Math.ceil(sigma * 2.6);
  const offsets = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach);
  const weights = offsets.map((k) => Math.exp((-k * k) / (2 * sigma * sigma)));
  const sum = weights.reduce((a, b) => a + b);

  const smear = (from: HTMLCanvasElement, to: CanvasRenderingContext2D, x: number, y: number) => {
    to.globalCompositeOperation = "copy";
    offsets.forEach((k, i) => {
      to.globalAlpha = weights[i] / sum;
      to.drawImage(from, k * x, k * y);
      to.globalCompositeOperation = "lighter";
    });
  };
  return {
    resize(width: number, height: number) {
      for (const canvas of [target, spare]) {
        canvas.width = Math.round(width * BLOOM_SCALE);
        canvas.height = Math.round(height * BLOOM_SCALE);
      }
    },
    draw(source: HTMLCanvasElement) {
      first.globalCompositeOperation = "copy";
      first.globalAlpha = 1;
      first.drawImage(source, 0, 0, target.width, target.height);
      smear(target, second, 1, 0);
      smear(spare, first, 0, 1);
    },
  };
}

/** The 8 with the ray across its strokes, for browsers without WebGL. */
function drawHero(
  ctx: CanvasRenderingContext2D,
  { ray, numeral }: Hero,
  lift: number,
  ink: string,
  reach: (band: number) => number,
  tail: (band: number) => number,
) {
  const place = new DOMMatrix([numeral.scale, 0, 0, numeral.scale, numeral.left, numeral.top]);
  const glyph = new Path2D();
  glyph.addPath(new Path2D(EIGHT.edge + EIGHT.holes), place);
  const around = new Path2D();
  around.rect(-1e4, -1e4, 2e4, 2e4);
  around.addPath(new Path2D(EIGHT.holes), place);

  ctx.save();
  ctx.translate(0, -lift);
  ctx.fillStyle = ink;
  ctx.fill(glyph, "evenodd");
  ctx.clip(around, "evenodd");
  ctx.translate(ray.start, ray.y - ray.start * ray.rise);
  ctx.rotate(-Math.atan(ray.rise));
  COLORS.forEach((color, band) => {
    ctx.fillStyle = color;
    const back = Math.max(0, tail(band));
    const front = Math.min(reach(band), ray.length);
    if (front > back)
      ctx.fillRect(back, (band - 1.5) * ray.size - 0.35, front - back, ray.size + 0.7);
  });
  ctx.restore();
}

/** One ribbon that runs the length of the article and draws itself as you scroll. */
export function Ribbon() {
  const ref = useRef<HTMLCanvasElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);
  const bloomRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const root = canvas?.closest<HTMLElement>("[data-launch]");
    const ctx = canvas?.getContext("2d");
    const lightCanvas = lightRef.current;
    const bloom = bloomRef.current && createBloom(bloomRef.current);
    if (!canvas || !root || !ctx || !lightCanvas || !bloom) return;
    const light = createLight(lightCanvas);

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let route: Route | undefined;
    let head = -1;
    let frame = 0;
    let last = 0;
    let drawn = "";
    let glide: { aim: number; at: number } | undefined;

    const render = (now: number) => {
      frame = 0;
      if (!route) return;
      const article = root.getBoundingClientRect().top;
      const scrolled = -article;
      const scroll = window.scrollY;
      const top = canvas.getBoundingClientRect().top - article;
      const view = window.innerHeight;
      const style = getComputedStyle(canvas);
      const target = scrolled + view * REACH + route.strands.length * STAGGER;
      const elapsed = Math.min(50, last ? now - last : 16);
      if (still.matches) head = Infinity;
      else {
        if (head === Infinity || head < 0) head = scrolled > view ? target : 0;
        const speed = head < view * REACH && scrolled < 40 ? 330 : 110;
        head += (target - head) * (1 - Math.exp(-elapsed / speed));
        if (Math.abs(target - head) < 0.5) head = target;
      }
      if (still.matches || !glide) glide = { aim: scroll, at: scroll };
      const ease = 1 - Math.exp(-elapsed / GLIDE);
      glide.aim += (scroll - glide.aim) * ease;
      glide.at += (glide.aim - glide.at) * ease;
      const width = canvas.clientWidth;
      const lag = width < 1024 ? 40 : view * 0.25;
      glide.at = Math.min(scroll + lag, Math.max(scroll - lag, glide.at));

      const trail = route.hero?.trail ?? 0;
      const moved = Math.max(0, glide.at);
      const behind = trail && trail * (1 - Math.exp((-moved * (1 - RAY_START)) / trail));
      const lift = trail ? top - scroll + moved - behind : top;
      const drift = trail ? moved * PARALLAX : 0;
      const hero = route.hero && {
        ...route.hero,
        numeral: { ...route.hero.numeral, top: route.hero.numeral.top - drift },
      };
      const shown = hero && lift < view * 1.8;
      const rayGone = !hero || !trail || exit(glide.at / hero.view, 2) >= 1;
      if (hero && !rayGone) head = Math.min(head, hero.entry);
      const reach = (band: number) =>
        hero && Number.isFinite(head)
          ? ((head - band * STAGGER) / (hero.view * 0.68)) * hero.ray.length
          : 1e6;

      const tail = (band: number) =>
        hero && trail ? hero.ray.length * exit(glide!.at / hero.view, band) : -1e6;

      const state = `${head} ${top} ${style.color} ${canvas.width} ${canvas.height} ${light ? "" : glide.at}`;
      if (state !== drawn) {
        drawn = state;
        const scale = canvas.width / width;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, width, view);
        if (!light && hero && shown) drawHero(ctx, hero, lift, style.color, reach, tail);
        draw(ctx, route, head, top, view, style.color);
        bloom.draw(canvas);
      }

      const lit = Boolean(light && shown);
      lightCanvas.style.visibility = lit ? "visible" : "hidden";
      if (light && hero && shown) {
        const dark = document.documentElement.classList.contains("dark");
        light({
          ray: hero.ray,
          numeral: hero.numeral,
          lift,
          reach: [reach(0), reach(1), reach(2)],
          tail: [tail(0), tail(1), tail(2)],
          dark,
          ink: dark ? [0.97, 0.97, 0.96] : [0.082, 0.082, 0.082],
          time: still.matches ? 0 : now / 1000,
        });
      }

      const gliding = Math.abs(scroll - glide.at) > 0.2;
      const moving = !still.matches && (head !== target || gliding || lit);
      last = moving ? now : 0;
      if (moving) frame = requestAnimationFrame(render);
    };
    const request = () => {
      frame ||= requestAnimationFrame(render);
    };

    const measure = () => {
      const box = root.getBoundingClientRect();
      const layer = canvas.closest<HTMLElement>(".launch-ribbon");
      if (layer) layer.style.top = `${-(box.top + window.scrollY)}px`;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      lightCanvas.width = canvas.width;
      lightCanvas.height = canvas.height;
      bloom.resize(canvas.clientWidth, canvas.clientHeight);
      drawn = "";
      const stops = [...root.querySelectorAll<HTMLElement>("[data-ribbon]")].map((el): Stop => {
        const rect = el.getBoundingClientRect();
        return {
          figure: el.dataset.ribbon as Figure,
          lane: el.dataset.lane as Stop["lane"],
          top: rect.top - box.top,
          bottom: rect.bottom - box.top,
        };
      });
      const byline = root.querySelector(".launch-opening > :last-child");
      const width = canvas.clientWidth;
      const section = root.querySelector<HTMLElement>(".launch-section");
      const style = getComputedStyle(section ?? root);
      const gutter = parseFloat(style.paddingLeft) || 0;
      const side = ((section?.offsetWidth ?? width) - gutter * 2) / 2;
      const columns = style.gridTemplateColumns.split(" ");
      const free = columns.length > 1 ? parseFloat(columns[1]) : -gutter * 1.2;
      const reach = side - free / 2;
      route = buildRoute(stops, {
        width,
        view: window.innerHeight,
        still: still.matches,
        textEnd: (byline?.getBoundingClientRect().bottom ?? box.top) - box.top,
        textRight: Math.max(
          0,
          ...[...(byline?.querySelectorAll("*") ?? [])]
            .filter((el) => !el.childElementCount)
            .map((el) => el.getBoundingClientRect().right - box.left),
        ),
        screens: parseFloat(getComputedStyle(root).getPropertyValue("--screens")),
        lanes: { left: width / 2 - reach, right: width / 2 + reach },
      });
      request();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(root);
    /** The title changes height when its font arrives, inside an opening that does not. */
    for (const el of root.querySelectorAll(".launch-opening > *")) observer.observe(el);
    const theme = new MutationObserver(request);
    theme.observe(document.documentElement, { attributeFilter: ["class"] });
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", measure);
    still.addEventListener("change", request);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      theme.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", measure);
      still.removeEventListener("change", request);
    };
  }, []);

  return (
    <div className="launch-ribbon" aria-hidden="true">
      <div>
        <canvas ref={bloomRef} className="launch-bloom" />
        <canvas ref={lightRef} />
        <canvas ref={ref} />
      </div>
    </div>
  );
}
