import { ArrowDown, Check } from "lucide-react";
import { ormAgents } from "@/components/product/content/orm";

/** Every agent's branch goes through Prisma on its way to production. */
export function AgentsMerge() {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 1200 90"
        preserveAspectRatio="none"
        aria-hidden
        className="hidden h-20 w-full md:block"
      >
        {[200, 600, 1000].map((x) => (
          <path
            key={x}
            d={`M${x} 0 C${x} 60 600 30 600 90`}
            fill="none"
            stroke="#00a3b4"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <ArrowDown aria-hidden className="my-4 size-6 text-[#646567] md:hidden" />
      <div className="rounded-2xl border border-prism-cyan-500 bg-[#eeffff] px-6 py-5">
        <p className="text-center text-base font-semibold text-foreground">Prisma ORM</p>
        <ul className="mt-3 flex flex-col gap-x-6 gap-y-2 sm:flex-row">
          {ormAgents.steps.map((step) => (
            <li key={step} className="flex items-center gap-2 text-sm text-foreground">
              <Check aria-hidden className="size-4 shrink-0 text-prism-cyan-700" />
              {step}
            </li>
          ))}
        </ul>
      </div>
      <ArrowDown aria-hidden className="my-3 size-6 text-[#646567]" />
      <p className="rounded-full bg-[#121212] px-6 py-3 text-base font-semibold text-white">
        {ormAgents.destination}
      </p>
    </div>
  );
}
