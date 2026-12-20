"use client";

import { useEffect, useRef } from "react";
import { EIGHT } from "./eight";
import { createLight } from "./light";
import { buildRoute, type Figure, type Numeral, type Route, type Stop } from "./ribbon-path";

const COLORS = ["#01d7e4", "#f3c306", "#f34a60"];
/** How far down the window the ribbon has been drawn. */
const REACH = 0.8;
const STAGGER = 26;
const BLOOM_SCALE = 1 / 8;

function draw(
  ctx: CanvasRenderingContext2D,
  route: Route,
  head: number,
  top: number,
  view: number,
  paper: string,
  ink: string,
  from = 0,
) {
  const { at, edge, strands, count, runs } = route;
  const margin = 80;
  const visible = (i: number) =>
    strands.some(
      ({ y, half }) => y[i] > top - half[i] - margin && y[i] < top + view + half[i] + margin,
    );

  const fill = (band: number, from: number, to: number, grow: number) => {
    const { x, y, nx, ny, half } = strands[band];
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const r = half[i] + (grow ? edge[i] : 0.35);
      ctx.lineTo(x[i] + nx[i] * r, y[i] + ny[i] * r - top);
    }
    for (let i = to; i >= from; i--) {
      const r = half[i] + (grow ? edge[i] : 0.35);
      ctx.lineTo(x[i] - nx[i] * r, y[i] - ny[i] * r - top);
    }
    ctx.fill();
  };

  for (const [run, start] of runs.entries()) {
    const end = Math.min(count - 1, (runs[run + 1] ?? count - 1) + 1);
    if (at[start] > head) break;
    if (!visible(start) && !visible(end) && !visible((start + end) >> 1)) continue;
    const middle = (start + end) >> 1;
    if (at[middle] < from) continue;
    const order = [0, 1, 2].sort((a, b) => strands[a].depth[middle] - strands[b].depth[middle]);
    for (const band of order) {
      const limit = head - band * STAGGER;
      let last = end;
      while (last > start && at[last] > limit) last--;
      if (last <= start) continue;
      if (edge[middle] > 0.2) {
        ctx.fillStyle = paper;
        fill(band, start, last, 1);
      }
      ctx.fillStyle = COLORS[band];
      fill(band, start, last, 0);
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

/** Draws the 8 with the ray across its strokes, leaving its two holes clear. */
function drawNumeral(
  ctx: CanvasRenderingContext2D,
  { left, top: y, scale }: Numeral,
  top: number,
  ink: string,
  ray: () => void,
) {
  const place = new DOMMatrix([scale, 0, 0, scale, left, y - top]);
  const glyph = new Path2D();
  glyph.addPath(new Path2D(EIGHT.edge + EIGHT.holes), place);
  const around = new Path2D();
  around.rect(-1e4, -1e4, 2e4, 2e4);
  around.addPath(new Path2D(EIGHT.holes), place);

  ctx.fillStyle = ink;
  ctx.fill(glyph, "evenodd");
  ctx.save();
  ctx.clip(around, "evenodd");
  ray();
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

    const render = (now: number) => {
      frame = 0;
      if (!route) return;
      const article = root.getBoundingClientRect().top;
      const scrolled = -article;
      const top = canvas.getBoundingClientRect().top - article;
      const view = window.innerHeight;
      const style = getComputedStyle(canvas);
      const target = scrolled + view * REACH + route.strands.length * STAGGER;
      if (still.matches) head = Infinity;
      else {
        if (head === Infinity || head < 0) head = scrolled > view ? target : 0;
        const passed = Math.min(50, last ? now - last : 16);
        const speed = head < view * REACH && scrolled < 40 ? 330 : 110;
        head += (target - head) * (1 - Math.exp(-passed / speed));
        if (Math.abs(target - head) < 0.5) head = target;
      }
      const { ray } = route;
      const numeral = route.numeral && {
        ...route.numeral,
        top: route.numeral.top - (still.matches ? 0 : Math.max(0, top) * route.numeral.drift),
      };
      const opening = (numeral?.top ?? 0) + EIGHT.height * (numeral?.scale ?? 0) + view * 0.5;
      const lit = Boolean(light && ray && numeral) && top < opening;

      const state = `${head} ${top} ${style.color} ${canvas.width} ${canvas.height}`;
      if (state !== drawn) {
        drawn = state;
        const scale = canvas.width / canvas.clientWidth;
        const paint = () =>
          draw(ctx, route!, head, top, view, style.outlineColor, style.color, light && ray?.span);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, canvas.clientWidth, view);
        if (!light && numeral && top < opening) drawNumeral(ctx, numeral, top, style.color, paint);
        else paint();
        bloomCtx.clearRect(0, 0, bloom.width, bloom.height);
        bloomCtx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
      }

      lightCanvas.style.visibility = lit ? "visible" : "hidden";
      if (lit && light && ray && numeral) {
        const dark = document.documentElement.classList.contains("dark");
        const reach = (band: number) =>
          Number.isFinite(head) ? ((head - band * STAGGER) / ray.span) * ray.length : 1e6;
        light({
          ray,
          numeral,
          reach: [reach(0), reach(1), reach(2)],
          top,
          dark,
          ink: dark ? [0.97, 0.97, 0.96] : [0.082, 0.082, 0.082],
          time: still.matches ? 0 : now / 1000,
        });
      }

      const moving = head !== target && head !== Infinity;
      last = moving ? now : 0;
      if (moving || (lit && !still.matches)) frame = requestAnimationFrame(render);
    };
    const request = () => {
      frame ||= requestAnimationFrame(render);
    };

    const measure = () => {
      const box = root.getBoundingClientRect();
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
