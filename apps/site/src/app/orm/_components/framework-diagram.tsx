import { ormFramework } from "@/components/product/content/orm";
import { Panel } from "./code";

const LINE = <span aria-hidden className="mx-auto block h-7 w-0.5 bg-prism-cyan-500" />;

/** Prisma's own parts and the community's attach to the core in the same way. */
export function FrameworkDiagram() {
  const { core, parts } = ormFramework.diagram;
  const row = (items: typeof parts, below: boolean) => (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6">
      {items.map(({ name, by }) => (
        <li key={name}>
          {below ? LINE : null}
          <div className="rounded-xl border border-black/[0.1] bg-white px-3 py-4 text-center">
            <span className="block text-base font-semibold text-foreground sm:text-lg">{name}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{by}</span>
          </div>
          {below ? null : LINE}
        </li>
      ))}
    </ul>
  );
  return (
    <Panel className="p-5 sm:p-8">
      {row(parts.slice(0, 2), false)}
      <p className="rounded-xl bg-[#121212] px-4 py-6 text-center text-lg font-semibold text-white">
        {core}
      </p>
      {row(parts.slice(2), true)}
    </Panel>
  );
}
