import { cn } from "@/lib/utils";

/** The full-colour Prisma logo: black wordmark on light, white on dark. */
export function PrismaLockup({
  className,
  priority = false,
}: {
  className?: string;
  /** For a page header: the light logo is fetched early. */
  priority?: boolean;
}) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/full-color.svg"
        fetchPriority={priority ? "high" : undefined}
        alt="Prisma"
        width={264}
        height={67}
        className={cn(className, "dark:hidden")}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/full-color-on-dark.svg"
        // Lazy, so a page in light does not download it.
        loading="lazy"
        alt="Prisma"
        width={264}
        height={67}
        className={cn(className, "hidden dark:block")}
      />
    </>
  );
}
