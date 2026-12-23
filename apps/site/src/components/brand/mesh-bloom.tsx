"use client";

import { MeshGradient } from "@paper-design/shaders-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// The hero's coloured bloom drawn by a WebGL mesh gradient (Paper Shaders)
// instead of stacked CSS radial gradients and blurred beams. Tried on /orm
// first (2026-12-20), which passes it to ProductHero as `bloom`.
//
// Brand colours only: Cyan, Yellow and Red from the prism scales, with white
// spots between them so the colour reads as light through a prism rather than
// a solid wash. The shader cannot read CSS variables, so the values are the
// hex of the tokens named beside each one.
// fixed-colour-begin: the shader's light, which can't read CSS variables
const COLORS = [
  "#ffffff", // paper
  "#7be7f0", // prism-cyan-300
  "#ffffff", // paper
  "#f8da85", // prism-yellow-200
  "#ff9fa4", // prism-red-300
  "#b3f4f9", // prism-cyan-200
];
// fixed-colour-end

/**
 * Fills its positioned parent. The canvas fades in once the shader has
 * mounted, so until then (and with no WebGL) whatever the parent paints
 * underneath, the CSS bloom, shows through. It drifts slowly, holds still for
 * visitors who ask for reduced motion, and stops while it is off screen.
 */
export function MeshBloom({ className, opacity = 1 }: { className?: string; opacity?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const update = () => setMoving(visible && !reduce.matches);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    reduce.addEventListener("change", update);
    update();
    // One frame after mount, so the canvas has painted before it fades in.
    const raf = requestAnimationFrame(() => setReady(true));
    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", update);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 transition-opacity duration-1000",
        className,
      )}
      style={{ opacity: ready ? opacity : 0 }}
    >
      <MeshGradient
        className="size-full"
        colors={COLORS}
        distortion={0.85}
        swirl={0.35}
        grainMixer={0}
        grainOverlay={0}
        // A fixed frame, so the still state (reduced motion, off screen) is a
        // composed one rather than wherever the loop stopped.
        frame={41_000}
        speed={moving ? 0.12 : 0}
        scale={1.15}
        minPixelRatio={1}
      />
    </div>
  );
}
