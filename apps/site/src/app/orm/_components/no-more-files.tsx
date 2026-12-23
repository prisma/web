import { ormMerging } from "@/components/product/content/orm";
import { cn } from "@/lib/utils";

/* fixed-colour-begin: the black back of the paper */
/** Where each file ends up in the heap: across, up from the bottom, and turned. */
const HEAP = [
  { left: 3, bottom: -14, turn: -14 },
  { left: 19, bottom: -30, turn: 9 },
  { left: 35, bottom: -10, turn: -5 },
  { left: 52, bottom: -34, turn: 16 },
  { left: 68, bottom: -12, turn: -11 },
  { left: 84, bottom: -26, turn: 7 },
  { left: 11, bottom: 34, turn: 21 },
  { left: 43, bottom: 40, turn: -19 },
  { left: 76, bottom: 38, turn: 13 },
];
/** The order they fall in, so that it doesn't run from left to right. */
const FALLS = [3, 0, 5, 1, 4, 2, 7, 6, 8];

/** The end of SQL migration files: once shown, they fall past the words, into a heap. */
export function NoMoreFiles({ shown }: { shown: boolean }) {
  const { first, second, instead, files } = ormMerging.promise;
  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden bg-[#121212] bg-[radial-gradient(50%_80%_at_100%_0%,rgba(1,215,228,0.22),transparent),radial-gradient(45%_70%_at_0%_100%,rgba(243,74,96,0.22),transparent)] px-10 pt-12 max-md:justify-end max-md:pb-60 sm:px-16 lg:pt-14">
      <p className="relative z-10 max-w-[22ch] text-balance font-heading text-[clamp(1.875rem,4vw,3.5rem)] font-semibold leading-[1.08] text-white">
        {first} <span className="text-prism-cyan-300">{second}</span>
      </p>
      <p className="relative z-10 mt-6 max-w-[44ch] text-lg leading-relaxed text-white/80 sm:text-xl">
        {instead}
      </p>
      <ul aria-hidden className="absolute inset-0">
        {files.map((file, index) => {
          const { left, bottom, turn } = HEAP[index];
          const falls = FALLS.indexOf(index);
          return (
            <li
              key={file}
              className={cn(
                "absolute w-44 max-sm:w-36",
                shown &&
                  "transition-transform duration-[900ms] ease-[cubic-bezier(0.5,0,0.75,1.12)] motion-reduce:transition-none",
              )}
              style={{
                left: `${left}%`,
                bottom,
                transform: shown
                  ? `rotate(${turn}deg)`
                  : `translateY(-80rem) rotate(${turn * -3}deg)`,
                transitionDelay: `${900 + falls * 150}ms`,
              }}
            >
              <div className="h-28 rounded-lg bg-[#f6f7f8] px-3.5 py-3 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.8)]">
                <p className="studio-mono truncate text-[0.8125rem] font-medium text-[#3a3b3c] line-through decoration-prism-red-500 decoration-2 max-sm:text-[0.6875rem]">
                  {file}
                </p>
                <div className="mt-3 space-y-2">
                  {[85, 60, 72].map((width) => (
                    <span
                      key={width}
                      className="block h-1.5 rounded-full bg-[#d9dce0]"
                      style={{ width: `${width}%` }}
                    />
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
/* fixed-colour-end */
