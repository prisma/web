import { cn } from "@/lib/utils";

/** The full-colour Prisma logo: black wordmark on light, white on dark. */
export function PrismaLockup({ className }: { className?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/full-color.svg"
        alt="Prisma"
        width={264}
        height={67}
        className={cn(className, "dark:hidden")}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/full-color-on-dark.svg"
        alt="Prisma"
        width={264}
        height={67}
        className={cn(className, "hidden dark:block")}
      />
    </>
  );
}
