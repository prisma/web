import { BrandGrain } from "@prisma-docs/ui/components/brand-grain";

// The blog's take on the utility pages' backdrop (apps/site/src/components/brand/
// spectral-header-backdrop.tsx): the same three colours and grain on white, but
// gathered as one soft glow in the bottom right corner instead of /changelog's
// upright beams, so the pages read as related and not identical (client,
// 2026-12-22). The title's side stays clean.
//
// In dark the colours are the same, as light on black. The paper is inverted and
// screened on, so its fibres show as faint light specks; multiplied, as in light,
// it would vanish.
const WASH = [
  "radial-gradient(46% 120% at 100% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 70%)",
  "radial-gradient(40% 95% at 78% 112%, color-mix(in srgb, var(--color-prism-yellow-300) 30%, transparent), transparent 70%)",
  "radial-gradient(34% 80% at 58% 118%, color-mix(in srgb, var(--color-prism-red-400) 24%, transparent), transparent 70%)",
].join(",");

export function SpectralHeaderBackdrop() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-85"
        style={{ background: WASH }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.03] mix-blend-multiply dark:opacity-[0.045] dark:mix-blend-screen dark:[filter:brightness(1.25)_invert(1)]"
      >
        {/* Eager: it is the largest thing in the first view. */}
        <BrandGrain eager />
      </div>
    </>
  );
}
