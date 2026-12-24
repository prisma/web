"use client";

// From the live Eclipse registry (https://eclipse.prisma.io/docs/components/pagination).
// It needs the token values in styles/eclipse.css: put it inside `.eclipse`.
import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ArrowLeft, ArrowRight, Ellipsis } from "lucide-react";
import type { ComponentProps } from "react";

import { buttonVariants } from "./button";
import type { ButtonSize } from "./button";
import { cn } from "../../lib/cn";

function Pagination({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav
      aria-label="Pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      data-slot="pagination"
      {...props}
    />
  );
}

function PaginationContent({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      className={cn("flex flex-row items-center gap-1", className)}
      data-slot="pagination-content"
      {...props}
    />
  );
}

function PaginationItem(props: ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationLinkProps = useRender.ComponentProps<"a"> & {
  isActive?: boolean;
  disabled?: boolean;
  size?: ButtonSize;
};

/** Pass `render={<Link to="…" />}` to render a router link. */
function PaginationLink({
  className,
  isActive,
  disabled,
  size = "compact-sm",
  render,
  ...props
}: PaginationLinkProps) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        "aria-current": isActive ? "page" : undefined,
        "aria-disabled": disabled || undefined,
        className: cn(
          buttonVariants({ size, variant: isActive ? "outline" : "ghost" }),
          disabled && "pointer-events-none text-muted-foreground/50",
          className,
        ),
      },
      props,
    ),
    render,
    state: { active: Boolean(isActive), slot: "pagination-link" },
  });
}

function PaginationPrevious({ className, ...props }: ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink aria-label="Go to previous page" className={cn("gap-1", className)} {...props}>
      <ArrowLeft aria-hidden className="size-3.5" />
      <span className="hidden sm:block">Previous</span>
    </PaginationLink>
  );
}

function PaginationNext({ className, ...props }: ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink aria-label="Go to next page" className={cn("gap-1", className)} {...props}>
      <span className="hidden sm:block">Next</span>
      <ArrowRight aria-hidden className="size-3.5" />
    </PaginationLink>
  );
}

function PaginationEllipsis({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      className={cn("flex size-7 items-center justify-center", className)}
      data-slot="pagination-ellipsis"
      {...props}
    >
      <Ellipsis className="size-3.5" />
      <span className="sr-only">More pages</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
