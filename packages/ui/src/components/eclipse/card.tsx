// From the live Eclipse registry (https://eclipse.prisma.io/docs/components/card).
// It needs the token values in styles/eclipse.css: put it inside `.eclipse`.

import * as React from "react";
import type { ComponentProps } from "react";

import { cn } from "../../lib/cn";

/** Raised surface with a hairline edge. The card pads its content; the parts add none. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col rounded-xl bg-card px-6 py-5 text-card-foreground shadow-(--shadow-hairline)",
        className,
      )}
      data-slot="card"
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col items-start gap-2", className)}
      data-slot="card-header"
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("font-semibold leading-none", className)}
      data-slot="card-title"
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("text-muted-foreground text-sm", className)}
      data-slot="card-description"
      {...props}
    />
  );
}

export function CardAction({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("self-start", className)} data-slot="card-action" {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={className} data-slot="card-content" {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center [&.border-t]:pt-6", className)}
      data-slot="card-footer"
      {...props}
    />
  );
}
