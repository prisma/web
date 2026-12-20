"use client";

import { useEffect, useRef } from "react";
import { EIGHT } from "./eight";
import { createLight } from "./light";
import {
  buildRoute,
  GAP,
  smooth,
  STEP,
  type Figure,
  type Hero,
  type Route,
  type Stop,
} from "./ribbon-path";

const COLORS = ["#01d7e4", "#f3c306", "#f34a60"];
/** How far down the window the ribbon has been drawn. */
const REACH = 0.8;
const STAGGER = 26;
/** How many samples are drawn at a time. */
const RUN = 32;
const BLOOM_SCALE = 1 / 8;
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
  paper: string,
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
  const fill = (
    band: number,
    from: number,
    to: number,
    before: (i: number) => number = () => 0.35,
    after = before,
  ) => {
    const { x, y, nx, ny, half, tight } = strands[band];
    const last = drawnTo(band, from, to);
    if (last <= from) return;
    ctx.beginPath();
    for (let i = from; i <= last; i++) {
      const r = half[i] + after(i);
      ctx.lineTo(x[i] + nx[i] * r, y[i] + ny[i] * r - top);
    }
    for (let i = last; i >= from; i--) {
      const r = half[i] + before(i);
      ctx.lineTo(x[i] - nx[i] * r, y[i] - ny[i] * r - top);
    }
    ctx.fill();
    /** Where a band bends tightly its edge folds over, so discs fill in its true outline. */
    for (let i = from; i <= last; i++) {
      const r = half[i] + Math.min(before(i), after(i));
      const room = (r + 2) / STEP;
      if (!tight[i] || i + room > last || i - room < from) continue;
      ctx.beginPath();
      ctx.arc(x[i], y[i] - top, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  for (let start = 0; start < count - 1; start += RUN) {
    const end = Math.min(count - 1, start + RUN);
    if (at[start] > head) break;
    if (!visible(start) && !visible(end)) continue;
    const tail = Math.max(0, start - RUN);
    strands.forEach((strand, band) => {
      ctx.fillStyle = COLORS[band];
      const bends = strand.tight[start] || strand.tight[end];
      fill(band, bends ? tail : Math.max(0, start - 1), end);
    });
  }

  for (const { bands, from, to } of crossings) {
    if (at[from] > head) continue;
    if (!visible(from) && !visible(to) && !visible((from + to) >> 1)) continue;
    const ease = (to - from) * 0.2;
    const gap = (i: number) =>
      strands[bands[0]].half[i] *
      2 *
      GAP *
      smooth(from, from + ease, i) *
      (1 - smooth(to - ease, to, i));
    const none = () => 0;
    ctx.globalCompositeOperation = "destination-out";
    for (const band of bands)
      fill(
        band,
        from,
        to,
        band === Math.max(...bands) ? gap : none,
        band === Math.min(...bands) ? gap : none,
      );
    ctx.globalCompositeOperation = "source-over";
    for (const band of bands) {
      ctx.fillStyle = COLORS[band];
      fill(band, Math.max(0, from - 1), Math.min(count - 1, to + 1));
    }
  }

  for (const node of route.nodes) {
    const grown = Math.min(1, Math.max(0, (head - node.at) / 90));
    if (!grown || node.y < top - 100 || node.y > top + view + 100) continue;
    ctx.fillStyle = paper;
    ctx.strokeStyle = ink;
    ctx.lineWidth = node.radius * 0.28;
    ctx.beginPath();
    ctx.arc(node.x, node.y - top, node.radius * grown, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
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
    const bloom = bloomRef.current;
    const bloomCtx = bloom?.getContext("2d");
    if (!canvas || !root || !ctx || !lightCanvas || !bloom || !bloomCtx) return;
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
        draw(ctx, route, head, top, view, style.outlineColor, style.color);
        bloomCtx.clearRect(0, 0, bloom.width, bloom.height);
        bloomCtx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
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
      bloom.width = Math.round(canvas.clientWidth * BLOOM_SCALE);
      bloom.height = Math.round(canvas.clientHeight * BLOOM_SCALE);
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
      const free = columns.length > 1 ? parseFloat(columns[1]) : -gutter;
      const reach = side - free / 2;
      route = buildRoute(stops, {
        width,
        view: window.innerHeight,
        still: still.matches,
        textEnd: (byline?.getBoundingClientRect().bottom ?? box.top) - box.top,
        screens: parseFloat(getComputedStyle(root).getPropertyValue("--screens")),
        lanes: { left: width / 2 - reach, right: width / 2 + reach },
      });
      request();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(root);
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
