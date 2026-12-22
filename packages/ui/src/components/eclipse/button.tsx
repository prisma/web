// From the live Eclipse registry (https://eclipse.prisma.io/docs/components/button).
// It needs the token values in styles/eclipse.css: put it inside `.eclipse`.
// The focus ring is full strength here: Eclipse's 50% is about 2:1 on white, and
// WCAG 1.4.11 asks for 3:1.

import * as React from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../../lib/cn";

export type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost";

export type ButtonSize =
  | "xs"
  | "sm"
  | "md"
  | "compact-xs"
  | "compact-sm"
  | "compact-lg"
  | "compact-xl";

// Disabled colors skip aria-busy so a loading button keeps its variant colors under the spinner.
export const buttonVariants = cva(
  "relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border-0 align-middle font-medium font-feature-sans text-sm whitespace-nowrap select-none transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:pointer-events-none data-disabled:pointer-events-none not-aria-busy:disabled:bg-muted not-aria-busy:disabled:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    defaultVariants: {
      size: "md",
      variant: "default",
    },
    variants: {
      size: {
        "compact-lg": "h-6 px-3",
        "compact-sm": "h-6.5 px-2",
        "compact-xl": "h-7 px-3.5",
        "compact-xs": "h-5.5 px-1.75",
        md: "h-8 px-3",
        sm: "h-7 px-2.5",
        xs: "h-6 px-2 text-xs",
      },
      variant: {
        default: "bg-foreground text-background hover:bg-foreground/85 active:bg-foreground/70",
        destructive: "bg-destructive/90 text-destructive-foreground hover:bg-destructive",
        ghost:
          "bg-transparent text-foreground hover:bg-secondary not-aria-busy:disabled:bg-transparent",
        outline:
          "border border-input bg-background text-foreground hover:bg-secondary not-aria-busy:disabled:border-0",
        secondary: "bg-secondary text-foreground hover:bg-accent",
      },
    },
  },
);

// Spinner diameter tracks the button height.
const spinnerSizeClasses: Record<ButtonSize, string> = {
  "compact-lg": "size-3.5",
  "compact-sm": "size-3.5",
  "compact-xl": "size-4",
  "compact-xs": "size-3",
  md: "size-4.5",
  sm: "size-4",
  xs: "size-3.5",
};

export type ButtonProps = ButtonPrimitive.Props & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and blocks interaction while a pending action resolves. */
  loading?: boolean;
};

function ButtonRoot({
  variant = "default",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      {...props}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ size, variant }), className)}
      disabled={disabled || loading}
    >
      {loading ? (
        <>
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center rounded-md bg-background/15"
          >
            <span
              className={cn(
                "animate-spin rounded-full border-2 border-current border-l-transparent",
                spinnerSizeClasses[size],
              )}
            />
          </span>
          <span className="invisible inline-flex items-center gap-2">{children}</span>
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  );
}

function ButtonGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "inline-flex align-middle *:relative *:rounded-none *:first:rounded-l-md *:last:rounded-r-md *:not-first:-ml-px *:focus-visible:z-10",
        className,
      )}
      data-slot="button-group"
      {...props}
    />
  );
}

function ButtonGroupSection({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "inline-flex h-8 items-center justify-center border border-input bg-background px-3 font-medium text-foreground text-sm",
        className,
      )}
      data-slot="button-group-section"
      {...props}
    />
  );
}

/**
 * Eclipse button. Render it as a link or router link with
 * `render={<a href="…" />}` and `nativeButton={false}`.
 */
export const Button = Object.assign(ButtonRoot, {
  Group: ButtonGroup,
  GroupSection: ButtonGroupSection,
});
