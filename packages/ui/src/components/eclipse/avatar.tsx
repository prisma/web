// From the live Eclipse registry (https://eclipse.prisma.io/docs/components/avatar).
// It needs the token values in styles/eclipse.css: put it inside `.eclipse`.
// Eclipse's avatar shows initials only. `src` is our addition: a portrait in the
// same circle, for people we have a photo of.
import * as React from "react";
import type { ComponentProps } from "react";

import { cn } from "../../lib/cn";

export type AvatarSize = "sm" | "md" | "lg";

const sizeClasses: Record<AvatarSize, string> = {
  lg: "size-10 text-sm",
  md: "size-7.5 text-xs",
  sm: "size-5.5 text-xs",
};

export type AvatarProps = Omit<ComponentProps<"span">, "children"> & {
  initials: string;
  src?: string;
  size?: AvatarSize;
};

/** Round badge for a person: their portrait, or their initials. Decorative beside a name. */
export function Avatar({ initials, src, size = "md", className, ...props }: AvatarProps) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-foreground/12 bg-foreground/3 font-medium text-foreground",
        sizeClasses[size],
        className,
      )}
      data-size={size}
      data-slot="avatar"
      {...props}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 m-0 size-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
