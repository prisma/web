"use client";

import { useEffect, useRef } from "react";
import { EIGHT } from "./eight";
import { createLight, PAD } from "./light";
import {
  buildRoute,
  FIGURES,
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
/** How far the page colour shows around a band where it crosses over the ribbon. */
const OUTLINE = 4;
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
/**
 * The wait before redrawing the glass while only its slow shimmer moves, in milliseconds. With the
 * wait for the next display frame, that redraws it about 30 times a second.
 */
const SHIMMER = 1000 / 60;
/** The most a phone's address bar changes the height of the window, in pixels. */
const ADDRESS_BAR = 150;

/** How much of the ray a beam has left behind, from 0 to 1. Each beam leaves a little after the last. */
const exit = (screens: number, band: number) => {
  const gone = (screens - LEAVE.from) / (LEAVE.to - LEAVE.from) - band * 0.12;
  return gone <= 0 ? -1 : Math.min(1.1, gone ** 1.8);
};

/**
 * For a list of vertical extents, finds the stretch of the list that can overlap a band of the page,
 * so drawing doesn't have to check every part of the route above and below the screen.
 */
function spans(extents: [low: number, high: number][]) {
  const n = extents.length;
  const highest = new Float32Array(n);
  const lowest = new Float32Array(n);
  for (let i = 0; i < n; i++) highest[i] = Math.max(highest[i - 1] ?? -Infinity, extents[i][1]);
  for (let i = n - 1; i >= 0; i--) lowest[i] = Math.min(lowest[i + 1] ?? Infinity, extents[i][0]);
  const search = (test: (i: number) => boolean) => {
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (test(mid)) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  return (top: number, bottom: number) => ({
    first: search((i) => highest[i] > top),
    end: search((i) => lowest[i] >= bottom),
  });
}

/** Where each run of samples and each crossing can be on the page. */
function locate({ strands, count, crossings }: Route) {
  const extent = (samples: number[]): [number, number] => {
    let low = Infinity;
    let high = -Infinity;
    for (const i of samples)
      for (const { y, half } of strands) {
        low = Math.min(low, y[i] - half[i]);
        high = Math.max(high, y[i] + half[i]);
      }
    return [low, high];
  };
  const runs: [number, number][] = [];
  for (let start = 0; start < count - 1; start += RUN)
    runs.push(extent([start, Math.min(count - 1, start + RUN)]));
  return {
    runs: spans(runs),
    crossings: spans(crossings.map(({ from, to }) => extent([from, to, (from + to) >> 1]))),
  };
}
type Located = ReturnType<typeof locate>;

function draw(
  ctx: CanvasRenderingContext2D,
  route: Route,
  located: Located,
  head: number,
  top: number,
  view: number,
  ink: string,
  paper: string,
) {
  const { at, strands, count, crossings } = route;
  const margin = 200;
  const near = { top: top - margin, bottom: top + view + margin };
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

  /** Adds a band's outline to the current path, widened on either side by the given number of pixels. */
  const trace = (band: number, from: number, to: number, extra = 0.35) => {
    const { x, y, nx, ny, half } = strands[band];
    const last = drawnTo(band, from, to);
    if (last <= from) return;
    ctx.moveTo(
      x[from] + nx[from] * (half[from] + extra),
      y[from] + ny[from] * (half[from] + extra) - top,
    );
    for (let i = from; i <= last; i++) {
      const r = half[i] + extra;
      ctx.lineTo(x[i] + nx[i] * r, y[i] + ny[i] * r - top);
    }
    for (let i = last; i >= from; i--) {
      const r = half[i] + extra;
      ctx.lineTo(x[i] - nx[i] * r, y[i] - ny[i] * r - top);
    }
    ctx.closePath();
  };
  const fill = (band: number, from: number, to: number, extra = 0.35) => {
    ctx.beginPath();
    trace(band, from, to, extra);
    ctx.fill();
  };

  const stretches: { from: number; to: number }[] = [];
  const runs = located.runs(near.top, near.bottom);
  for (
    let start = runs.first * RUN;
    start < Math.min(count - 1, runs.end * RUN) && at[start] <= head;
    start += RUN
  ) {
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

  const crossed = located.crossings(near.top, near.bottom);
  for (const { bands, from, to, outlined } of crossings.slice(crossed.first, crossed.end)) {
    if (at[from] > head) continue;
    if (!visible(from) && !visible(to) && !visible((from + to) >> 1)) continue;
    if (outlined) {
      ctx.save();
      ctx.beginPath();
      const length = to - from;
      const gap = Math.round(length * 0.08);
      for (const [start, end] of [
        [Math.max(0, from - length * 2), from - gap],
        [to + gap, Math.min(count - 1, to + length)],
      ])
        for (const band of bands) trace(band, start, end);
      ctx.clip();
      ctx.fillStyle = paper;
      for (const band of bands) fill(band, from, to, OUTLINE);
      ctx.restore();
    }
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
  const edge = (width: number, strength: number) => {
    ctx.strokeStyle = shine(ink, [
      [0, strength],
      [0.55, strength * 0.3],
      [1, strength * 0.75],
    ]);
    ctx.lineWidth = side * width;
    ctx.stroke();
  };
  /** A soft glow just inside the rim, so the edge of the glass looks rounded. */
  ctx.filter = `blur(${side * 0.025}px)`;
  edge(0.12, 22);
  ctx.filter = "none";
  edge(0.02, 60);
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

const known = new Set<string>(FIGURES);
const isFigure = (value: string | undefined): value is Figure => known.has(value ?? "");
const isLane = (value: string | undefined): value is Stop["lane"] =>
  value === "left" || value === "right";

/** Whether any part of the opening is on screen: the 8, or the ray until it has left. */
function onScreen(
  { ray, numeral }: Hero,
  lift: number,
  width: number,
  view: number,
  rayLeft: boolean,
) {
  const top = numeral.top - lift - PAD * numeral.scale;
  const bottom = numeral.top - lift + (EIGHT.height + PAD) * numeral.scale;
  if (bottom > 0 && top < view) return true;
  if (rayLeft) return false;
  const glow = ray.size * 8;
  const ends = [ray.y - lift, ray.y - lift - ray.rise * width];
  return Math.max(...ends) + glow > 0 && Math.min(...ends) - glow < view;
}

/** One ribbon that runs the length of the article and draws itself as you scroll. */
export function Ribbon() {
  const ref = useRef<HTMLCanvasElement>(null);
  const bloomRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const root = canvas?.closest<HTMLElement>("[data-launch]");
    const ctx = canvas?.getContext("2d");
    const bloom = bloomRef.current && createBloom(bloomRef.current);
    if (!canvas || !root || !ctx || !bloom) return;
    /** A new canvas each time, so a context released on cleanup is never reused. */
    const lightCanvas = document.createElement("canvas");
    canvas.after(lightCanvas);
    const light = createLight(lightCanvas, () => {
      drawn = "";
      request();
    });

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let route: Route | undefined;
    let located: Located | undefined;
    let ink = "";
    let paper = "";
    let head = -1;
    let frame = 0;
    let timer = 0;
    let last = 0;
    let drawn = "";
    let measuredView = 0;
    let glide: { aim: number; at: number } | undefined;

    const render = (now: number) => {
      frame = 0;
      clearTimeout(timer);
      if (!route || !located) return;
      const article = root.getBoundingClientRect().top;
      const scrolled = -article;
      const scroll = window.scrollY;
      const top = canvas.getBoundingClientRect().top - article;
      const view = window.innerHeight;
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
      const rayGone = !hero || !trail || exit(glide.at / hero.view, 2) >= 1;
      const shown = hero && onScreen(hero, lift, width, view, rayGone && Boolean(trail));
      const aim = hero && !rayGone ? Math.min(target, hero.entry) : target;
      if (hero && !rayGone) head = Math.min(head, hero.entry);
      const reach = (band: number) =>
        hero && Number.isFinite(head)
          ? ((head - band * STAGGER) / (hero.view * 0.68)) * hero.ray.length
          : 1e6;

      const tail = (band: number) =>
        hero && trail ? hero.ray.length * exit(glide!.at / hero.view, band) : -1e6;

      const glass = Boolean(light?.ready);
      const state = `${head} ${top} ${ink} ${canvas.width} ${canvas.height} ${glass ? "" : glide.at}`;
      if (state !== drawn) {
        drawn = state;
        const scale = canvas.width / width;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, width, view);
        draw(ctx, route, located, head, top, view, ink, paper);
        if (!glass && hero && shown) drawHero(ctx, hero, lift, ink, reach, tail);
        bloom.draw(canvas);
      }

      const lit = glass && Boolean(shown);
      lightCanvas.style.visibility = lit ? "visible" : "hidden";
      if (lit && hero) {
        const dark = document.documentElement.classList.contains("dark");
        light?.draw({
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
      const moving = !still.matches && (head !== aim || gliding);
      last = moving ? now : 0;
      if (moving) frame = requestAnimationFrame(render);
      else if (lit && !still.matches && !document.hidden)
        timer = window.setTimeout(request, SHIMMER);
    };
    const request = () => {
      frame ||= requestAnimationFrame(render);
    };

    /** Matches the canvases' pixels to their size on the page. */
    const fit = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const pixels = [canvas.clientWidth, canvas.clientHeight].map((n) => Math.round(n * ratio));
      if (canvas.width === pixels[0] && canvas.height === pixels[1]) return;
      [canvas.width, canvas.height] = pixels;
      [lightCanvas.width, lightCanvas.height] = pixels;
      bloom.resize(canvas.clientWidth, canvas.clientHeight);
      drawn = "";
      request();
    };

    const measure = () => {
      const box = root.getBoundingClientRect();
      const layer = canvas.closest<HTMLElement>(".launch-ribbon");
      if (layer) layer.style.top = `${-(box.top + window.scrollY)}px`;
      fit();
      ({ color: ink, outlineColor: paper } = getComputedStyle(canvas));
      drawn = "";
      const stops = [...root.querySelectorAll<HTMLElement>("[data-ribbon]")].flatMap(
        (el): Stop[] => {
          const { ribbon: figure, lane } = el.dataset;
          if (!isFigure(figure) || !isLane(lane)) return [];
          const rect = el.getBoundingClientRect();
          return [{ figure, lane, top: rect.top - box.top, bottom: rect.bottom - box.top }];
        },
      );
      const text = root.querySelector("[data-ribbon-text]");
      const width = canvas.clientWidth;
      const lanes = root.querySelector<HTMLElement>("[data-ribbon-lanes]");
      const style = getComputedStyle(lanes ?? root);
      const gutter = parseFloat(style.paddingLeft) || 0;
      const side = ((lanes?.offsetWidth ?? width) - gutter * 2) / 2;
      const columns = style.gridTemplateColumns.split(" ");
      const free = columns.length > 1 ? parseFloat(columns[1]) : -gutter * 1.2;
      const reach = side - free / 2;
      measuredView = window.innerHeight;
      route = buildRoute(stops, {
        width,
        view: measuredView,
        still: still.matches,
        textEnd: (text?.getBoundingClientRect().bottom ?? box.top) - box.top,
        textRight: Math.max(
          0,
          ...[...(text?.querySelectorAll("*") ?? [])]
            .filter((el) => !el.childElementCount)
            .map((el) => el.getBoundingClientRect().right - box.left),
        ),
        screens: parseFloat(getComputedStyle(root).getPropertyValue("--screens")),
        lanes: { left: width / 2 - reach, right: width / 2 + reach },
      });
      located = locate(route);
      request();
    };
    /**
     * A phone's address bar shows and hides as the reader scrolls, which resizes the window. The route
     * is rebuilt only for a bigger change; changes of width reach `measure` through the observer.
     */
    const resize = () => {
      if (Math.abs(window.innerHeight - measuredView) > ADDRESS_BAR) measure();
      else request();
    };
    const theme = () => {
      ({ color: ink, outlineColor: paper } = getComputedStyle(canvas));
      request();
    };

    const sized = new ResizeObserver(fit);
    sized.observe(canvas);
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    /** The title changes height when its font arrives, inside an opening that does not. */
    for (const el of root.querySelectorAll(".launch-opening > *")) observer.observe(el);
    const themes = new MutationObserver(theme);
    themes.observe(document.documentElement, { attributeFilter: ["class"] });
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", request);
    still.addEventListener("change", request);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer.disconnect();
      sized.disconnect();
      themes.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", request);
      still.removeEventListener("change", request);
      light?.dispose();
      lightCanvas.remove();
    };
  }, []);

  return (
    <div className="launch-ribbon" aria-hidden="true">
      <div>
        <canvas ref={bloomRef} className="launch-bloom" />
        <canvas ref={ref} />
      </div>
    </div>
  );
}
