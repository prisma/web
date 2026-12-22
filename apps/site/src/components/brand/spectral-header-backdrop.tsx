import { Texture } from "@/components/brand/texture";

// The header backdrop of the utility pages. It is the hero background of
// /studio at the same lightness: the shared product hero's spectral bloom
// (wash and beam fan, same values as product-hero.tsx) at half strength on
// white, fading to white above, with the grain at 0.03. Keep it in step with
// /studio if either changes.
//
// `bloom="offset"` is the same light moved: the fan's centre sits right of
// middle and the beams lean further, so a page that sits under another (the
// submit page under /extensions) reads as related but not identical.
const BLOOMS = {
  centre: {
    wash: [
      "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
      "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
      "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
    ],
    cyan: "left-[10%] rotate-[-28deg]",
    yellow: "left-1/2 -translate-x-1/2 rotate-[5deg]",
    red: "right-[8%] rotate-[28deg]",
  },
  offset: {
    wash: [
      "radial-gradient(58% 42% at 42% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
      "radial-gradient(40% 34% at 64% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
      "radial-gradient(38% 28% at 84% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
    ],
    cyan: "left-[24%] rotate-[-36deg]",
    yellow: "left-[62%] -translate-x-1/2 rotate-[12deg]",
    red: "right-[2%] rotate-[34deg]",
  },
} as const;

export type SpectralBloom = keyof typeof BLOOMS;

export function SpectralHeaderBackdrop({ bloom = "centre" }: { bloom?: SpectralBloom }) {
  const b = BLOOMS[bloom];
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
        style={{ opacity: 0.5 }}
      >
        <div
          className="prism-glow absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
          style={{ background: b.wash.join(",") }}
        />
        <div
          className={`absolute bottom-[-24rem] h-[60rem] w-36 origin-bottom bg-prism-cyan-300/50 dark:bg-prism-cyan-500/30 blur-[64px] ${b.cyan}`}
        />
        <div
          className={`absolute bottom-[-26rem] h-[62rem] w-44 origin-bottom bg-prism-yellow-200/60 dark:bg-prism-yellow-600/20 blur-[72px] ${b.yellow}`}
        />
        <div
          className={`absolute bottom-[-28rem] h-[60rem] w-36 origin-bottom bg-prism-red-300/50 dark:bg-prism-red-500/30 blur-[64px] ${b.red}`}
        />
        <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-background/60 to-background" />
      </div>
      <Texture opacity={0.03} blend="multiply" />
    </>
  );
}
