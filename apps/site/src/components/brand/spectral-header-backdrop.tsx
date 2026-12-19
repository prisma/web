import { Texture } from "@/components/brand/texture";

// The header backdrop of /changelog and /extensions. It is the hero background
// of /studio at the same lightness: the shared product hero's spectral bloom
// (wash and beam fan, same values as product-hero.tsx) at half strength on
// white, fading to white above, with the grain at 0.03. Keep it in step with
// /studio if either changes.
export function SpectralHeaderBackdrop() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] overflow-hidden"
        style={{ opacity: 0.5 }}
      >
        <div
          className="absolute -bottom-1/3 left-1/2 h-[120%] w-[160%] -translate-x-1/2"
          style={{
            background: [
              "radial-gradient(52% 40% at 30% 100%, color-mix(in srgb, var(--color-prism-cyan-400) 34%, transparent), transparent 68%)",
              "radial-gradient(44% 36% at 52% 100%, color-mix(in srgb, var(--color-prism-yellow-300) 26%, transparent), transparent 66%)",
              "radial-gradient(42% 30% at 74% 100%, color-mix(in srgb, var(--color-prism-red-400) 28%, transparent), transparent 68%)",
            ].join(","),
          }}
        />
        <div className="absolute bottom-[-24rem] left-[10%] h-[60rem] w-36 origin-bottom rotate-[-28deg] bg-prism-cyan-300/50 blur-[64px]" />
        <div className="absolute bottom-[-26rem] left-1/2 h-[62rem] w-44 origin-bottom -translate-x-1/2 rotate-[5deg] bg-prism-yellow-200/60 blur-[72px]" />
        <div className="absolute bottom-[-28rem] right-[8%] h-[60rem] w-36 origin-bottom rotate-[28deg] bg-prism-red-300/50 blur-[64px]" />
        <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-t from-transparent via-white/60 to-white" />
      </div>
      <Texture opacity={0.03} blend="multiply" />
    </>
  );
}
