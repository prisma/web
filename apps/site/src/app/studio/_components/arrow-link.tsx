import { ArrowRight } from "@/components/icons/forma";
import { cn } from "@/lib/utils";

/**
 * /studio's secondary action: plain text and an arrow, no button chrome. On
 * hover the whole link fades from ink to ink at 55% in 120ms and the arrow
 * stays put, the way polar.sh treats its secondary links. An optional leading
 * icon (the GitHub mark) sits before the label.
 */
export function ArrowLink({
  href,
  children,
  icon,
  className,
}: {
  href: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors duration-[120ms] hover:text-foreground/55 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground",
        className,
      )}
    >
      {icon}
      {children}
      <ArrowRight className="size-3.5" aria-hidden />
    </a>
  );
}
