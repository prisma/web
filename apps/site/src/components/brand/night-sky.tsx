import { cn } from "@/lib/utils";

/**
 * The dark theme's version of the daylight sky picture: the same clouds, faint
 * on a blue-black night, with the brand's light rising from the horizon.
 * Drop inside a `relative` container that clips. `className` places the
 * picture, as on the light one.
 */
export function NightSky({ className }: { className?: string }) {
  return (
    <div aria-hidden className="night-sky absolute inset-0 hidden overflow-hidden dark:block">
      <div className={cn("night-sky-clouds absolute inset-0 brand-agent-loop", className)} />
      <div className="night-sky-light absolute inset-0" />
    </div>
  );
}
